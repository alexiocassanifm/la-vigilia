import assert from 'node:assert/strict';
import { encounters, hearNeighbors } from './greetings.js';
import lines from './Voci/Piazza/lines.json';
import data from './world.json';
import { Walk } from './trails.js';
import { community } from './neighbors.js';
import { Group, Scene } from './vendor/three/three.module.js';

const resident = (name) => ({ r: { name, eye: 1.28 }, x: 0, y: 2, z: 0, greet: 0 });
const nora = resident('Nora'),
  timo = resident('Timo');
const calm = { snow: 0, cloud: 0.51 },
  flurry = { snow: 0.89, cloud: 0.79 };
const s = { x: 0, y: 0, z: 1.62, yaw: 0, pitch: 0, t: 0 };
const m = encounters();
assert.equal(m.approach(nora, s, 0.14), false);
s.yaw = Math.PI;
assert.equal(m.approach(nora, s, 0.66), false);
s.yaw = 0;
assert.equal(m.approach(nora, s, 0.44), false);
assert.equal(m.approach(nora, s, 0.06), true);
assert.equal(m.select(nora, s, false, flurry), 'first');
assert.equal(m.approach(timo, s, 1), false);
assert.equal(m.select(nora, s, true, flurry), 'reply');
s.t = 54;
assert.equal(m.approach(nora, s, 0.63), false);
s.y = -4;
assert.equal(m.approach(nora, s, 0.7), false);
s.y = 0;
assert.equal(m.approach(nora, s, 0.55), true);
assert.equal(m.select(nora, s, false, flurry), 'snow');
assert.equal(m.select(nora, s, false, flurry), 'back');
assert.equal(m.select(nora, s, false, calm), 'wish');
for (const [event, key] of [
  ['posted', 'onway'],
  ['collected', 'got'],
  ['delivered', 'sent'],
]) {
  m.notify(event);
  assert.equal(m.select(nora, s, true, calm), key);
  assert.notEqual(m.select(nora, s, true, calm), key);
}
assert.equal(m.select(timo, s, false, calm), 'first');
assert.equal(m.select(timo, s, false, flurry), 'snow');
assert.equal(m.select(timo, s, false, { ...calm, cloud: 0 }), 'moon');
Object.assign(timo, { x: 1.771, y: 2.885 });
assert.equal(m.select(timo, s, false, calm), 'tree');
Object.assign(timo, { x: -6.57, y: 0 });
assert.equal(m.select(timo, s, false, calm), 'oven');
let records = {},
  n = 0;
for (const [name, dict] of Object.entries(lines)) {
  records[name] = {};
  for (const [key, text] of Object.entries(dict)) {
    assert.ok(text.length > 3);
    assert.ok((await Bun.file('Voci/Piazza/' + name + '-' + key + '.mp3').arrayBuffer()).byteLength > 5400);
    records[name][key] = { text, seconds: 0.49, motion: Array(31).fill(192) };
    n++;
  }
}
assert.equal(n, 21);
const card = () => ({
  dataset: {},
  hidden: true,
  querySelector() {
    return { textContent: '' };
  },
});
function fixture() {
  const p = resident('Nora'),
    box = card();
  const world = { s: { ...s, t: 0 }, resolve: (x, y) => [x, y] };
  const v = hearNeighbors(records, {}, box, [p], world);
  const run = (dt) => {
    world.s.t += dt;
    v.step(dt, calm, true);
  };
  return { p, box, world, v, run };
}
{
  const { p, box, v, run, world } = fixture();
  assert.equal(v.prompt(p), 'Saluta Nora');
  run(0.49);
  assert.equal(box.dataset.take, 'first');
  assert.equal(v.prompt(p), 'Ricambia il saluto');
  assert.ok(v.greet(p));
  assert.ok(!v.greet(p));
  run(0.04);
  assert.ok(p.jaw > 0.71);
  v.pause(true);
  run(1.7);
  assert.equal(v.speaking.play, 0.04);
  v.pause(false);
  run(0.66);
  assert.equal(v.speaking, null);
  run(0.05);
  assert.equal(v.speaking, null);
  run(0.13);
  assert.equal(v.speaking.key, 'reply');
  assert.ok(!v.queued);
  v.voices(false);
  assert.equal(world.s.conversation, false);
  assert.equal(box.hidden, false);
  run(0.25);
  assert.ok(p.jaw > 0.71);
  world.s.y = -7;
  run(0.02);
  assert.ok(box.hidden);
  assert.equal(p.jaw, 0);
}
{
  const { p, v, run, world } = fixture();
  assert.ok(v.greet(p));
  run(0.17);
  assert.equal(v.speaking.key, 'reply');
  world.s.room = true;
  run(0.06);
  assert.equal(v.speaking, null);
}
{
  const { p, v, run, world } = fixture();
  world.resolve = (x, y) => [x + 0.19, y];
  run(0.94);
  assert.ok(!v.inReach(p));
  assert.ok(!v.speaking);
}
const heights = new Float32Array(await Bun.file('world.raw').arrayBuffer());
const names = Object.fromEntries(data.assets.map(([n]) => [n, new Group()]));
const w = new Walk(data, heights);
const team = community(w, { scene: new Scene(), names, neighbors() {} });
const v = hearNeighbors(records, {}, card(), team.actors, w);
let checked = 0;
for (let i = 0; i < 24 * 90; i++) {
  w.s.t += 1 / 24;
  team.step(1 / 24);
  if (i % 12 === 0) {
    for (const p of team.actors) {
      assert.ok(team.meet(p.r.name));
      assert.ok(v.inReach(p), p.r.name + ' blocked at ' + i / 24);
      assert.equal(team.close()?.person, p);
      checked++;
      p.greet = 0;
      p.peer = 0;
      w.jump('start');
    }
  }
}
console.log('Performances:', n, 'meeting positions:', checked);

// A new visitor can meet the lamplighter by walking straight from the bridge.
// Vary refresh rate, pace and time spent looking at the title screen.
let crossings = 0;
for (const hz of [15, 30, 60, 120])
  for (const speed of [2.76, 4.7])
    for (const delay of [0, 1.35, 6.45]) {
      const walk = new Walk(data, heights),
        state = walk.s;
      const residents = community(walk, { scene: new Scene(), names, neighbors() {} });
      residents.atBridge();
      const dialog = hearNeighbors(records, {}, card(), residents.actors, walk);
      let heard = false,
        returned = false,
        step = 1 / hz;
      for (let f = 0; f < (delay + 8) * hz; f++) {
        state.t = f * step;
        state.welcome = state.t < delay;
        if (!state.welcome) walk.tick(step, heard ? 0 : 1, 0, speed, false, () => {});
        residents.step(step);
        dialog.step(step, flurry, !state.welcome);
        residents.space();
        if (!heard && dialog.speaking) {
          assert.equal(dialog.speaking.key, 'first');
          assert.equal(dialog.speaking.p.r.name, 'Timo');
          assert.ok(residents.close()?.person === dialog.speaking.p);
          assert.ok(dialog.greet(dialog.speaking.p));
          heard = true;
        }
        if (dialog.speaking?.answer) {
          assert.equal(dialog.speaking.key, 'reply');
          returned = true;
          break;
        }
      }
      assert.ok(heard && returned, 'Bridge meeting at ' + [hz, speed, delay].join('/'));
      crossings++;
    }
console.log('Bridge greetings:', crossings);
