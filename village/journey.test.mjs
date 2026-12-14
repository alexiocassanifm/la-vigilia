import world from './world.json';
import { starts, cueSheet, chapters, makeShot, chapterFor, cutFor, rate, ends } from './journey.js';
import assert from 'node:assert/strict';
import { labels } from './trails.js';
import { atGlass } from './visits.js';
const { floor, abs, min, max, hypot, sin, cos, atan2 } = Math;
const total = rate * ends;
const options = new Set([
  ...Object.keys(labels),
  ...Object.keys(atGlass),
  ...Object.keys(world.rooms),
  'midnight',
  'robin',
  'train',
  'crossing',
]);
assert.equal(starts.at(-1), total);
assert.equal(starts[0], 0);
for (let i = 0; i < starts.length - 1; i++) {
  const [f, t, id, it, en] = cueSheet[i];
  assert(options.has(id), id);
  assert(it && en && Number.isFinite(t));
  assert.equal(cutFor(f), i);
  assert.equal(cutFor(starts[i + 1] - 0.01), i);
  assert.equal(chapters[chapterFor(f)][2], id);
  assert(starts[i + 1] - f >= rate);
}
let speed = 0,
  turn = 0,
  lens = 0;
for (const aspect of [16 / 9, 320 / 568, 21 / 9])
  for (const steady of [false, true]) {
    let old = null;
    for (let f = 0; f <= total; f += 0.5) {
      const s = makeShot(world, f, aspect, steady);
      for (const k of ['x', 'y', 'z', 'yaw', 'pitch', 'fov', 't', 'focalLength', 'focus'])
        assert(Number.isFinite(s[k]), [f, k]);
      assert(s.fov >= 10 && s.fov < 90);
      assert(s.z > 0.25 && s.z < 32);
      assert(s.yielding >= 0 && s.yielding <= 1 && s.stoke >= 0 && s.stoke <= 1);
      if (s.hall) assert(world.rooms[s.hall]);
      if (old && cutFor(f) === cutFor(f - 0.5)) {
        const yaw = s.yaw - old.yaw;
        const dist = hypot(old.x - s.x, old.y - s.y, old.z - s.z);
        const degrees = abs(old.fov - s.fov);
        const step = hypot(atan2(sin(yaw), cos(yaw)), s.pitch - old.pitch);
        if (steady) assert(dist < 1e-6 && step < 1e-6, [f, dist, step]);
        speed = max(speed, dist * rate * 2);
        turn = max(turn, step * rate * 2);
        lens = max(lens, degrees * rate * 2);
      }
      old = s;
    }
  }
assert(speed < 5.24 && turn < 0.54 && lens < 49.1, 'Camera continuity');
console.log('Tour', starts.length - 1, 'shots', chapters.length, 'stops', total, 'frames', {
  speed,
  turn,
  lens,
});
