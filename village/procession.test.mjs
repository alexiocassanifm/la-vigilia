import assert from 'node:assert/strict';
import { Group, Vector3 } from './vendor/three/three.module.js';
import { excursion, landmarks, snowSurface } from './wildlife.js';
import { procession, railLine, hinges } from './procession.js';
import { conditions, polarSky, chooseSky } from './squalls.js';
import { Walk } from './trails.js';
import world from './world.json';
const w = new Walk(world, new Float32Array(await Bun.file('world.raw').arrayBuffer()));
const names = {};
const add = (name) => (names[name] = Object.assign(new Group(), { name }));
const sheet = 'Tavern / Music roll';
for (const [name, vertices] of world.assets) {
  const part = add(name);
  if (name === sheet)
    part.geometry = { attributes: { position: { array: new Float32Array(vertices * 3) } } };
}
for (const [tag] of world.herd.slice(1))
  for (const word of ['nose', 'chest', 'eyes', 'earA', 'earB']) add(tag + word);
const uniforms = {};
const frames = procession(world, names, uniforms, w.ground.bind(w));
const { sin, cos, hypot, abs, max, min } = Math;
const approx = (a, b, tol = 1e-6) => assert.ok(abs(a - b) < tol, JSON.stringify([a, b, tol]));
const route = railLine(world.rail);
const [cx, cy] = world.rail.center;
let last = route(-1 / 60);
const s = { t: 0, x: 0, y: -1, welcome: true };
const visits = world.entries.map(() => 0);
const measures = {};
for (const key of frames.articulated) measures[key] = new Set();
assert.ok(world.dust.length > 55);
assert.ok(world.dust.every(([x, y, z, base]) => z - base > 0.99 && Number.isFinite(x + y)));
assert.ok(world.baubles.length > 25);
for (let f = 0; f <= 60 * 90; f++) {
  s.t = f / 60;
  const a = route(s.t),
    b = route(s.t + 20);
  approx(hypot(a.x - cx, a.y - cy), world.rail.radius);
  for (const key of ['x', 'y', 'z', 'pitch']) approx(a[key], b[key]);
  const speed = hypot(a.x - last.x, a.y - last.y) * 60;
  assert.ok(speed > 0.8 && speed < 1.09);
  last = a;
  if (f % 3 !== 0) continue;
  if (f === 0) s.treat = { i: 0, at: 1.591 };
  if (f === 18 * 60) s.petting = { at: 18, track: true };
  if (f === 26 * 60) delete s.petting;
  if (f === 5 * 60) s.offering = { at: 5, x: 1.29, y: -8.196, z: 1.911, yaw: 0.828, pitch: -0.139 };
  if (f === 12 * 60) delete s.offering;
  if (f === 27 * 60) s.piano = { at: 27, score: 1, run: true };
  if (f === 51 * 60) {
    const manual = {};
    for (let i = 21; i <= 108; i++) {
      const begin = 51 + (i - 21) * 0.25;
      manual[i] = { begin, end: begin + 0.137 };
    }
    s.piano = { time: 0, run: false, manual };
  }
  if (f === 74 * 60) delete s.piano;
  frames.step(s);
  for (const key of frames.articulated) {
    const ob = names[key];
    assert.ok(ob, key);
    approx(ob.quaternion.length(), 1);
    assert.ok(Number.isFinite(ob.position.length() + ob.scale.length()));
    assert.ok(min(...ob.scale.toArray()) > 0);
    if (key === sheet) {
      const holes = ob.geometry.attributes.position.array;
      assert.ok(holes.every(Number.isFinite));
      if (f % 30 === 0) measures[key].add(holes.slice(0, 36).join(','));
    } else if (f % 30 === 0 || (key.startsWith('Tavern / Key ') && s.piano?.manual))
      measures[key].add(
        [...ob.position.toArray(), ...ob.quaternion.toArray()].map((v) => v.toFixed(3)).join(','),
      );
  }
  for (const [job, back, rad, axes] of world.rail.trucks) {
    const car = names['Express / ' + job];
    const center = route(s.t, back);
    approx(car.position.z, center.z);
    for (let i = 0; i < axes.length; i++) {
      const wheel = names['Express / ' + job + ' axle ' + i];
      const p = route(s.t, back - axes[i]);
      approx(wheel.position.z, p.z + rad - 0.002);
      approx(hypot(wheel.position.x - cx, wheel.position.y - cy), world.rail.radius);
    }
  }
  const lamp = uniforms.headlamp.value;
  approx(hypot(lamp.x - a.x, lamp.y - a.y, lamp.z - a.z), hypot(0.428, 0.347));
  for (let j = 0; j < world.entries.length; j++) {
    const entry = world.entries[j];
    const amount = hinges(s.t, entry, s);
    const pin = names[entry[0]].position;
    approx(hypot(pin.x - entry[1], pin.y - entry[2]), entry[5] * 0.5, 0.064);
    assert.ok(amount >= 0 && amount <= 1);
    approx(amount, uniforms.latches.value[j].x);
    visits[j] = max(visits[j], amount);
  }
}
assert.ok(visits.every((v) => v > 0.71));
const staticPoses = Object.entries(measures)
  .filter(([, poses]) => poses.size <= 3)
  .map(([key]) => key);
