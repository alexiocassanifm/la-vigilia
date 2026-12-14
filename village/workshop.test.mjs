import { Workshop, framing } from './workshop.js';
import { actor } from './puppet.mjs';
import { perform, speechAt, subtitles } from './santa.js';
import takes from './Voci/takes.json';
import assert from 'node:assert/strict';
globalThis.innerWidth = 1280;
globalThis.innerHeight = 800;
const s = { t: 0 };
const room = new Workshop(s);
room.enter();
const tick = (f = 0, r = 0, n = 1) => {
  for (let j = 0; j < n; j++) {
    const dt = 1 / 60;
    s.t += dt;
    room.tick(dt, f, r, 1.98, false, () => {});
    assert.ok(
      Number.isFinite(s.z) && Math.abs(s.x) < 3.913 && s.y > -4.327 && s.y < 1.53,
      'The visitor stays in the room',
    );
  }
};
const check = (id) => {
  let a = room.area();
  assert.equal(a?.a.id, id);
  assert.ok(a.active, 'The action is within reach');
};
check('listen');
tick(1, 0, 240);
assert.ok(s.y <= -0.8479 && s.y >= -0.851, 'Visitor must stop at the edge');
check('listen');
room.enter();
s.yaw = Math.PI;
check('door');
tick(1, 0, 150);
check('door');
room.enter();
s.yaw = 0.612;
tick(1, 0, 70);
check('mirror');
const old = { x: s.x, y: s.y, yaw: s.yaw, pitch: s.pitch };
for (const [width, height] of [
  [1600, 900],
  [947, 630],
  [375, 807],
  [320, 719],
  [2560, 1080],
]) {
  Object.assign(globalThis, { innerWidth: width, innerHeight: height });
  room.approach(false);
  for (let i = 0; i < 45; i++) room.follow(1 / 60);
  const frame = framing(width / height);
  for (const k in frame) assert.ok(Math.abs(frame[k] - s[k]) < 0.0001);
  room.portraitView(true, false);
  for (let i = 0; i < 34; i++) room.follow(1 / 60);
  const detail = framing(width / height, 1);
  assert.ok(detail.fov < frame.fov);
  for (const key in detail) assert.ok(Math.abs(detail[key] - s[key]) < 0.0001, key);
  room.portraitView(false, true);
  room.follow(0);
  assert.equal(s.fov, frame.fov);
  room.close();
  for (const k in old) assert.equal(s[k], old[k]);
}
let rnd = 4517;
for (let i = 0; i < 260; i++) {
  rnd = (1664525 * rnd + 1013904223) >>> 0;
  s.yaw = (rnd / 2 ** 32) * Math.PI * 2;
  tick(1, 0, 65);
}
const parts = actor();
for (const take of takes) {
  const characters = new Set();
  const poses = [];
  const keyframes = [];
  assert.equal(take.cues.length, subtitles.length + 1);
  for (let i = 0; i <= Math.floor(take.seconds * 60); i++) {
    const t = i / 60;
    const speech = speechAt(take, t);
    assert.ok(speech && speech.part >= 0 && speech.part < 6);
    characters.add(speech.part);
    const pose = perform(parts, { x: 0, y: -1.693, z: 1.56, t, speech });
    parts.Coat.updateMatrixWorld(true);
    for (const key in parts) assert.ok(parts[key].matrixWorld.elements.every(Number.isFinite));
    const card = parts.Drawing.matrixWorld.elements[14];
    assert.ok(card > 0.995, 'The drawing must stay on or above the desk');
    poses.push(card);
    keyframes.push(pose.Smile.voice);
  }
  assert.equal(characters.size, 6);
  assert.ok(Math.max(...poses) > 1.463);
  assert.ok(Math.max(...keyframes) - Math.min(...keyframes) > 0.643);
  assert.equal(speechAt(take, -1), null);
  assert.equal(speechAt(take, take.seconds + 0.004), null);
  console.log(take.name, poses.length, characters.size);
}
console.log('Workshop controls and animation');
