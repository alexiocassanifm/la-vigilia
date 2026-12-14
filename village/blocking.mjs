import { lampPosition, sway } from './wayfarer.js';
import { conveyance, theatre, starlight, evening, moonSeat } from './moonpath.js';
import { wake } from './midnight.js';
import { melodies } from './repertoire.js';
import { procession } from './procession.js';
import { conditions, polarSky } from './squalls.js';
import { community } from './neighbors.js';
import { Walk } from './trails.js';
import { Group, Scene } from './vendor/three/three.module.js';
import data from './world.json';
const w = new Walk(data, new Float32Array(await Bun.file('world.raw').arrayBuffer()));
const names = Object.fromEntries(data.assets.map(([n]) => [n, Object.assign(new Group(), { name: n })]));
const team = community(w, { scene: new Scene(), names, neighbors: () => {} });
for (const [prefix] of data.herd.slice(1))
  for (const word of ['nose', 'chest', 'eyes', 'earA', 'earB']) {
    const name = prefix + word;
    names[name] = Object.assign(new Group(), { name });
  }
const sequence = procession(data, names, {}, w.ground.bind(w));
const s = w.s;
s.welcome = true;
s.piano = { at: 1.101, time: 0, run: true, score: 0 };
const action = {};
function key(name, obj) {
  const id = (action[name] ??= []);
  id.push(
    [
      ...obj.position.toArray(),
      ...obj.quaternion.toArray(),
      ...obj.scale.toArray(),
      Number(obj.visible),
    ].map((v) => Math.round(v * 1e5) * 1e-5),
  );
}
for (let frame = 0; frame <= 24 * 62; frame++) {
  const dt = 1 / 48;
  if (frame > 0)
    for (let k = 0; k < 2; k++) {
      s.t += dt;
      team.step(dt);
    }
  else team.step(0);
  if (frame === 667) s.petting = { at: 666 / 24 };
  if (frame === 869) delete s.petting;
  if (frame === 984) s.piano = { at: s.t, time: 0, run: true, score: 1 };
  // Keep the wings and the piano action at the full native frame rate.
  sequence.step(s);
  for (const name of sequence.articulated)
    if (
      name.startsWith('Ginger / ') ||
      name.startsWith('Robin / ') ||
      name.startsWith('Tit / ') ||
      name.startsWith('Tavern / Key ')
    )
      key(name, names[name]);
  if (frame % 2 === 0) {
    for (const name of sequence.articulated)
      if (
        !name.startsWith('Ginger / ') &&
        !name.startsWith('Robin / ') &&
        !name.startsWith('Tit / ') &&
        !name.startsWith('Tavern / Key ')
      )
        key(name, names[name]);
    for (const p of team.actors) {
      key(p.r.name, p.g);
      for (const obj of Object.values(p.o)) key(obj.name, obj);
    }
  }
}
action.sheet = melodies
  .slice(0, 2)
  .flatMap(({ notes }, i) =>
    notes.map(([time, key, duration]) => [(i ? 41 : 1.101) + time, key, duration]),
  );
await Bun.write('cycles.json', JSON.stringify(action));
const weather = Array.from({ length: 62 * 8 + 1 }, (_, i) => {
  const time = i / 8;
  const { snow, cloud, x, y, gust } = conditions(time);
  const { arc, moon } = polarSky(time, { snow, cloud }, 'auto');
  return [time, snow, cloud, x, y, gust, arc, moon].map((a) => Math.round(a * 1e7) / 1e7);
});
await Bun.write('flurries.json', JSON.stringify(weather));
console.log('Pose channels', Object.keys(action).length);

// Keep the path in world coordinates so every linked reindeer can be posed
// independently without baking its mesh on every frame.
const troupe = conveyance();
const tags = Object.keys(troupe.team[0].parts);
const travellers = [troupe.car, troupe.arm, ...troupe.team.flatMap((u) => tags.map((k) => u.parts[k]))];
const rows = 397;
const stride = travellers.length * 8 + 9 * 2 * 3 + 5;
const track = new Float32Array(stride * rows);
const beads = 152;
const trail = new Float32Array(rows * beads * 4);
for (let f = 0; f < rows; f++) {
  const t = f / 24;
  troupe.position(t);
  let i = f * stride;
  for (const a of travellers) {
    a.position.toArray(track, i);
    a.quaternion.toArray(track, i + 3);
    track[i + 7] = a.scale.x;
    i += 8;
  }
  for (const row of troupe.knots)
    for (const p of row) {
      p.toArray(track, i);
      i += 3;
    }
  const { yaw, pitch, fov } = theatre(t, -0.03168, 0.045, 16 / 9);
  track.set([yaw, pitch, fov, starlight(t), evening(t)], i);
  wake({ t, midnight: { at: 0, home: moonSeat } }, (x, y, z, sz, power, j) => {
    if (j == null || j >= beads) return;
    const r = sz * 0.628 * Math.min(1.17, Math.sqrt(Math.max(0, power)));
    trail.set([x, y, z, r], (f * beads + j) * 4);
  });
}
await Bun.write('solstice.bin', new Blob([track, trail]));
await Bun.write(
  'solstice.json',
  JSON.stringify({ tags, beads, rows, stride, home: moonSeat, fps: 24, first: 397 }),
);

// A continuous bridge crossing in the quiet interval between squalls.
const passage = [];
let previous = 0;
const bearer = {
  t: 17,
  x: 0,
  y: -16.61,
  z: 1.64,
  yaw: 0,
  carry: { at: 0, from: 0, on: true, turn: 0, velocity: 0, last: 0 },
};
const ease = (n) => {
  const a = Math.max(0, Math.min(1, n));
  return a * a * (3 - 2 * a);
};
for (let i = 0; i < 312; i++) {
  const t = i / 24,
    at = 17 + t;
  const a = ease((t - 0.63) / 11.59),
    pitch = 0.037 - 0.308 * ease((t - 1.11) / 3.76) + 0.348 * ease((t - 6.15) / 5.61);
  const yaw = 0.033 - 0.45 * ease((t - 1.94) / 3.58) + 0.461 * ease((t - 5.743) / 4.59);
  let y = -16.61 + 10.98 * a;
  const x = -0.094 - 0.51 * Math.sin(a * Math.PI) ** 2;
  const stride = ((y + 16.61) * Math.PI * 2) / 0.819;
  const speed = i ? Math.min(1, (y - previous) * 21.621) : 0;
  let height = 0;
  for (let n = -8; n <= 8; n++) height += w.ground(x, y + n * 0.044) / 17;
  const z = height + 1.642 + 0.0126 * speed * Math.sin(stride) + 0.00225 * Math.sin(t * 1.6);
  Object.assign(bearer, { x, y, z, t: at, yaw });
  sway(bearer, stride, speed, 1 / 24);
  const pose = lampPosition(bearer, yaw, pitch, 16 / 9, 58.4);
  passage.push(
    [
      409 + i,
      x,
      y,
      z,
      yaw,
      pitch,
      58.4,
      pose.x,
      pose.y,
      pose.z,
      pose.pitch,
      pose.tilt,
      pose.heading,
      pose.scale,
      pose.power,
    ].map((v) => Math.round(v * 1e7) * 1e-7),
  );
  previous = y;
}
await Bun.write('crossing.json', JSON.stringify(passage));
