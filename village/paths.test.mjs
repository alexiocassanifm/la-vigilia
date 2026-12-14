import { community } from './neighbors.js';
import { Walk } from './trails.js';
import { Group, Scene } from './vendor/three/three.module.js';
import data from './world.json';
const heights = new Float32Array(await Bun.file('world.raw').arrayBuffer());
const names = Object.fromEntries(data.assets.map(([n]) => [n, new Group()]));
function scene() {
  const w = new Walk(data, heights);
  const team = community(w, { scene: new Scene(), names, neighbors: () => {} });
  return { w, s: w.s, team };
}
let err = 0;
for (const id of ['start', 'mail', 'bakery', 'workshop', 'bell', 'deer', 'sleigh', 'Nora', 'Timo']) {
  let { w, s, team } = scene(),
    seen = [new Set(), new Set()],
    closest = 99;
  team.step(0);
  if (!team.meet(id)) w.jump(id);
  for (let i = 0; i < 24 * 112; i++) {
    const dt = 1 / 24;
    s.t += dt;
    team.step(dt);
    team.space();
    for (let k = 0; k < 2; k++) {
      let p = team.actors[k];
      seen[k].add(p.i);
      closest = Math.min(closest, Math.hypot(s.x - p.x, s.y - p.y));
    }
  }
  console.log(
    'Place',
    id,
    seen[0].size,
    seen[1].size,
    Math.round(100 * closest),
    team.actors
      .map((p) => [p.i, Math.round(p.x * 10), Math.round(10 * p.y)])
      .flat()
      .join(','),
  );
  if (seen[0].size < 18 || seen[1].size < 18 || closest < 0.686) err++;
}
let { w, s, team } = scene();
let misses = 0;
for (let i = 0; i < 24 * 70; i++) {
  s.t += 1 / 24;
  team.step(1 / 24);
  if (i % 12 === 0) {
    for (let person of team.actors) {
      if (!team.meet(person.r.name) || team.close()?.person !== person) misses++;
      person.greet = 0;
      person.peer = 0;
      w.jump('start');
    }
  }
}
console.log('Map misses', misses, 'Traffic errors', err);
if (misses || err) process.exitCode = 1;
for (let time of [0, 5, 14, 24, 36, 47, 55]) {
  const { w, s, team } = scene(),
    evt = [];
  w.jump('mail');
  for (let i = 0; i < 24 * (time + 104); i++) {
    if (i === 24 * time) team.posted();
    s.t += 1 / 24;
    let event = team.step(1 / 24);
    team.space();
    if (event) {
      evt.push([event, (s.t - time).toFixed(2)]);
      if (event === 'delivered') break;
    }
  }
  console.log('Letter', time, JSON.stringify(evt));
  if (evt.map((e) => e[0]).join(',') !== 'collected,delivered') process.exitCode = 1;
}

// The envelope must exit the postbox, stay in the mitten, then slide
// through the letter plate at the workshop. Check both ends of the route.
{
  const { s, team } = scene(),
    n = team.actors[0];
  s.welcome = true;
  let previous = null,
    changes = [],
    peak = 0,
    atHand = 0,
    travel = 0;
  for (let f = 0; f < 60 * 58; f++) {
    s.t = f / 60;
    team.step(1 / 60);
    const paper = n.o.Letter;
    if (paper.visible) {
      const center = paper.position.clone().set(-0.031, 0, 0.046).applyMatrix4(paper.matrixWorld);
      if (previous) peak = Math.max(peak, center.distanceTo(previous));
      else changes.push(['mail', center.clone()]);
      previous = center;
      if (s.paperFlight > 0.02) travel++;
      if (!n.action && n.carry) {
        atHand++;
        if (paper.position.distanceTo(paper.position.clone().fromArray(n.r.parts.Letter[1])) > 1e-4)
          throw Error('Grip drift');
      }
    } else if (previous) {
      changes.push(['workshop', previous]);
      previous = null;
    }
  }
  if (peak > 0.19 || changes.length !== 2 || atHand < 900 || travel < 31)
    throw Error('Interrupted letter path ' + [peak, changes.length, atHand, travel]);
  for (const [id, p] of changes) {
    let a = data.areas.find((a) => a.id === id);
    if (
      Math.hypot(p.x - a.p[0], p.y - a.p[1]) > 0.28 ||
      Math.abs(p.z - (id === 'mail' ? 1.172 : 1.016)) > 0.035
    )
      throw Error('Letter missed ' + id);
  }
  console.log(
    'Letter path',
    changes.map(([id]) => id),
    atHand,
    travel,
    peak.toFixed(3),
  );
}
