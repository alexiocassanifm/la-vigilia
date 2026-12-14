import { kitten } from './ginger.js';
import { keyTravel, rollTime, perforate } from './repertoire.js';
import { Vector4 } from './vendor/three/three.module.js';

const { max, min, sin, cos, abs, atan2, hypot, floor, PI } = Math;
const clip = (x) => max(0, min(1, x));
const ease = (t) => clip(t) ** 2 * (3 - 2 * clip(t));
const spans = { planetarium: 23.1, weave: 6.42, glazePot: 5.86 };
export const duration = (id) => spans[id] || 0;

export function station(s, rec) {
  if (!rec?.use) return null;
  const [id, u, v, z, reach] = rec.use;
  const c = cos(rec.theta),
    sn = sin(rec.theta);
  const x = rec.center[0] + u * c - v * sn,
    y = rec.center[1] + u * sn + v * c;
  const dx = x - s.x,
    dy = y - s.y,
    d = hypot(dx, dy);
  const facing = cos(atan2(dx, dy) - s.yaw),
    altitude = atan2(z - s.z, d) - s.pitch;
  if (d > reach || facing < 0.823 || abs(altitude) > 0.709) return null;
  return { a: { id, p: [x, y, z] }, d, active: true };
}
export function engage(s, id) {
  if (!spans[id]) return;
  s.devices ??= {};
  s.devices[id] = { at: s.t, n: (s.devices[id]?.n || 0) + 1 };
}
// Integrating the smooth speed ramp preserves the angular phase when a cycle ends.
function drive(s, id, ramp) {
  const cue = s.devices?.[id];
  const length = spans[id];
  if (!cue) return [0, 0, 0, length + 1];
  const dt = max(0, s.t - cue.at);
  const t = min(dt, length);
  const primitive = (v) => (v ** 3 / ramp ** 2) * (1 - (0.5 * v) / ramp);
  const a =
    t < ramp ? primitive(t) : t > length - ramp ? length - ramp - primitive(length - t) : t - ramp * 0.5;
  return [a + (length - ramp) * (cue.n - 1), ease(t / ramp) * ease((length - t) / ramp), cue.n, dt];
}
export function mechanical(world, names, shaders, articulated) {
  const ginger = (shaders.ginger = { value: new Vector4() }).value;
  const paw = (shaders.fingers = { value: new Vector4() }).value;
  const purr = kitten(world.rooms.Inn, names, ginger, paw);
  const travel = new Float32Array(109);
  const records = [];
  const controls = (shaders.exhibit = { value: new Vector4() }).value;
  for (const rec of Object.values(world.rooms)) {
    for (const [key, mode, [x, y, z], rate, phase] of rec.devices || []) {
      const model = names[key];
      articulated.add(key);
      if (mode === 'cat') continue;
      const c = cos(rec.theta),
        sn = sin(rec.theta);
      const u = rec.center[0] + x * c - y * sn,
        v = rec.center[1] + x * sn + y * c;
      records.push({ model, mode, x: u, y: v, z, rate, phase, angle: rec.theta, c, sn });
    }
  }
  return function move(s) {
    const t = s.t;
    purr(s);
    keyTravel(travel, s);
    const song = Math.max(0, rollTime(s));
    const [orbit, sky] = drive(s, 'planetarium', 1.389);
    const [work, loom] = drive(s, 'weave', 0.498);
    const [rotate, clay, n, elapsed] = drive(s, 'glazePot', 0.717);
    const step = t * 1.73 + work * 6.28;
    controls.set(sky, work, n % 5, elapsed);
    for (const { model, mode, x, y, z, rate, phase, angle, c, sn } of records) {
      const o = model;
      o.position.set(x, y, z);
      o.rotation.set(0, 0, angle, 'ZYX');
      if (mode === 'piano') {
        o.rotateX(0.068 * travel[rate]);
      } else if (mode === 'roller') o.rotateX(song * rate);
      else if (mode === 'paper' && o.geometry) {
        const paper = o.geometry.attributes.position;
        const id = s.piano?.score || 0;
        if (song !== o.userData.time || id !== o.userData.score) {
          o.userData.time = song;
          o.userData.score = id;
          perforate(paper.array, id, song);
          paper.needsUpdate = true;
        }
      } else if (mode === 'orbit') {
        o.rotateZ(phase + rate * (0.177 * t + 0.934 * orbit));
      } else if (mode === 'spinner') o.rotateY(-0.639 * t - 6.351 * work);
      else if (mode === 'reed') o.rotateX(-0.048 - (0.059 + 0.126 * loom) * (0.5 + 0.5 * cos(step * 2.0)));
      else if (mode === 'heddle') o.position.z += (0.034 + 0.079 * loom) * cos(step) * rate;
      else if (mode === 'shuttle') {
        const f = sin(step);
        const q = (0.928 * f + 0.072 * f ** 3) * 0.712;
        o.position.x += q * c;
        o.position.y += q * sn;
        o.position.z += 0.021 * abs(cos(step));
        o.rotateY(-0.04 * cos(step));
      } else if (mode === 'pot') o.rotateZ(0.427 * t + 4.58 * rotate + 0.018 * clay * sin(7.46 * t));
    }
  };
}
