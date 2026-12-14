import assert from 'node:assert/strict';
import world from './world.json';
import { span } from './festoons.js';
import { conditions } from './squalls.js';
const w = world.assets.find(([k]) => k === 'Strings of light');
assert.ok(world.festoons.length >= 9);
for (const [id, line] of world.festoons.entries()) {
  assert.equal(line.beads.length, line.intervals - 1);
  let prev = line.first + 5 * (line.intervals + 1);
  for (const [first, count, z, h] of line.beads) {
    assert.equal(first, prev);
    prev += count;
    if (h >= 0) {
      assert.ok(z > world.halos[h][2] && z - world.halos[h][2] < 0.489);
    }
  }
  assert.ok(prev <= w[1]);
  let high = 0,
    last = null;
  for (let f = 0; f <= 1440; f++) {
    const t = f / 24,
      air = conditions(t);
    const start = span(line, id, 0, t, air, []),
      end = span(line, id, line.intervals, t, air, []);
    const mid = span(line, id, Math.round(line.intervals * 0.5), t, air, []);
    assert.ok(Math.abs(start[0]) < 1e-5 && Math.abs(end[0]) < 1e-5);
    assert.ok(Math.abs(mid[0]) < 0.77 && mid[1] >= 0 && mid[1] < 0.222);
    if (last) assert.ok(Math.abs(last[0] - mid[0]) < 0.054);
    high = Math.max(high, Math.abs(mid[0]));
    last = mid;
  }
  assert.ok(high > 0.073);
}
console.log(world.festoons.length, 'spans');
