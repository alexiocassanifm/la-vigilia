import assert from 'node:assert/strict';
import { Vector3 as V } from './vendor/three/three.module.js';
import world from './world.json';
import {
  route,
  conveyance,
  theatre,
  crossingTime,
  lastStar,
  evening,
  starlight,
  beginFlight,
  freeCamera,
  follow,
  dolly,
  moonSeat,
  moonYaw,
  moonPitch,
} from './moonpath.js';
const { sin, cos, abs, min, max, PI, hypot } = Math;
const { car, arm, team, knots, position } = conveyance();
const names = new Set(world.assets.map((a) => a[0]));
assert.equal(team.length, 8);
assert.equal(Object.keys(team[0].parts).length, 24);
for (const n of Object.keys(team[0].parts)) assert(names.has('Cinnamon / ' + n));
assert(names.has('Midnight / Driver') && names.has('Midnight / Greeting'));
assert(
  route(crossingTime)
    .normalize()
    .distanceTo(new V(sin(moonYaw) * cos(moonPitch), cos(moonYaw) * cos(moonPitch), sin(moonPitch))) < 1e-8,
);
const all = [car, arm, ...team.flatMap((a) => Object.values(a.parts))];
const prev = all.map(() => new V());
const bits = (unit) => [unit.body, unit.head, unit.neck, ...unit.legs.map((l) => l.hoof)];
let gap = 1e5,
  clearance = 1e5,
  swift = 0,
  rope = 0,
  range = 1e5,
  limit = 0;
const right = new V(),
  up = new V(),
  forward = new V(),
  eye = new V(...moonSeat),
  ray = new V();
for (let i = 0; i < lastStar * 72; i++) {
  const t = i / 72;
  position(t);
  all.forEach((unit, j) => {
    assert(abs(unit.quaternion.length() - 1) < 1e-6);
    assert(unit.scale.x > 0.87 && unit.scale.x < 1.24);
    assert(unit.position.z > 19);
    if (i) swift = max(swift, unit.position.distanceTo(prev[j]) * 72);
    prev[j].copy(unit.position);
  });
  assert(abs(arm.position.distanceTo(car.position) - hypot(0.061, 0.249, 1.619)) < 1e-8);
  for (const a of knots)
    for (let k = 1; k < a.length; k++) {
      const d = a[k].distanceTo(a[k - 1]);
      range = min(range, d);
      rope = max(rope, d);
    }
  for (let k = 0; k < 8; k++) {
    const a = team[k];
    for (const l of a.legs) {
      assert(
        abs(l.upper.position.distanceTo(l.middle.position) - (l.rear ? 0.36 : 0.309) * a.body.scale.x) <
          1e-6,
      );
      assert(
        abs(l.hoof.position.distanceTo(l.lower.position) - (l.rear ? 0.338 : 0.303) * a.body.scale.x) <
          1e-6,
      );
    }
    for (let j = k + 1; j < 8; j++) {
      const b = team[j];
      gap = min(gap, a.body.position.distanceTo(b.body.position));
      if (j - k > 3) continue;
      for (const l of bits(a))
        for (const r of bits(b)) clearance = min(clearance, l.position.distanceTo(r.position));
    }
  }
  if (t > 6.49 && t < 7.74)
    for (const aspect of [16 / 9, 1, 1.49, 0.5625, 0.45]) {
      const { yaw, pitch, fov } = theatre(t, -0.03168, 0.045, aspect, false);
      const k = Math.tan((fov * PI) / 360);
      forward.set(sin(yaw) * cos(pitch), cos(yaw) * cos(pitch), sin(pitch));
      right.set(cos(yaw), -sin(yaw), 0);
      up.crossVectors(right, forward);
      for (const item of all) {
        ray.subVectors(item.position, eye);
        const depth = ray.dot(forward);
        assert(depth > 49);
        limit = max(limit, abs(ray.dot(right)) / (k * aspect * depth), abs(ray.dot(up)) / (k * depth));
      }
    }
}
assert(gap > 1.17 && clearance > 0.297, 'hoof clearance');
assert(swift < 52 && range > 0.65 && rope < 2.71, 'speed and separation');
assert(limit < 0.9, 'frame margins');
console.log(
  'Midnight',
  all.length,
  'poses, nearest hoof',
  clearance.toFixed(3),
  'm, frame extent',
  limit.toFixed(4),
);
for (const aspect of [1.7778, 0.493])
  for (const steady of [true, false]) {
    for (const escape of [true, false]) {
      let s = { t: 34.79, yaw: -0.029, pitch: 0.045 };
      beginFlight(s);
      for (let j = 0; j < 1260; j++) {
        s.t = 34.79 + j / 72;
        if (j === 520 && escape) freeCamera(s);
        follow(s, aspect, steady);
        assert(Number.isFinite(s.yaw + s.pitch + (s.fov ?? 0)));
        const d = dolly(s);
        assert(d >= 0 && d <= 1);
        if (j === 500) assert(d > 0.99);
        if (j >= 570 && escape) assert(d === 0 && s.fov == null);
      }
      assert(!s.midnight && s.fov == null);
      if (!escape) assert.equal(s.yaw, -0.029);
    }
  }
assert.equal(starlight(0) + evening(0) + starlight(lastStar) + evening(lastStar), 0);
assert.equal(starlight(crossingTime) + evening(crossingTime), 2);
