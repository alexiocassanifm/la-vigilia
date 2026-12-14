import assert from 'node:assert/strict';
import { Vector3, Euler, Group } from './vendor/three/three.module.js';
import { geometrySet, woolSet, fitSleeve, breathe, placing, downbeats } from './bellows.js';
const { tan, PI, min, max } = Math;
const model = geometrySet();
for (const object of Object.values(model)) {
  const { paint, position, normal } = object.attributes;
  for (const a of [paint, normal, position]) assert.ok(a.array.every(Number.isFinite));
  assert.equal(paint.count, position.count);
  const elements = object.index.array;
  for (let i = 0; i < elements.length; i += 3) {
    const key = paint.getW(elements[i]);
    for (const j of [1, 2]) assert.equal(paint.getW(elements[i + j]), key);
    assert.ok(key >= 1 && key <= 7);
  }
  object.computeBoundingSphere();
  assert.ok(object.boundingSphere.radius > 0.05);
}
const garment = woolSet();
for (const piece of Object.values(garment)) {
  const { position, normal, paint, uv } = piece.attributes;
  for (const a of [position, normal, paint, uv]) assert.ok(a.array.every(Number.isFinite));
  assert.ok(paint.count > 1000);
  for (let j = 0; j < position.count; j++) {
    assert.equal(paint.getW(j), 8);
  }
}
const tool = new Group(),
  arm = new Group(),
  joint = new Group();
const compressed = breathe(1.81).angle;
const relaxed = breathe(1.356).angle;
assert.ok(compressed < 0.081 && relaxed > 0.199);
for (const mark of downbeats) assert.ok(breathe(mark + 0.184).power > breathe(mark - 0.21).power);
for (const age of [-0.54, 0, 4.7, 5.8]) {
  const pose = breathe(age);
  assert.equal(pose.raise, 0);
  assert.equal(pose.power, 0);
}
const tip = new Vector3(),
  axis = new Vector3(1, 0, 0),
  point = new Vector3();
for (let j = 0; j < 288; j++)
  for (const a of [16 / 9, 9 / 16, 1, 2.4, 0.438]) {
    const f = a < 1 ? 77 : 61,
      dist = tan((PI * f) / 360);
    const t = j / 60;
    const { range, x, z, scale, pitch, turn, roll, angle, raise } = placing(t, a, f, 0, 0, false);
    const rotation = new Euler(pitch, roll, turn, 'ZXY');
    const off = new Vector3(x, range, z);
    tool.position.copy(off);
    tool.rotation.copy(rotation);
    tool.scale.setScalar(scale);
    const elbow = new Vector3(),
      sleeve = new Vector3();
    for (const side of [-1, 1]) {
      joint.rotation.x = -side * angle;
      fitSleeve(arm, tool, joint, side);
      assert.ok(Math.abs(arm.quaternion.length() - 1) < 2e-6);
      sleeve.set(0, 0, 1).applyQuaternion(arm.quaternion).applyEuler(rotation);
      elbow.copy(arm.position).multiplyScalar(scale).applyEuler(rotation).add(off);
      const full = new Vector3(0.312 * side, 0.187, -0.464);
      assert.ok(sleeve.dot(full.sub(elbow).normalize()) > 0.999999);
      if (raise > 0.98) {
        assert.ok(elbow.y > 0.389 && elbow.y < 0.923);
        assert.ok(elbow.z < 0.06);
      }
    }
    tip.set(0, 0.144, 0).multiplyScalar(scale).applyEuler(rotation).add(off);
    if (raise > 0.98) {
      assert.ok(tip.y > 0.6);
      assert.ok(tip.x / (dist * a * tip.y) > 0.002 && tip.x / (dist * a * tip.y) < 0.375);
      assert.ok(tip.z / (dist * tip.y) < -0.033 && tip.z / (dist * tip.y) > -0.426);
      for (const side of [-1, 1]) {
        point
          .set(0, -0.153, side * 0.025)
          .applyAxisAngle(axis, -side * angle)
          .multiplyScalar(scale)
          .applyEuler(rotation)
          .add(off);
        assert.ok(point.y > 0.51 && point.x / (dist * a * point.y) < 0.85);
        assert.ok(point.z / (dist * point.y) > -1);
      }
    }
  }
console.log('Bellows', downbeats.length, 'strokes on 1440 camera poses');