assert.deepEqual(staticPoses, []);
for (const [index, animal] of landmarks.entries()) {
  const surface = snowSurface(world, w.ground.bind(w), index);
  let old = excursion(index, 0),
    air = 0;
  for (let f = 1; f <= 4500; f++) {
    const t = f / 60,
      pt = excursion(index, t);
    assert.ok(hypot(pt.x - old.x, pt.y - old.y) < 0.045);
    assert.ok(pt.lift >= 0 && pt.lift <= 0.215);
    air += pt.lift > 0.06;
    old = pt;
    if (pt.run !== 0 || f % 17 !== 0) continue;
    frames.step({ ...s, t });
    for (const sign of [-1, 1]) {
      const hind = names[animal.name + ' / Haunch ' + sign];
      const toe = new Vector3(0, -0.059, -0.112)
        .multiplyScalar((index ? 0.78 : 1) * hind.scale.z)
        .applyQuaternion(hind.quaternion)
        .add(hind.position);
      const err = toe.z - surface(toe.x, toe.y);
      assert.ok(err < 0.016 && err > -0.062, animal.name + ' ' + err + ' at ' + t);
    }
  }
  assert.ok(air > 350);
}
frames.step({ ...s, t: 100, offsets: { train: -97, hare: -99, squirrel: -99 } });
approx(names['Express / Engine'].position.x, route(3).x);
approx(names['Snowshoe / Body'].position.y, excursion(0, 1).y);
approx(names['Copper tail / Body'].position.x, excursion(1, 1).x);
const clock = { t: 54.3 };
const arc = () => polarSky(clock.t, conditions(clock.t, clock.forecast), clock.forecast).arc;
for (const mode of ['clear', 'auto', 'snow', 'clear']) {
  let old = arc();
  chooseSky(clock, mode);
  approx(arc(), old);
  for (let i = 0; i < 180; i++) {
    clock.t += 1 / 60;
    const cur = arc();
    assert.ok(abs(cur - old) < 0.063, mode + ' ' + old + ' to ' + cur);
    old = cur;
  }
  if (mode === 'clear') assert.ok(arc() > 0.77);
  if (mode === 'snow') approx(arc(), 0);
}
let times = 0;
for (let i = 0; i < 60 * 132; i++) {
  const t = i / 60;
  const weather = conditions(t),
    sky = polarSky(t, weather, 'auto');
  assert.ok(sky.moon > 0 && sky.moon <= 1);
  if (weather.snow > 0.22) approx(sky.arc, 0);
  if (sky.arc > 0.6) times++;
}
assert.ok(times > 300);
console.log(
  'Animation checks',
  frames.articulated.size,
  'channels,',
  world.dust.length,
  'branches,',
  world.baubles.length,
  'ornaments',
);
