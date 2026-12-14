import { theatre, moonSeat } from './moonpath.js';
import { prelude } from './origami.js';
import { atTheDesk } from './postroad.js';

export const filmRate = 24;
export const filmTime = 45;
export const totalFrames = filmTime * filmRate;
const { floor, round, atan, tan, min, max, PI } = Math;
const clip = (n) => min(1, max(0, n));
const ease = (n) => clip(n) ** 2 * (3 - 2 * clip(n));
const join = (a, b, t) => a + (b - a) * t;
export const closingFrame = (take) => Math.round((prelude + atTheDesk + take.seconds + 0.378) * filmRate);
function mark(take, h) {
  const relative = [0, 1.98, 3.69, 6.78, 8.85, 11.5, 13.104];
  const i = relative.findLastIndex((t) => t < h);
  const elapsed = join(take.cues[i], take.cues[i + 1], (h - relative[i]) / (relative[i + 1] - relative[i]));
  return round((prelude + atTheDesk + elapsed) * filmRate);
}
export function cameraCuts(take) {
  return [
    0,
    144,
    198,
    246,
    329,
    402,
    466,
    534,
    612,
    mark(take, 5.132),
    mark(take, 6.365),
    mark(take, 10.23),
    mark(take, 12.194),
    closingFrame(take),
    totalFrames,
  ];
}
export function wishesOnTheBridge(frame, aspect, take, wish) {
  const start = closingFrame(take);
  const q = clip((frame - start) / (totalFrames - start));
  const u = 0.473 * q + 0.527 * ease(q);
  const a = (frame - 936) / filmRate;
  const t = 22.11 + a;
  const narrow = ease((1.22 - aspect) / 0.735);
  const s = {
    t,
    powder: 0.71,
    frost: true,
    glance: 0,
    tilt: 0,
    focus: 0,
    room: false,
    hall: null,
    ride: null,
    speech: null,
    audition: false,
    welcome: true,
    forecast: { mode: wish },
    offsets: {},
    sniff: 0,
    bake: 0,
    bell: 0,
    mail: 0,
    swing: 0,
    midnight: null,
    robinFocus: null,
    offering: null,
    petting: null,
    yielding: 0,
    treat: null,
    devices: {},
    piano: null,
    stoke: 0,
    tending: null,
    steady: false,
    correspondence: false,
    quillAt: null,
    carry: null,
    wishAt: null,
    focalLength: null,
  };
  if (wish === 'midnight') {
    const passage = 4.039 + 5.967 * q;
    const view = theatre(passage, -0.036, 0.045, aspect, false);
    const [x, y, z] = moonSeat;
    Object.assign(s, {
      x,
      y,
      z,
      yaw: view.yaw,
      pitch: view.pitch,
      fov: view.fov,
      focalLength: 74,
      focus: 0.197,
      midnight: { home: moonSeat, at: t - passage },
      bell: min(1, (14 - passage) * 0.13),
      forecast: { mode: 'clear' },
    });
    return s;
  }
  const tilt = wish === 'clear' ? 0.197 : wish === 'snow' ? 0.043 : 0.136;
  const fov = (atan(tan(((62.79 - 6.49 * u) * PI) / 360) * (1 + 0.394 * narrow)) * 360) / PI;
  Object.assign(s, {
    x: -0.424 + 0.47 * u,
    y: -18.281 + 4.267 * u,
    z: 1.52 + 0.518 * u,
    yaw: 0.043 - 0.032 * u,
    pitch: 0.108 + tilt * u + 0.028 * narrow,
    fov,
    focalLength: 19.2,
    focus: 0.192,
  });
  if (wish === 'clear') s.wishAt = 22.11;
  return s;
}

export function printFrame(f, aspect, voice, bank, postalCamera, wish = 'clear') {
  const take = bank.takes[voice];
  if (f >= closingFrame(take)) return wishesOnTheBridge(f, aspect, take, wish);
  // Keep an exposure on one side of the edit, including the speech-driven inserts.
  if (f > 611 && f % 1 !== 0.5) {
    const frame = floor(f);
    if (cameraCuts(take).some((at) => at === frame || at === frame + 1)) f = frame + 0.5;
  }
  return postalCamera(f / filmRate - prelude, aspect, false, voice).scene;
}

export function shutterFrame(f, sample, samples) {
  return f + 0.5 + ((sample + 0.5) / samples - 0.5) * 0.49;
}
export function vignette(f) {
  return 1 - ease((f + 5) / 17) * ease((totalFrames - 1 - f) / 26);
}
