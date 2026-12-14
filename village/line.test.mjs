import assert from 'node:assert/strict';
import { Group, Vector3 } from './vendor/three/three.module.js';
import world from './world.json';
import { Walk } from './trails.js';
import { timetable, railPoint, railway, railJourney, passageTime } from './line.js';
const { line } = world;
const walker = new Walk(world, new Float32Array(await Bun.file('world.raw').arrayBuffer()));
walker.jump('station');
assert.ok(walker.area()?.active && walker.area().a.id === 'station');
assert.ok(line.length > 200 && line.trucks.length === 5);
assert.ok(line.points.length > 1200);
const actors = Object.fromEntries(
  world.assets
    .filter(([n, , , , , , m]) => m && n.startsWith('Northbound /'))
    .map(([n]) => [n, Object.assign(new Group(), { name: n })]),
);
const parts = new Set(),
  poses = {},
  shaders = {};
const run = railway(line, actors, shaders, parts);
const { abs, min, max } = Math;
let last = null,
  gap = 1,
  shift = 0,
  motion = 0,
  height = 0,
  drift = 0,
  prev = 0;
const clock = 48;
for (let frame = 0; frame <= clock * line.duration; frame++) {
  const t = frame / clock;
  const { d, speed } = timetable(line, t);
  const state = { t };
  run(state);
  assert.equal(state.express.speed, speed);
  assert.ok(speed >= 0 && speed < 5);
  if (frame && frame < clock * line.duration) {
    assert.ok(d >= prev - 1e-8);
    assert.ok(Math.abs((d - prev) * clock - speed) < 0.017);
  }
  prev = d;
  for (const id of parts) {
    const o = actors[id];
    assert.ok(Number.isFinite(o.position.z + o.quaternion.w + o.scale.x), id);
    if (!frame) poses[id] = o.clone();
    if (frame === clock * line.duration) {
      assert.ok(poses[id].position.distanceTo(o.position) < 1e-7, id);
      assert.ok(poses[id].quaternion.angleTo(o.quaternion) < 1e-6, id);
    }
    if (id.includes('Valve gear')) drift = max(drift, abs(o.scale.x - 0.845));
    if (id.includes('coupling')) gap = min(gap, 0.45 * o.scale.x);
  }
  for (const [name, span, back, axles] of line.trucks) {
    const o = actors['Northbound / ' + name];
    for (let j = 0; j < axles.length; j++) {
      const [a, n] = axles[j];
      const wheel = actors['Northbound / ' + name + ' axle ' + j];
      const base = railPoint(line, d - back + a);
      const radius = line.length / (2 * Math.PI * n);
      assert.ok(abs(base.distanceTo(wheel.position) - radius) < 0.0026);
      const pin = new Vector3(a, 0, radius - 0.002).applyQuaternion(o.quaternion).add(o.position);
      shift = max(shift, pin.distanceTo(wheel.position));
    }
  }
  const journey = railJourney(line, t - 3.68);
  const camera = new Vector3(journey.x, journey.y, journey.z);
  height = max(height, camera.z);
  if (last) motion = max(motion, camera.distanceTo(last) * clock);
  last = camera;
  const seat = actors['Northbound / Vista'];
  const local = camera.clone().sub(seat.position).applyQuaternion(seat.quaternion.clone().invert());
  assert.ok(abs(local.x) < 0.11 && abs(local.y) < 0.2 && local.z > 1.61 && local.z < 1.713);
  const front = railJourney(line, t - 3.68, 0, 0, false, true);
  const engine = actors['Northbound / No 24'];
  const eye = new Vector3(front.x, front.y, front.z)
    .sub(engine.position)
    .applyQuaternion(engine.quaternion.clone().invert());
  assert.ok(eye.x > 1.35 && eye.z > 1.93);
}
assert.ok(height > 10);
assert.ok(motion < 5.4 && gap > 0.42 && drift < 0.18);
assert.equal(timetable(line, railJourney(line, passageTime).ride.time).speed, 0);
assert.deepEqual([...parts].sort(), Object.keys(actors).sort());
console.log('Track', line.length, parts.size, { gap, motion, height, drift, shift });
