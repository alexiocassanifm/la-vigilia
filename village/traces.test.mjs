import assert from 'node:assert/strict';
import { makeTracks } from './traces.js';
const tracks = makeTracks(),
  pixels = tracks.map.image.data;
function pressure() {
  let sum = 0;
  for (let i = 0; i < pixels.length; i += 2) {
    sum += pixels[i];
    assert.ok(pixels[i + 1] <= pixels[i]);
  }
  return sum;
}
const base = tracks.cover;
tracks.step({ velX: 0.1, velY: 0.05, s: { x: 1.2, y: -10 } });
assert.equal(tracks.count, 0);
tracks.step({ velX: 0, velY: 2, s: { x: 1.2, y: -10 } });
tracks.advance(0, 0);
assert.equal(tracks.count, 1);
const started = pressure();
assert.ok(started > 3000);
for (let i = 0; i < 600; i++) tracks.advance(0.1, 0);
assert.ok(tracks.cover < base);
assert.equal(pressure(), started);
for (let i = 0; i < 80; i++) tracks.advance(0.1, 1);
assert.ok(tracks.cover > base);
const part = pressure();
assert.ok(part > 0 && part < started);
for (let i = 0; i < 122; i++) tracks.advance(0.1, 1);
assert.equal(pressure(), 0);
assert.equal(tracks.count, 0);
const p = {
  move: 1,
  cycle: 1,
  elf: true,
  feet: [
    { x: 2, y: 2 },
    { x: 2.1, y: 2.5 },
  ],
  a: 0,
};
tracks.people([p]);
tracks.people([p]);
tracks.advance(0.01, 1);
assert.equal(tracks.count, 1);
p.cycle += 0.51;
tracks.people([p]);
tracks.advance(0.01, 1);
assert.equal(tracks.count, 2);
assert.ok(pressure() > started);
for (let i = 0; i < 461; i++)
  tracks.step({ velX: 1, velY: 2, s: { x: 2 * Math.cos(i), y: -9 + (i % 22) } });
tracks.advance(0.04, 1);
assert.equal(tracks.count, 384);
tracks.advance(21, 1);
assert.equal(pressure(), 0);
console.log('Track pressure:', started, part, pressure());
