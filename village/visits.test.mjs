import { Walk } from './trails.js';
import { Visits, atGlass, names, street, local, resolveRoom } from './visits.js';
import { windows, targetGlass } from './looking.js';
import { hinges } from './procession.js';
import { readFileSync as read } from 'node:fs';
import assert from 'node:assert/strict';

const raw = read('world.raw'),
  data = JSON.parse(read('world.json', 'utf8')),
  n = data.meta.n;
const w = new Walk(data, new Float32Array(raw.buffer, raw.byteOffset, n * n));
const s = w.s,
  visit = new Visits(w),
  panes = windows(data.windows);
const streetClear = () => {
  const [x, y] = w.resolve(s.x, s.y);
  return Math.hypot(s.x - x, s.y - y) < 0.003;
};
for (const [id, name] of Object.entries(atGlass)) {
  visit.glass(id);
  assert(streetClear(), name + ' street location');
  const zone = targetGlass(panes, s);
  assert.equal(zone?.item.id, data.rooms[name].windows[0], name + ' front window');
  assert(Math.abs(zone.u) + Math.abs(zone.v) < 0.001);
  console.log(id, zone.item.style, 'distance', zone.d.toFixed(2));
  s.yaw += Math.PI;
  assert(!targetGlass(panes, s));
}
let frames = 0,
  steps = 0;
for (const name of Object.keys(names)) {
  const room = data.rooms[name],
    gate = data.entries.find((e) => e[7] === room.id);
  visit.outside(name);
  assert(streetClear());
  s.yaw += Math.PI;
  assert.equal(visit.door()?.shop, name);
  for (const inward of [true, false]) {
    if (!inward) s.yaw += Math.PI;
    assert.equal(visit.door()?.a.id, inward ? 'enter' + name : 'street');
    visit.start(name);
    let running = true;
    while (running) {
      s.t += 1 / 60;
      const before = [s.x, s.y, s.z];
      running = !visit.advance();
      const [u, v] = local(room, s.x, s.y);
      const dist = Math.hypot(s.x - before[0], s.y - before[1], s.z - before[2]);
      assert(dist < 0.082, name + ' camera moved ' + dist);
      if (Math.abs(v + 0.183) < 0.418) {
        assert(Math.abs(u) < 0.266);
        assert(hinges(s.t, gate, s) > 0.9);
      }
      frames++;
    }
    assert.equal(s.hall, inward ? name : null);
  }
  assert(streetClear());
  // An exit must leave room to walk straight, beyond the landing, without
  // getting caught on the adjacent post, boxes or foliage.
  const from = [s.x, s.y];
  for (let i = 0; i < 35; i++) w.walk(0.075 * Math.sin(s.yaw), 0.075 * Math.cos(s.yaw));
  assert(Math.hypot(s.x - from[0], s.y - from[1]) > 2.62, name + ' clear exit');
  visit.inside(name);
  for (let i = 0; i < 2480; i++) {
    s.t += 1 / 48;
    s.yaw += 0.037 * Math.sin(0.024 * i);
    visit.tick(1 / 48, Math.cos(0.029 * i), Math.sin(0.014 * i), 4.7, false, () => steps++);
    const [u, v] = local(room, s.x, s.y);
    const [a, b] = resolveRoom(room, u, v);
    assert(Math.hypot(u - a, v - b) < 0.002, JSON.stringify({ name, i, u, v, a, b, objects: room.solids }));
    for (const [x, y, hw, hd] of room.solids)
      assert(
        Math.hypot(Math.max(0, Math.abs(x - u) - hw), Math.max(0, Math.abs(y - v) - hd)) > 0.2358,
        name + ' furniture',
      );
    assert(Math.abs(s.z - room.floor - 1.513) < 0.019);
  }
  console.log(name, room.solids.length, 'objects', room.lights.length, 'lights');
}
assert(steps > 90);
console.log(frames, 'threshold frames', steps, 'indoor footsteps');
