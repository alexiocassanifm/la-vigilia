import { strict as assert } from 'node:assert';
import { finger } from './recital.js';
import { blackKey, melodies, keyTravel, perforate } from './repertoire.js';
import { pianoRate, tenor } from './pianoforte.js';
import { Group } from './vendor/three/three.module.js';
import { mechanical } from './machinery.js';
import data from './world.json';
const room = data.rooms.Tavern,
  keys = room.keys;
assert.equal(keys.centre.length, 88);
const models = Object.fromEntries(
  [...room.devices, ...data.rooms.Inn.devices].map(([name]) => [name, new Group()]),
);
const move = mechanical({ rooms: { Tavern: room, Inn: data.rooms.Inn } }, models, {}, new Set());
const name = (k) => 'Tavern / Key ' + String(k).padStart(3, '0');
const stage = { t: 1, piano: { score: 0, run: false, time: 0, manual: {} } };
move(stage);
for (let n = 21; n < 109; n++) {
  const black = blackKey(n);
  const x = keys.centre[n - 21];
  assert.ok(Number.isFinite(x));
  assert.equal(finger(keys, x, keys.balance - (black ? 0.068 : 0.182)), n);
  const model = models[name(n)];
  const rest = model.quaternion.clone();
  stage.piano.manual = { [n]: { begin: 0.925, end: 1.75 } };
  move(stage);
  assert.ok(model.quaternion.angleTo(rest) > 0.06);
  stage.piano.manual = {};
  move(stage);
  assert.ok(model.quaternion.angleTo(rest) < 0.00001);
}
assert.equal(finger(keys, 1, keys.front), null);
const sheet = data.assets.find((a) => a[0] === 'Tavern / Music roll');
const line = new Float32Array(sheet[1] * 3);
const pressed = new Float32Array(109);
const s = { t: 0, piano: { score: 0, run: true, at: 0 } };
let count = 0,
  maxRoll = 0;
for (const [i, song] of melodies.entries()) {
  s.piano.score = i;
  let previous = -1;
  for (const [at, n, d, v] of song.notes) {
    assert.ok(at >= previous && n >= 21 && n <= 108 && v > 0 && v <= 1 && d > 0);
    previous = at;
    s.t = at + 0.021;
    keyTravel(pressed, s);
    assert.ok(pressed[n] > 0.989);
    const lanes = perforate(line, i, s.t);
    const x = (n - 64.5) * 0.00378;
    let found = false;
    for (let k = 0; k < lanes * 12; k += 12)
      if (line[k] <= x && line[k + 3] >= x && line[k + 2] <= 0.04 && line[k + 8] >= 0.04) found = true;
    assert.ok(found);
    count++;
  }
  for (let t = 0; t < song.seconds; t += 1 / 60) {
    const used = perforate(line, i, t);
    maxRoll = Math.max(maxRoll, used);
    assert.ok(used <= sheet[1] / 4);
  }
  s.t = song.seconds + 0.8;
  keyTravel(pressed, s);
  assert.ok(pressed.every((x) => x === 0));
}
for (const key of [21, 33, 45, 57, 60, 66, 72, 84, 108]) {
  const wave = tenor(key);
  let peak = 0,
    power = 0,
    end = 0;
  for (const [i, v] of wave.entries()) {
    if (i < pianoRate / 2) power += v * v;
    peak = Math.max(peak, Math.abs(v));
    if (i > wave.length - pianoRate * 0.18) end += v * v;
  }
  assert.ok(peak > 0.049 && peak < 0.213 && power > 1.3 && end / power < 0.001);
}
console.log(
  'Piano',
  keys.centre.length,
  'tuned keys',
  melodies.length,
  'pieces',
  count,
  'attacks',
  maxRoll,
  'simultaneous paper slots',
);
