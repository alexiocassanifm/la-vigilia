import assert from 'node:assert/strict';
import { BufferGeometry, BufferAttribute, Sphere } from './vendor/three/three.module.js';
import world from './world.json';
import english from './Voci/en/takes.json';
import italian from './Voci/takes.json';
import { score } from './diction.js';
import { targets, deformation } from './expressions.js';
import { speechAt, perform } from './santa.js';
import { actor } from './puppet.mjs';

const bytes = await Bun.file('world.raw').arrayBuffer();
const archive = world.cabin.features;
const parts = actor();
const patches = targets(archive);
const raw = {};
const meshes = {};
for (const role of Object.keys(archive)) {
  const [name, n, k, mn, scale, , , , offset] = world.assets.find((row) => row[0] === 'Bottega / ' + role);
  const position = new Uint16Array(bytes, offset, n * 3);
  const decoded = Float32Array.from(position, (v, k) => mn[k % 3] + (scale[k % 3] * v) / 65535);
  const mesh = new BufferGeometry();
  mesh.boundingSphere = new Sphere();
  mesh.setAttribute('position', new BufferAttribute(decoded.slice(), 3));
  const align = (n) => (n + 3) & ~3;
  const Index = n < 65536 ? Uint16Array : Uint32Array;
  mesh.setIndex(new BufferAttribute(new Index(bytes, offset + align(n * 6) + align(n * 3) + 8 * n, k), 1));
  meshes[role] = { geometry: mesh };
  raw[role] = decoded;
  for (const p of patches.filter((p) => p.role === role)) {
    assert.equal(p.start % 3, 0);
    assert.ok(p.start >= 0 && p.start + p.displacement.length <= decoded.length, name + ' / ' + p.key);
    assert.ok(p.displacement.every(Number.isFinite));
    assert.ok(p.displacement.some((n) => Math.abs(n) > 1e-5));
  }
}
const move = deformation(meshes, archive);
const weights = (t, speech) => perform(parts, { x: 0, y: -1.47, z: 1.66, t, speech });
function coord(role, v, axis, shapes) {
  const i = v * 3 + axis;
  let q = raw[role][i];
  for (const p of patches) {
    if (p.role !== role) continue;
    q += (p.displacement[i - p.start] || 0) * shapes[role][p.key];
  }
  return q;
}
const sample = (keys) => {
  const z = (v) => coord('Smile', v, 2, keys);
  const x = (v) => coord('Smile', v, 0, keys);
  return [z(24) - z(490 + 24), x(48) - x(0)];
};
const neutral = weights(0, null);
const eye = (keys, side) => coord('Lids ' + side, 21, 2, keys) - coord('Lids ' + side, 1369 + 21, 2, keys);
for (const side of ['L', 'R']) {
  assert.ok(eye(neutral, side) > 0.033);
  const shut = weights(1.736, { timing: 1.736 });
  assert.ok(Math.abs(eye(shut, side)) < 0.00012, 'Closed eyelids meet');
}
function compare(pose) {
  move(pose);
  for (const role of Object.keys(archive)) {
    const geometry = meshes[role].geometry;
    const pos = geometry.getAttribute('position').array;
    for (let i = 0; i < pos.length; i += 31)
      assert.ok(Math.abs(pos[i] - coord(role, Math.floor(i / 3), i % 3, pose)) < 1e-6);
    if (role !== 'Head') assert.ok(geometry.getAttribute('normal').array.every(Number.isFinite));
  }
}
const recordings = [...english, ...italian];
assert.deepEqual(Object.keys(score).sort(), recordings.map((t) => t.name).sort());
const contacts = new Set();
for (const take of recordings) {
  const cues = score[take.name];
  const seals = [],
    open = [],
    wide = [],
    round = [];
  let last = -1,
    prev = 0,
    fastest = 0,
    peak = 0;
  assert.equal(speechAt(take, -0.01), null);
  assert.equal(speechAt(take, take.seconds + 0.01), null);
  for (const [stamp, phoneme] of cues) {
    assert.ok(stamp > last && stamp <= take.seconds, take.name + ' ' + stamp);
    last = stamp;
    const t = Math.max(0, stamp - 0.016);
    const pose = weights(t, speechAt(take, t));
    const [gap, width] = sample(pose);
    switch (phoneme) {
      case 'M':
        seals.push(stamp);
        assert.ok(gap >= 0 && gap < 0.00104, take.name + ' ' + gap);
        break;
      case 'A':
        open.push(gap);
        break;
      case 'F':
        assert.ok(pose.Smile.dental > 0.98);
        break;
      case 'I':
        wide.push(width);
        break;
      case 'U':
        round.push(width);
        break;
    }
  }
  for (let j = 0; j <= Math.floor(120 * take.seconds); j++) {
    const t = j / 120;
    const pose = weights(t, speechAt(take, t));
    const [gap, width] = sample(pose);
    assert.ok(gap >= 0 && gap < 0.057 && width > 0.051 && width < 0.16, take.name + ' ' + t);
    for (const { role, key } of patches) assert.ok(pose[role][key] >= 0 && pose[role][key] <= 1);
    if (j % 211 === 0) compare(pose);
    peak = Math.max(peak, gap);
    fastest = Math.max(fastest, Math.abs(gap - prev));
    prev = gap;
  }
  assert.ok(fastest < 0.019 && peak > 0.034 && seals.length >= 2, take.name + ' ' + fastest + ' ' + peak);
  assert.ok(Math.max(...open) > 0.032);
  assert.ok(round.length && wide.length && Math.max(...round) < Math.min(...wide) - 0.033);
  contacts.add(JSON.stringify(seals));
  console.log(take.name, cues.length, 'marks', seals.length, 'closures', Math.round(peak * 1000), 'mm');
}
assert.equal(contacts.size, 6);
compare(neutral);
