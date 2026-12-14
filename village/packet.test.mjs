import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { geometryReader } from './packet.js';

const raw = readFileSync('world.raw');
const data = JSON.parse(readFileSync('world.json', 'utf-8'));
const run = spawnSync(
  'python3',
  [
    '-c',
    "import json,packet;print(json.dumps(packet.package(json.load(open('world.json')),open('world.raw','rb').read())))",
  ],
  { maxBuffer: 60 * 1024 * 1024 },
);
assert.equal(run.status, 0, run.stderr.toString());
const rows = JSON.parse(run.stdout.toString('utf-8'));
const decode = (base64) => new Uint8Array(Buffer.from(base64, 'base64'));
const { heights, next } = geometryReader(data.meta, rows, decode);
let at = 0,
  paintBytes = 0,
  uvBytes = 0;
function check(array) {
  const n = array.byteLength;
  const bytes = Buffer.from(array.buffer, array.byteOffset, n);
  assert.ok(raw.subarray(at, at + n).equals(bytes), 'mesh mismatch at ' + at);
  at = (at + n + 3) & ~3;
}
check(heights);
for (const [key, n, idx, , , , , , start] of data.assets) {
  assert.equal(at, start, key);
  const { pos, normal, ink, uv, tri } = next(n, idx, at);
  check(pos);
  check(normal);
  check(ink);
  check(uv);
  check(tri);
  paintBytes += ink.byteLength;
  if (key !== 'Footpaths') uvBytes += uv.byteLength;
}
assert.equal(at, raw.byteLength);
assert.throws(() => geometryReader(data.meta, rows.slice(1), decode), /Mesh boundary/);
assert.throws(() => geometryReader(data.meta, rows, decode).next(2, 3, 7), /Mesh sequence/);
console.log({
  blocks: rows.length,
  groups: data.assets.length,
  raw: at,
  encoded: rows.reduce((b, r) => b + r[2].length, 0),
  paintBytes,
  uvBytes,
});
