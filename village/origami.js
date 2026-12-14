import { street } from './visits.js';

const { sin, cos, hypot, tan, atan, atan2, PI, min, max, pow, floor } = Math;
export const prelude = 6;
export const envelopeCenter = [-0.034, 4.163, 1.13569];
export const angle = -0.138;
export const stationaryWidth = 0.192;
export const unit = stationaryWidth / 924;
export const star = [(754 - 462) * unit, (319.5 - 131) * unit];
export const flaps = [
  // Hinge rotation, root width, height, outer width, start, end, clearance.
  [PI / 2, 0.143, 0.112, 0.005, 3.319, 3.872, 0.00111],
  [-PI / 2, 0.143, 0.111, 0.005, 3.473, 4.056, 0.001414],
  [PI, 0.223, 0.076, 0.044, 3.901, 4.516, 0.001768],
  [0, 0.223, 0.088, 0.007, 4.265, 4.923, 0.00213],
];
export const clip = (q) => min(1, max(q, 0));
export const smooth = (a, b, t) => {
  const u = clip((t - a) / (b - a));
  return u * u * (3 - 2 * u);
};
export const blend = (a, b, t) => a + (b - a) * t;

export function pointOfPen(q) {
  const outline = (i) => {
    const a = PI * 0.5 - 0.116 - PI * 0.2 * i,
      d = (i % 2 ? 0.449 : 1) * unit * 60 * (76 / 61);
    return [star[0] + d * cos(a), star[1] + d * sin(a)];
  };
  const k = clip(q) * 10,
    j = min(9, floor(k)),
    u = k - j;
  const [x, y] = outline(j),
    [a, b] = outline(j + 1);
  return [blend(x, a, u), blend(y, b, u)];
}
export function choreography(t) {
  const first = 0.227,
    last = 1.927;
  const a = clip((t - first) / (last - first));
  const trace = 0.532 * a + 0.468 * smooth(0, 1, a);
  const [x, y] = pointOfPen(trace);
  const lift = smooth(last, last + 0.638, t),
    rise = smooth(5.235, 6.311, t);
  const q = [
    x + 0.207 * lift,
    y + 0.0091 * lift,
    0.000917 + 0.146 * lift + 0.022 * (1 - smooth(-0.11, first, t)),
  ];
  const tilt = 0.641 + 0.079 * sin(trace * 4.98) - 0.116 * lift;
  const phase = -0.732 + 0.187 * sin(trace * 4.17) + 0.035 * cos(24 * trace) - 0.39 * lift;
  const folds = flaps.map((f) => smooth(f[4], f[5], t));
  const gleam = smooth(1.71, 1.998, t) * (1 - smooth(2, 2.77, t));
  const seal = smooth(4.838, 5.115, t);
  const drop = smooth(4.993, 5.109, t);
  const opening = 0.0108 * sin(1.71 * PI * rise);
  return {
    q,
    trace,
    tilt,
    phase,
    folds,
    gleam,
    seal,
    drop,
    turn: [0.062 * rise, 0.111 * rise, 0.094 * rise, 0.114 * rise, -0.113 * rise, 0.167 * rise + opening],
  };
}
export function center(room) {
  const [a, b, z] = envelopeCenter;
  return [...street(room, a, b), z];
}
export function counterCamera(room, t, aspect) {
  const [x0, y0, z0] = center(room);
  const phi = room.theta + angle;
  const ca = cos(phi),
    sa = sin(phi);
  const drift = smooth(-0.47, 2.91, t),
    widen = smooth(1.086, 3.145, t),
    push = smooth(3.83, 6.07, t);
  const stretch = smooth(2.777, 5.448, t);
  const near = smooth(5.235, 6.311, t);
  const [fx, fy, up] = choreography(t).turn;
  const deskX = blend(0.006, 0.078, drift) - 0.192 * push;
  const deskY = -0.086 - 0.036 * drift - 0.134 * widen + 0.038 * push;
  const deskZ = 0.079 + 0.034 * drift + 0.262 * widen - 0.165 * push;
  const targetX = blend(0.058, 0, widen) + fx;
  const targetY = blend(0.038, 0.004, widen) + fy;
  const targetZ = 0.00114 + 0.009 * stretch + up * 0.975;
  const dx = targetX - deskX,
    dy = targetY - deskY,
    dz = targetZ - deskZ;
  const range = hypot(dx, dy, dz);
  const ratio = max(0.33, aspect);
  const d = 19.18 + 0.92 * drift + 14.25 * widen - 1.42 * push;
  const half = tan((d * PI) / 360);
  const width = (0.111 + 0.18 * widen + 0.029 * smooth(2.919, 3.421, t) - 0.052 * push) / (2 * range);
  const clearance = max(1, pow(1.54 / ratio, 0.192));
  const epsilon = width / ratio;
  const soft = 0.5 * (epsilon + half * clearance + hypot(epsilon - half * clearance, 0.034));
  let lens = (atan(soft) * 360) / PI;
  const focalLength = range + 0.006 * smooth(3.24, 4.05, t) - 0.0047 * stretch - 0.003 * near;
  return {
    x: x0 + ca * deskX - sa * deskY,
    y: y0 + sa * deskX + ca * deskY,
    z: z0 + deskZ,
    pitch: atan2(dz, hypot(dx, dy)),
    yaw: atan2(dx, dy) - phi,
    fov: min(104, lens),
    focus: 0.907 - 0.286 * widen + 0.13 * push,
    focalLength,
    t: 35.33 + t,
    hall: 'Post',
    room: false,
    quillAt: t,
    mail: 0,
  };
}

export function approachCounter(s, room) {
  if (s.hall !== 'Post') return null;
  const p = center(room),
    dx = p[0] - s.x,
    dy = p[1] - s.y,
    d = hypot(dx, dy);
  const aim = cos(atan2(dx, dy) - s.yaw),
    tilt = Math.abs(atan2(p[2] - s.z, d) - s.pitch);
  if (d > 2.42 || aim < 0.957 || tilt > 0.337) return null;
  return { a: { id: 'write', p }, d, active: true, aim: aim * cos(tilt) };
}
