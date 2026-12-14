import { Walk } from './trails.js';
import { Visits, atGlass, names } from './visits.js';
import { readFileSync as read } from 'node:fs';
import assert from 'node:assert/strict';
const raw = read('world.raw'),
  data = JSON.parse(read('world.json', 'utf8')),
  n = data.meta.n;
const w = new Walk(data, new Float32Array(raw.buffer, raw.byteOffset, n * n));
let s = w.s;
const free = (x, y) => {
  const [u, v] = w.resolve(x, y);
  return Math.hypot(u - x, v - y) < 0.0001;
};
const near = (x, y, t) => Math.hypot(t[0] - x, t[1] - y);
const show = () => [s.x, s.y, s.z, s.yaw, s.pitch].map((x) => Number(x.toFixed(2)));
console.log('Spawn', show(), w.place(), free(s.x, s.y));
let nodes = [],
  goals = [];
for (let a of w.areas) {
  w.jump(a.id);
  const r = w.area();
  console.log(a.id, show(), w.place(), r?.a.id, r?.active, free(s.x, s.y));
  assert.ok(r?.a.id === a.id && r?.active && free(s.x, s.y));
  goals.push([a.id, s.x, s.y]);
}
const shops = new Visits(w);
for (const name of Object.keys(names)) {
  shops.outside(name);
  goals.push(['Door ' + name, s.x, s.y]);
}
for (const [id, name] of Object.entries(atGlass)) {
  shops.glass(id);
  goals.push(['Window ' + name, s.x, s.y]);
}
w.jump('start');
const tile = 0.2,
  W = 250;
const idx = (x, y) => Math.round(x / tile) + 125 + (Math.round(y / tile) + 125) * W;
const xy = (k) => [((k % W) - 125) * tile, (Math.floor(k / W) - 125) * tile];
const route = new Map(),
  queue = [idx(s.x, s.y)];
route.set(queue[0], null);
for (let i = 0; i < queue.length; i++) {
  for (let d of [1, -1, W, -W]) {
    let j = queue[i] + d;
    if (route.has(j)) continue;
    let [x, y] = xy(j);
    if (!free(x, y)) continue;
    route.set(j, queue[i]);
    queue.push(j);
  }
}
console.log('Traversable m²', queue.length * tile * tile);
for (let [id, x, y] of [...goals, ['east', 17, -9.2], ['east bank', 17, -16]]) {
  let p = idx(x, y),
    pts = [];
  if (!route.has(p)) p = [...route.keys()].find((k) => near(x, y, xy(k)) < 0.32);
  assert.ok(p, 'No path to ' + id);
  while (p != null) {
    pts.unshift(xy(p));
    p = route.get(p);
  }
  w.jump('start');
  for (let [x1, y1] of pts) w.walk(x1 - s.x, y1 - s.y);
  console.log(id, Math.round(pts.length * tile), 'm, target drift', near(x, y, [s.x, s.y]).toFixed(3));
  assert.ok(near(x, y, [s.x, s.y]) < 0.4);
}
w.jump('start');
for (let i = 0; i < 60 * 10; i++) {
  w.tick(1 / 60, 1, 0, 2.77, false, () => {});
  if (i % 90 === 0) console.log('straight', show(), w.place(), w.area()?.a.id, w.area()?.active);
}
for (let i = 0; i < 300; i++) {
  let yaw = (Math.random() - 0.5) * Math.PI * 2;
  let p = queue[Math.floor(Math.random() * queue.length)];
  [s.x, s.y] = xy(p);
  s.yaw = yaw;
  let x = s.x,
    y = s.y;
  for (let j = 0; j < 20; j++) {
    w.walk(0.3 * Math.sin(yaw), 0.3 * Math.cos(yaw));
    assert.ok(Math.hypot(x - s.x, y - s.y) < 0.51);
    assert.ok(Math.abs(s.y + 9.2) > 4.82 || w.deck(s.x, s.y) != null, 'River crossing outside deck');
    x = s.x;
    y = s.y;
  }
}
