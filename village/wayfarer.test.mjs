import assert from 'node:assert/strict';
import { available, lift, take, sway, lampPosition, wayfarer } from './wayfarer.js';
import { BufferGeometry, Mesh, PerspectiveCamera, Vector3 } from './vendor/three/three.module.js';
import route from './crossing.json';
const almost = (a, b, tol = 1e-6) =>
  assert.ok(Math.abs(a - b) < tol, 'Difference ' + [a, b, tol].join(' '));
const s = { x: -0.233, y: -15, z: 1.75, yaw: 0.034, pitch: -0.491, t: 1 };
const get = () => lampPosition(s, s.yaw, s.pitch, 16 / 9, 61);
assert.ok(available(s));
assert.equal(get(), null);
take(s);
almost(lift(s), 0);
s.t += 0.38;
const raised = lift(s);
assert.ok(raised > 0.49 && raised < 0.67);
take(s);
almost(lift(s), raised);
s.t += 0.089;
const half = lift(s);
assert.ok(half > 0 && half < raised);
take(s);
almost(lift(s), half);
s.t += 1;
almost(lift(s), 1);
assert.ok(get().power > 0.91 && get().power < 1.091);
for (const [name, value] of Object.entries({
  ride: {},
  hall: 'Inn',
  room: true,
  offering: {},
  robinFocus: 1.18,
  petting: {},
  midnight: { track: true },
  fov: 48,
})) {
  s[name] = value;
  assert.equal(get(), null, name);
  delete s[name];
}
s.treat = { at: s.t };
assert.ok(get());
s.t += 0.29;
assert.equal(get(), null);
s.t += 3.68;
assert.ok(get());
delete s.treat;
s.steady = true;
for (let i = 0; i < 2; i++) {
  take(s);
  assert.equal(lift(s), i);
}
delete s.steady;
s.carry.at = -3;
const camera = new PerspectiveCamera(61, 1.77, 0.035, 489);
camera.up.set(0, 0, 1);
const handNames = {};
for (const name of ['Lantern', 'Glove', 'Flame', 'Glass']) {
  const obj = new Mesh(new BufferGeometry());
  obj.name = 'Wayfarer / ' + name;
  handNames[obj.name] = obj;
}
const shaders = {};
const swing = wayfarer(handNames, shaders, '', '');
const items = Object.values(handNames);
for (let f = 0; f < 720; f++) {
  s.t += 1 / 60;
  const yaw = 4.8 * Math.sin(f / 77),
    pitch = 1.332 * Math.cos(f / 76);
  s.yaw = yaw;
  sway(s, f / 5, 1, 1 / 60);
  assert.ok(Math.abs(s.carry.turn) <= 0.17);
  for (const a of [0.398, 0.49, 0.665, 1, 1.333, 1.777, 2.44, 2.91]) {
    camera.aspect = a;
    camera.fov = a < 1 ? 77 : 61;
    camera.position.set(s.x, s.y, s.z);
    const dir = new Vector3(
      Math.sin(yaw) * Math.cos(pitch),
      Math.cos(yaw) * Math.cos(pitch),
      Math.sin(pitch),
    );
    camera.lookAt(camera.position.clone().add(dir));
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    swing(s, camera, yaw, pitch);
    const loc = shaders.walkLight.value;
    almost(shaders.beam.value.length(), 1);
    const wick = new Vector3(loc.x, loc.y, loc.z);
    const origin = items[0].localToWorld(new Vector3(0, 0, 0.134));
    almost(origin.distanceTo(wick), 0);
    for (const o of items) {
      assert.ok(o.visible);
      almost(o.position.distanceTo(items[0].position), 0);
    }
    const p = wick.project(camera);
    assert.ok(p.x > 0.32 && p.x < 0.88 && p.y < -0.408 && p.y > -0.84, JSON.stringify([f, a, p]));
    assert.ok(p.z < 1 && p.z > 0);
  }
}
s.room = true;
swing(s, camera, 0, 0);
assert.ok(items.every((o) => !o.visible));
assert.equal(shaders.walkLight.value.w, 0);
assert.equal(route.length, 312);
let prev = 0;
for (const [n, x, y, z, yaw, pitch, fov, px, py, pz, angle, tilt, heading, scale, power] of route) {
  assert.ok(
    [n, x, y, z, yaw, pitch, fov, px, py, pz, angle, tilt, heading, scale, power].every(Number.isFinite),
  );
  if (prev) assert.ok(y >= prev && y - prev < 0.071);
  const reach = Math.hypot(x - px, y - py, z - pz);
  assert.ok(reach > 0.58 && reach < 0.834);
  assert.ok(power > 0.91 && power < 1.091);
  prev = y;
}
console.log('Lantern poses', 720 * 8, 'Bridge frames', route.length);
