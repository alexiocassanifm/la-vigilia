import assert from 'node:assert/strict';
import { series, jubilee, printByName } from './postage.js';
import { collection, design } from './correspondence.js';
import { printSize } from './stationery.js';

assert.equal(series.length, 12);
assert.equal(Object.keys(printByName).length, 13);
const names = series.map((x) => x[0]);
assert.equal(new Set(names).size, 12);
for (const [id, dest, it, en, clue, tip, ink] of series) {
  assert.ok(dest && it && en && clue && tip && it !== en && clue !== tip);
  assert.match(ink, /^#[0-9a-f]{6}$/i);
  assert.equal(printByName[id][1], dest);
}
let value = '["nonexistent","seeds","seeds","constructor","__proto__",1337,null]';
const saved = () => value;
const write = (k, encoded) => (value = encoded);
const register = collection(saved, write);
assert.deepEqual([...register.acquired], ['seeds']);
assert.equal(register.keep('seeds'), false);
for (const key of [jubilee[0], undefined, 'other', '__proto__']) assert.equal(register.keep(key), false);
const other = collection(saved, write);
assert.equal(other.keep('station'), true);
assert.equal(register.keep('station'), false);
for (const key of names) assert.equal(register.keep(key), !['seeds', 'station'].includes(key));
assert.equal(register.acquired.size, 12);
assert.deepEqual(new Set(JSON.parse(value)), new Set(names));
assert.deepEqual(other.recover(), new Set(names));
const bad = () => {
  throw Error('Storage disabled');
};
const transient = collection(bad, bad);
assert.equal(transient.keep('ginger'), true);
assert.equal(transient.keep('ginger'), false);
assert.equal(transient.acquired.size, 1);
for (const raw of ['<', '{}', '100', 'null', '[false]'])
  assert.equal(collection(() => raw, bad).acquired.size, 0);

for (const [state, picture] of [
  [{ ride: { line: true } }, 'station'],
  [{ ride: {} }, 'sleigh'],
  [{ midnight: {} }, 'bell'],
  [{ room: true }, 'sleigh'],
  [{ hall: 'Inn' }, 'ginger'],
  [{ hall: 'Inn', tending: 'Inn', stoke: 0.317 }, 'stoke'],
  [{ hall: 'Harbour' }, 'planetarium'],
  [{ hall: 'Potters' }, 'glazePot'],
  [{ hall: 'Weavers' }, 'weave'],
  [{ hall: 'Tavern' }, 'piano'],
  [{ hall: 'Post' }, 'mail'],
  [{ t: 4.71, treat: { at: 3 } }, 'carrot'],
  [{ offering: {} }, 'seeds'],
  [{}, 'seeds'],
])
  assert.equal(design(state), picture);
for (const aspect of [3840 / 2160, 1.34, 2, 1.3, 1, 0.46, 0.397, 3.664])
  for (const cap of [1080, 2250, 3840]) {
    const {
      w,
      h,
      photoH,
      pixels: [x, y],
    } = printSize(aspect, 1, cap);
    assert.ok(Math.max(x, y) <= cap);
    assert.ok(Math.abs(x / y / (w / h) - 1) < 0.0025);
    assert.ok(x * y <= 14004300);
    assert.ok(Math.abs(1142 / photoH - aspect) < 1e-8);
  }
console.log('Postal album', names.length, 'plates', printSize(3840, 2160).pixels);
