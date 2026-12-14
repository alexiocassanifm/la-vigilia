import assert from 'node:assert/strict';
import { seats, firesideShot, intervals } from './fireside.js';
import { rate, timbre } from './kindling.js';
import world from './world.json';
import { local } from './visits.js';
const room = world.rooms.Inn;
assert.equal(intervals, 60);
assert.equal(seats.length, 6);
for (const lang of [0, 1]) assert.equal(new Set(seats.map((r) => r[lang])).size, seats.length);
let samples = 0;
for (const aspect of [16 / 9, 9 / 16, 1, 1.98, 0.439, 2.4, 1.328, 0.78]) {
  for (let i = 0; i < seats.length; i++) {
    const [it, en, x, y, z] = seats[i];
    assert.ok(it && en);
    const fixed = firesideShot(room, i, 1e5, aspect, 785.6, true, false);
    const [a, b] = local(room, fixed.x, fixed.y);
    assert.ok(Math.hypot(a - x, b - y, fixed.z - z) < 0.00001);
    let last;
    for (let j = 0; j < 1750; j++) {
      const t = j / 12;
      const s = firesideShot(room, i, t, aspect, t, false, true, 0.2);
      for (const key of ['x', 'y', 'z', 'yaw', 'pitch', 'fov', 'focus', 'focalLength', 'stoke'])
        assert.ok(Number.isFinite(s[key]));
      assert.equal(s.hall, 'Inn');
      assert.equal(s.tending, 'Inn');
      assert.ok(s.relax && s.welcome && s.lullaby && s.frost);
      assert.equal(!!s.forecast, i === 4);
      assert.ok(s.focalLength > 0.81 && s.fov > 31 && s.fov <= 89);
      const [u, v] = local(room, s.x, s.y);
      assert.ok(Math.hypot(x - u, y - v, z - s.z) < 0.09);
      if (last) assert.ok(Math.hypot(u - last[0], v - last[1], s.z - last[2]) < 0.001);
      last = [u, v, s.z];
      ++samples;
    }
  }
}
console.log(samples, 'camera and focus samples');
const sizes = [];
for (let j = 0; j < 3; j++) {
  const [l, r] = timbre(j);
  const length = l.length;
  assert.ok(length > rate * 8 && r.length === length);
  assert.ok(l.every(Number.isFinite) && r.every(Number.isFinite));
  assert.ok(!sizes.includes(length));
  sizes.push(length);
  let energy = 0,
    stereo = 0,
    peak = 0,
    dc = 0;
  for (let i = 0; i < length; i++) {
    energy += l[i] ** 2 + r[i] ** 2;
    stereo += (l[i] - r[i]) ** 2;
    dc += l[i] + r[i];
    peak = Math.max(peak, Math.abs(l[i]), Math.abs(r[i]));
  }
  assert.ok(peak > 0.095 && peak < 0.79);
  assert.ok(Math.abs(dc) / (length * 2) < 0.00086);
  assert.ok(stereo / energy > 0.086 && stereo / energy < 1.6);
  const rms = Math.sqrt(energy / (length * 2));
  assert.ok(rms > 0.0055 && rms < 0.053);
  console.log('Room layer', j, 'frames', length, 'peak', peak.toFixed(3), 'RMS', rms.toFixed(4));
}
