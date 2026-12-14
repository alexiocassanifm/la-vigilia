import { strict as assert } from 'node:assert';
import { conditions, shower, chooseSky } from './squalls.js';
const at = (s) => conditions(s.t, s.forecast);
let last = at({ t: 0 }),
  gap = 0,
  stops = 0,
  runs = 0,
  longest = 0;
assert(last.snow > 0.18 && last.snow < 0.56);
for (let f = 1; f <= 3600 * 60; f++) {
  const t = f / 60,
    cur = conditions(t);
  assert(cur.snow >= 0 && cur.snow <= 1 && cur.cloud >= 0 && cur.cloud <= 1);
  assert(Math.abs(cur.snow - last.snow) < 0.012);
  assert(Math.abs(cur.cloud - last.cloud) < 0.012);
  assert(Math.abs((cur.x - last.x) * 60 - cur.vx) < 0.007);
  assert(Math.abs((cur.y - last.y) * 60 - cur.vy) < 0.007);
  if (!cur.snow) {
    gap++;
    longest = Math.max(longest, gap);
  } else if (gap > 0) {
    assert(gap > 210);
    gap = 0;
    stops++;
  }
  if (cur.snow > 0.79 && last.snow <= 0.79) runs++;
  last = cur;
}
assert(stops > 110 && longest < 721 && runs > 30);
const state = { t: 7.5 };
assert(at(state).snow > 0.74);
for (const [mode, dt] of [
  ['clear', 0.2],
  ['snow', 0.7],
  ['clear', 3],
  ['snow', 3],
  ['auto', 4],
]) {
  const start = at(state);
  chooseSky(state, mode);
  assert.deepEqual(start, at(state));
  state.t += dt;
  if (dt < 2.5) continue;
  if (mode === 'clear') assert.equal(at(state).snow, 0);
  if (mode === 'snow') assert(at(state).snow > 0.93);
  if (mode === 'auto') assert.equal(at(state).snow, shower(state.t));
}
console.log('Weather', stops, 'clear intervals, longest', longest / 60, 'seconds');
console.log(Array.from({ length: 32 }, (_, i) => [i * 2, +shower(i * 2).toFixed(2)]));

const day = { t: 4 };
for (const [mode, dt] of [
  ['snow', 0.77],
  ['dawn', 0.451],
  ['clear', 0.617],
  ['dawn', 6],
  ['auto', 5],
]) {
  const past = at(day);
  chooseSky(day, mode);
  assert.deepEqual(at(day), past);
  let previous = past;
  for (let f = 0; f < dt * 144; f++) {
    day.t += 1 / 144;
    const now = at(day);
    assert.ok(now.dawn >= 0 && now.dawn <= 1 && Math.abs(now.dawn - previous.dawn) < 0.0025);
    previous = now;
  }
  if (dt >= 5) assert.equal(at(day).dawn, mode === 'dawn' ? 1 : 0);
}
