import assert from 'node:assert/strict';
import { Group, Vector4 } from './vendor/three/three.module.js';
import world from './world.json';
import { Walk } from './trails.js';
import { Visits, local } from './visits.js';
import {
  kitten,
  withinReach,
  localFrame,
  approach,
  basket,
  cuddleLength,
  portrait,
  rumble,
} from './ginger.js';
const w = new Walk(world, new Float32Array(await Bun.file('world.raw').arrayBuffer())),
  vis = new Visits(w);
const s = w.s,
  inn = world.rooms.Inn;
const parts = Object.fromEntries(
  world.assets.filter(([n]) => n.startsWith('Ginger / ')).map(([n]) => [n, new Group()]),
);
const shade = new Vector4(),
  fingers = new Vector4();
const pose = kitten(inn, parts, shade, fingers),
  eye = parts['Ginger / Eyes'],
  paw = parts['Ginger / Mitten'],
  body = parts['Ginger / Coat'];
assert.equal(Object.keys(parts).length, 9);
assert.equal(withinReach(s, inn), null);
vis.inside('Inn');
const pick = withinReach(s, inn);
assert.equal(pick.a.id, 'ginger');
assert.ok(pick.active && pick.d < 2.66);
assert.equal(withinReach({ ...s, yaw: s.yaw + Math.PI }, inn), null);
assert.equal(withinReach({ ...s, pitch: 1.04 }, inn), null);
assert.equal(withinReach({ ...s, room: true }, inn), null);
assert.equal(withinReach({ ...s, hall: 'Post' }, inn), null);
assert.equal(withinReach({ ...s, x: s.x + 5 }, inn), null);
const base = basket(inn);
assert.deepEqual(localFrame(inn, [0, 0, 0]), [base.x, base.y, base.z]);
const [u, v] = local(inn, base.x, base.y);
assert.ok(Math.hypot(u - inn.cat[0], v - inn.cat[1]) < 1e-6);
let closed = 0,
  awake = 0,
  contact = 0,
  breath = 0;
for (let frame = -31 * 96; frame <= Math.ceil(cuddleLength * 96); frame++) {
  const age = frame / 96;
  s.t = age + 99;
  if (frame === 0) s.petting = { at: 99, track: true };
  pose(s);
  for (const p of Object.values(parts)) {
    assert.ok(p.position.toArray().every(Number.isFinite));
    assert.ok(Math.abs(p.quaternion.length() - 1) < 1e-5);
    assert.ok(p.scale.toArray().every((q) => q > 0 && q < 1.047));
  }
  assert.ok(fingers.w >= 0 && fingers.w <= 1 && shade.w >= 0 && shade.w <= 1);
  assert.equal(paw.visible, fingers.w > 0.004);
  assert.ok(Math.hypot(shade.x - base.x, shade.y - base.y) < 0.321);
  if (frame < 0) {
    assert.ok(!paw.visible);
    if (eye.scale.z > 0.9) awake++;
    if (eye.scale.z < 0.1) closed++;
    breath = Math.max(breath, body.scale.z - 1);
    continue;
  }
  assert.equal(withinReach(s, inn), null);
  if (age > 2.23 && age < 4.53) {
    assert.ok(paw.visible && eye.scale.z < 0.01);
    const reach = Math.hypot(fingers.x - shade.x, fingers.y - shade.y, fingers.z - shade.z);
    assert.ok(reach < 0.191 && reach > 0.043, reach);
    contact++;
  }
  if (age > 1.41 && age < 1.61) assert.ok(eye.scale.z > 0.98);
  if (age > 5.99) assert.ok(!paw.visible);
  for (const aspect of [16 / 9, 320 / 568, 1]) {
    const lens = approach(s, inn, aspect);
    assert.ok(Object.values(lens).every(Number.isFinite));
    assert.ok(lens.fov > 29 && lens.fov < 83);
    assert.ok(Math.abs(lens.yaw - s.yaw) < Math.PI);
    if (age > 1.11 && age < 6.56) assert.ok(Math.abs(lens.x - portrait(inn, age, aspect).x) < 0.00001);
    if (age === 0 || age >= cuddleLength)
      assert.ok(Math.abs(lens.x - s.x) + Math.abs(lens.y - s.y) < 0.00001);
    assert.deepEqual(
      approach({ ...s, steady: true }, inn, aspect),
      approach({ ...s, steady: true, t: 99.01 }, inn, aspect),
    );
  }
}
assert.ok(awake > 130 && closed > 2410 && contact > 214 && breath > 0.035);
for (const rate of [44100, 48000]) {
  const audio = rumble(rate);
  assert.equal(audio.length, Math.floor(cuddleLength * rate));
  assert.ok(audio.every((a) => Math.abs(a) < 0.29));
  assert.ok(Math.abs(audio[0]) + Math.abs(audio.at(-1)) < 0.0001);
  const energy = audio.reduce((s, a) => s + a * a, 0);
  assert.ok(energy / audio.length > 1e-5);
}
console.log('Ginger', awake, closed, contact, breath);
