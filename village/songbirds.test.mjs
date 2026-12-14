import assert from 'node:assert/strict';
import world from './world.json';
import { Group, Vector3 } from './vendor/three/three.module.js';
import { atFeeder, robinView, beginOffering, carry, offeringTime, songbirds } from './songbirds.js';
const channels = new Set();
const names = Object.fromEntries(
  world.assets
    .filter(([name]) => /^(Robin \/|Tit \/|Offering$)/.test(name))
    .map(([name]) => [name, Object.assign(new Group(), { name })]),
);
const update = songbirds(world, names, channels),
  visible = () => names.Offering.visible;
assert.equal(channels.size, 19);
const [x, y, z, yaw, pitch, t] = robinView;
const s = { x, y, z, yaw, pitch, t };
assert.equal(atFeeder(s, world)?.a.id, 'seeds');
assert.equal(atFeeder({ ...s, hall: 'Inn' }, world), null);
assert.equal(atFeeder({ ...s, yaw: s.yaw + Math.PI }, world), null);
assert.equal(atFeeder({ ...s, ride: {} }, world), null);
assert.ok(atFeeder(s, world).active);
const robin = names['Robin / Breast'],
  tit = names['Tit / Breast'],
  head = names['Robin / Crown'];
const vector = (o) => o.position.clone();
const point = (mesh, x, y, z) =>
  new Vector3(x, y, z).multiply(mesh.scale).applyQuaternion(mesh.quaternion).add(mesh.position);
let before,
  blue,
  minGap = Infinity,
  maxSpeed = 0;
for (let frame = 0; frame <= 62 * 72; frame++) {
  s.t = frame / 72;
  update(s);
  for (const name of channels) {
    const o = names[name];
    assert.ok(o.position.toArray().every(Number.isFinite));
    assert.ok(Math.abs(o.quaternion.length() - 1) < 0.00001);
    assert.ok(o.scale.toArray().every((v) => v > 0 && v < 3));
  }
  assert.ok(!visible());
  if (before) {
    const dist = Math.max(before.distanceTo(robin.position), blue.distanceTo(tit.position));
    maxSpeed = Math.max(maxSpeed, dist * 72);
    assert.ok(dist < 0.172, 'Discontinuous position at ' + s.t + ' s');
  }
  minGap = Math.min(minGap, point(robin, 0, 0, 0.063).distanceTo(point(tit, 0, 0, 0.063)));
  before = vector(robin);
  blue = vector(tit);
}
assert.ok(minGap > 0.12);
s.t = t;
beginOffering(s);
let height = Infinity;
let grip = 0;
for (let frame = 0; frame <= Math.ceil((offeringTime + 0.5) * 96); frame++) {
  const age = frame / 96;
  s.t = t + age;
  carry(s);
  update(s);
  if (age > 1.6 && age < 4.96) {
    assert.ok(visible());
    const fingers = names.Offering;
    fingers.updateMatrixWorld(true);
    for (const key of ['Port', 'Starboard']) {
      const toe = point(names['Robin / ' + key], 0.001, 0.001, -0.039);
      const local = fingers.worldToLocal(toe);
      assert.ok(Math.abs(local.x) < 0.051 && Math.abs(local.y) < 0.079);
      assert.ok(local.z > -0.005 && local.z < 0.012);
      grip++;
    }
    const beak = fingers.worldToLocal(point(head, 0.046, 0, -0.00644));
    height = Math.min(height, beak.z);
  }
}
assert.equal(s.offering, undefined);
assert.equal(visible(), false);
assert.ok(height > -0.007 && height < 0.016, 'Beak height ' + height);
s.t = t;
beginOffering(s);
s.t += 1.87;
carry(s);
update(s);
assert.ok(visible());
s.x += 0.107;
carry(s);
assert.ok(s.offering.leave);
s.t += 0.708;
carry(s);
update(s);
assert.ok(!visible());
s.hall = 'Potters';
carry(s);
assert.ok(!s.offering);
console.log({ minGap, maxSpeed, grip, height });
