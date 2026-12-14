import { Euler, Vector3 } from './vendor/three/three.module.js';
import { clamp } from './trails.js';
// Time, rail centre, heading, gaze relative to travel, elevation, bank, runner pitch.
const marks = [
  [0, 5.61, -19.41, 0.046, -1.429, 0.236, -0.038, 0, 0],
  [1.32, 5.09, -19.32, 1.67, -1.425, 0.335, 0.045, 0, 0.088],
  [2.83, 2.38, -18.8, 5.71, -1.343, 0.489, -0.111, 0.036, 0.101],
  [5.21, -6.14, -16.71, 10.17, -1.138, 0.803, -0.424, 0.093, 0.055],
  [8.44, -17.07, -8.92, 12.41, -0.575, 1.169, -0.464, 0.107, 0.008],
  [11.77, -20.47, 5.45, 14.61, 0.122, 1.31, -0.591, 0.107, 0.014],
  [15.32, -12.51, 18.86, 16.76, 0.849, 1.105, -0.682, 0.096, 0.03],
  [18.96, 2.43, 23.53, 17.74, 1.716, 1.391, -0.627, 0.131, -0.022],
  [22.75, 16.17, 15.77, 14.88, 2.431, 1.281, -0.607, 0.084, -0.064],
  [26.13, 20.84, 1.75, 12.03, 3.094, 1.196, -0.465, 0.143, -0.019],
  [29.81, 16.48, -12.62, 10.09, 3.85, 1.361, -0.345, 0.137, -0.012],
  [32.18, 10.64, -18.12, 8.52, 4.23, 1.554, -0.306, 0.092, -0.069],
  [34.14, 6.51, -19.4, 6.98, 4.802, 1.312, -0.327, 0.049, -0.059],
  [36.36, 5.674, -19.414, 2.474, 4.854, 0.775, -0.137, 0.005, -0.05],
  [38.24, 5.61, -19.41, 0.046, 4.854, 0.336, -0.05, 0, 0],
];
export const length = marks[marks.length - 1][0];
const seat = new Vector3(),
  rot = new Euler();
export function overflight(t, startYaw = 0, startPitch = 0, steady = false) {
  t = clamp(t, 0, length);
  let i = 1;
  while (marks[i][0] < t && i < marks.length - 1) i++;
  const a = marks[i - 2] || marks[0],
    b = marks[i - 1],
    c = marks[i],
    d = marks[i + 1] || marks[i];
  const dt = c[0] - b[0],
    q = (t - b[0]) / dt,
    u = q * q,
    v = q * u;
  let p = b.map((value, j) => {
    let m1 = !i || i === 1 ? 0 : ((c[j] - a[j]) * dt) / (c[0] - a[0]);
    let m2 = i === marks.length - 1 ? 0 : ((d[j] - value) * dt) / (d[0] - b[0]);
    return (2 * v - 3 * u + 1) * value + (v - 2 * u + q) * m1 + (-2 * v + 3 * u) * c[j] + (v - u) * m2;
  });
  const [, x, y, z, heading, angle, elev] = p;
  let bank = steady ? 0 : p[7],
    pitch = steady ? 0 : p[8];
  const azimuth = Math.PI * 0.5 - heading;
  rot.set(bank, -pitch, azimuth, 'ZYX');
  const shift = Math.min(1, t / 5, (length - t) / 5);
  seat.set(-0.069 + 0.096 * shift, -0.201 * shift, 1.632 + 0.177 * shift).applyEuler(rot);
  return {
    x: x + seat.x,
    y: y + seat.y,
    z: z + seat.z,
    yaw: heading + angle + startYaw,
    pitch: clamp(elev + startPitch, -1.09, 1.11),
    ride: { x, y, z, a: azimuth, bank, pitch, time: t },
  };
}
