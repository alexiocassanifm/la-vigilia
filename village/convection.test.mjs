import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { candlepower } from './convection.js';
const manifest = JSON.parse(readFileSync(new URL('./maps/hearth.json', import.meta.url)));
const packed = readFileSync(new URL('./maps/hearth.deflate', import.meta.url));
const raw = inflateSync(packed);
assert.equal(raw.byteLength, manifest.length);
const {
  size: [w, h, d],
  frames,
  rate,
} = manifest;
const player = candlepower(manifest, () => packed);
const textureIDs = new Set();
let last,
  peakDelta = 0,
  meanMass = 0;
for (let f = 0; f <= frames.length; f++) {
  const j = f % frames.length;
  const beat = player.track((f + 0.43) / rate);
  assert.equal(beat.i, j);
  assert.equal(beat.j, (j + 1) % frames.length);
  const [a, b, t] = player.at(beat);
  assert.ok(Math.abs(t - 0.43) < 1e-7);
  assert.ok(beat.lamp.heat > 0.36 && beat.lamp.heat < 2.12);
  assert.ok(Math.abs(beat.lamp.dx) < 0.28 && Math.abs(beat.lamp.dz) < 0.21);
  for (const tex of [a, b]) {
    textureIDs.add(tex.uuid);
    assert.equal(tex.image.data.length, w * h * d);
  }
  if (last) assert.equal(last.uuid, a.uuid);
  last = b;
  let pos = frames[j][0],
    mass = 0,
    prev = -1;
  while (pos < (frames[j + 1]?.[0] ?? manifest.length)) {
    const row = raw.readUInt16LE(pos),
      start = raw[pos + 2],
      run = raw[pos + 3];
    assert.ok(row > prev && start + run <= w && row < h * d && run > 0);
    prev = row;
    pos += 4;
    for (let k = 0; k < run; k++) {
      const value = raw[pos + k];
      const offset = row * w + start + k;
      if (a.image.data[offset] !== value) throw new Error('Voxel addressing');
      mass += value;
    }
    pos += run;
  }
  assert.equal(pos, frames[j + 1]?.[0] ?? manifest.length);
  assert.ok(mass > 900000 && mass < 19000000);
  if (meanMass) peakDelta = Math.max(peakDelta, Math.abs(mass - meanMass) / meanMass);
  meanMass = mass;
}
assert.ok(peakDelta < 0.378);
assert.equal(textureIDs.size, 2);
assert.equal(player.track(-0.1).i, frames.length - 3);
console.log(frames.length, 'frames, peak relative radiant mass change', peakDelta);
