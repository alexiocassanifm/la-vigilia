import assert from 'node:assert/strict';
import { Group, Scene } from './vendor/three/three.module.js';
import world from './world.json';
import it from './Voci/takes.json';
import en from './Voci/en/takes.json';
import { Walk } from './trails.js';
import { community, postalRoute } from './neighbors.js';
import { postalShot, portrait, sleighPost, atTheDesk, pickup } from './postroad.js';
import { sketchbook } from './mailroom.js';
import { vignetteSet, subjects, signature, width, height, requests } from './letterpress.js';
import { keepsake } from './vellum.js';
import { speechAt } from './santa.js';

const w = new Walk(world, new Float32Array(await Bun.file('world.raw').arrayBuffer()));
const names = Object.fromEntries(world.assets.map(([n]) => [n, Object.assign(new Group(), { name: n })]));
const view = { scene: new Scene(), names, neighbors: () => {} };
const team = community(w, view);
team.step(0);
const before = team.actors.map((m) => [m.x, m.y, m.a, m.carry, m.requested, m.greet, m.look, m.cycle]);
const path = postalRoute(w, team.actors);
const { post, shop, collected, delivered } = path.stops;
assert.ok(post > 1 && post < 2.1);
assert.ok(collected > post && collected < post + 1.4);
assert.ok(shop > 30 && shop < 37);
assert.ok(delivered > shop && delivered < shop + 2.35);
const movie = sleighPost(w, team, view);
let last = null;
for (let n = 0; n < path.length * 60; n++) {
  const now = path.sample(n / 60);
  if (last) assert.ok(Math.hypot(last.x - now.x, last.y - now.y) < 0.022);
  last = now;
  const lane = n / 60;
  if (lane > collected + 0.04 && lane < delivered - 0.04) assert.ok(now.carry);
  if (lane < collected - 0.1 || lane > delivered + 0.1) assert.ok(!now.carry);
}
let shots = 0;
for (const [lang, takes] of [
  ['it', it],
  ['en', en],
]) {
  const voices = {
    takes,
    piazza: { Nora: { got: { text: lang, seconds: 2.72, motion: Array(164).fill(54) } } },
  };
  for (const [j, take] of takes.entries()) {
    const end = atTheDesk + take.seconds + 0.378;
    for (const ratio of [16 / 9, 2.52, 0.484]) {
      let cuts = new Set();
      for (let i = 0; i < end * 24; i++) {
        const t = i / 24;
        const f = postalShot(path, voices, lang, t, ratio, false, j);
        const { x, y, z, yaw, pitch, fov, room } = f.scene;
        assert.ok([x, y, z, yaw, pitch, fov].every(Number.isFinite));
        assert.ok(fov > 23 && fov <= 92);
        assert.equal(room, t >= atTheDesk);
        if (t >= pickup && t < pickup + 2.72) {
          assert.equal(f.message, lang);
          assert.equal(f.sound, 'nora');
        }
        if (room && t - atTheDesk < take.seconds) {
          assert.ok(f.message.length > 3);
          assert.equal(f.sound, 'santa');
          assert.deepEqual(f.scene.speech, speechAt(take, t - atTheDesk));
        }
        cuts.add(f.cut);
        shots++;
      }
      assert.deepEqual(
        [...cuts].sort((a, b) => a - b),
        [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
      );
    }
    for (let i = 0; i < atTheDesk * 24; i++) {
      const shot = movie.shoot(voices, lang, i / 24, 16 / 9, false, j);
      assert.equal(shot.scene.room, false);
      assert.ok(names['Nora Letter'].matrixWorld.elements.every(Number.isFinite));
    }
    const photo = portrait(movie.shoot(voices, lang, atTheDesk + take.cues[4], 16 / 9, false, j));
    assert.ok(photo.room && photo.speech.timing > 11.2 && photo.fov > 36);
  }
}
movie.finish();
assert.deepEqual(
  before,
  team.actors.map((m) => [m.x, m.y, m.a, m.carry, m.requested, m.greet, m.look, m.cycle]),
);
for (const [i, wish] of requests.entries()) {
  assert.ok(wish.note.every((s) => s.length > 95));
  assert.ok(wish.wish.every((s) => s.length > 12));
  for (const a of vignetteSet(i)) {
    assert.ok(subjects.includes(a.id));
    assert.ok(a.x > 42 && a.x < width - 42 && a.y > 175 && a.y < height - 88);
  }
}
assert.equal(signature('  Real\n words\t '), 'Real words');
assert.equal(signature('A\u202eB'), 'A B');
const stack = sketchbook();
stack.commit([1]);
stack.commit([1, 2]);
stack.undo();
assert.deepEqual(stack.marks, [1]);
stack.redo();
assert.deepEqual(stack.marks, [1, 2]);
stack.undo();
stack.commit([3]);
assert.equal(stack.after, false);
const piece = { geometry: 'plain', material: 'original' };
const display = keepsake(piece, {});
display({ width: 192, height: 121 });
assert.equal(piece.material.uniforms.ink.value.image.width, 192);
display(null);
assert.deepEqual(piece, { geometry: 'plain', material: 'original' });
console.log('Postal route', shots, 'camera samples', requests.length, 'wishes');
