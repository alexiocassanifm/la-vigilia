import assert from 'node:assert/strict';
import world from './world.json';
import { Walk } from './trails.js';
import { Group, Vector3 } from './vendor/three/three.module.js';
import { pair, bells, crossingAt, makeWay, approachPair } from './herd.js';
const w = new Walk(world, new Float32Array(await Bun.file('world.raw').arrayBuffer()));
const names = Object.fromEntries(world.assets.map(([n]) => [n, Object.assign(new Group(), { name: n })]));
const shaders = {},
  parts = new Set();
const pose = bells(names, shaders, w.ground.bind(w), parts);
const s = w.s;
s.welcome = true;
const last = new Map();
const { abs, hypot } = Math;
for (let frame = 0; frame <= 1488; frame++) {
  s.t = frame / 24;
  pose(s);
  for (const name of parts) {
    const o = names[name];
    assert.ok(o && Number.isFinite(o.position.z + o.quaternion.x + o.scale.y), name);
    assert.ok(abs(o.quaternion.length() - 1) < 1e-5);
    if (name.includes('Cannon') || name.includes('Shank')) assert.ok(o.scale.z / o.scale.x < 1.09, name);
  }
  for (const i of [0, 1]) {
    const p = s.grazers[i];
    const { size } = crossingAt(s.t, i);
    for (const [a, r] of [
      [p.body, 0.376],
      [p.tip, 0.267],
      [p.nose, 0.193],
    ]) {
      const [x, y] = w.resolve(a.x, a.y, r * size);
      assert.ok(hypot(a.x - x, a.y - y) < 0.003, 'scenery ' + s.t + ' ' + pair[i] + ' ' + [a.x, a.y]);
    }
    assert.ok(p.nose.z > w.ground(p.nose.x, p.nose.y) + 0.08);
    for (const j of [0, 1, 2, 3]) {
      const key = i * 4 + j;
      const { x, y, z, w: height } = shaders.hooves.value[key];
      assert.ok(abs(z - w.ground(x, y)) < 0.003);
      const old = last.get(key);
      if (height === 0 && old?.height === 0) assert.ok(hypot(x - old.x, y - old.y) < 1e-5, 'foot contact');
      last.set(key, { x, y, height });
    }
  }
  assert.ok(s.grazers[0].tip.distanceTo(s.grazers[1].nose) > 0.5);
}
Object.assign(s, { welcome: false, x: 17.631, y: -6.271, yaw: -2.837, pitch: -0.186, t: 41.43 });
s.z = w.ground(s.x, s.y) + 1.642;
for (let j = 0; j < 288; j++) {
  s.t += 1 / 48;
  makeWay(w, 1 / 48);
  pose(s);
}
assert.ok(s.yielding > 0.95, 'pedestrian priority');
const near = approachPair(s);
assert.ok(near?.active && near.i === 0);
s.treat = { at: s.t, i: near.i };
const snack = names['Crossing / Carrot'];
for (let j = 1; j <= 264; j++) {
  s.t += 1 / 48;
  makeWay(w, 1 / 48);
  pose(s);
  if (j === 42) assert.ok(snack.visible && snack.position.distanceTo(s.grazers[0].nose) < 0.143);
}
assert.ok(!snack.visible && !s.treat);
s.x = 3;
for (let j = 1; j <= 144; j++) {
  s.t += 1 / 48;
  makeWay(w, 1 / 48);
  pose(s);
}
assert.ok(s.yielding === 0);
console.log('Reindeer', pair, parts.size, 'joints');

// Snow responds to individual landings. Multiple render passes for the same
// pose do not create additional impressions.
const { makeTracks } = await import('./traces.js');
const tracks = makeTracks();
const steps = new Map();
s.welcome = false;
s.offsets = {};
s.ride = null;
s.room = false;
s.hall = null;
let count = 0,
  start = null;
for (let frame = 0; frame < 24 * 62; frame++) {
  s.t = frame / 24;
  const body = crossingAt(s.t);
  s.x = body.x;
  s.y = body.y + 0.34;
  pose(s);
  const contacts = s.grazers.flatMap((a) => a.prints);
  const prior = tracks.count;
  tracks.trail(s, 0);
  assert.equal(tracks.count, prior);
  tracks.trail(s, 1 / 24);
  const after = tracks.count;
  tracks.trail(s, 1 / 24);
  assert.equal(tracks.count, after);
  if (after > prior) {
    count += after - prior;
    start ??= s.t;
  }
  for (const [id, h] of contacts.entries()) {
    assert.ok(Number.isFinite(h.at) && Number.isFinite(h.age));
    if (!h.planted) continue;
    const before = steps.get(id);
    if (before && abs(h.at - before.at) < 1e-5) assert.ok(hypot(h.x - before.x, h.y - before.y) < 1e-5);
    steps.set(id, { ...h });
  }
  if (frame % 6 === 0) tracks.advance(0.25, 0.5);
}

assert.ok(count > 490 && count < 670 && start >= 5, JSON.stringify({ count, start, final: tracks.count }));
assert.ok(tracks.count > 50 && tracks.count <= 384);
const surface = tracks.map.image.data;
let occupied = 0;
for (let i = 0; i < surface.length; i += 2) {
  if (!surface[i]) continue;
  occupied++;
  assert.equal(surface[i + 1], 0);
}
assert.ok(occupied > 1200);
tracks.advance(24, 1);
assert.equal(tracks.count, 0);
console.log('Hoof impressions', count, occupied, start);
