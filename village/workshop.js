import { Walk, clamp } from './trails.js';
const { cos, sin, atan2, hypot, min, max, PI } = Math;
const targetId = 'listen';
const roomMap = {
  meta: { n: 2, extent: 9, river: -65, spans: [] },
  boxes: [
    [0, 2.77, 4.4, 0.15, 0],
    [0, -4.73, 4.4, 0.15, 0],
    [0, -4.393, 1.4, 0.258, 0],
    [-4.25, -1, 0.19, 4, 0],
    [4.25, -1, 0.19, 4, 0],
    [0, -0.099, 1.738, 0.459, 0],
    [0, 1.45, 1.735, 1.22, 0],
    [2.67, 1.978, 1.37, 0.765, 0],
    [-2.56, 2.01, 1.136, 0.776, 0],
    [2.916, 0.256, 0.798, 0.27, -0.582],
    [-3.61, -2.631, 0.414, 1.163, 0],
    [3.698, -2.026, 0.498, 1.043, 0],
    [-2.46, -4.225, 1.292, 0.441, 0],
    [2.58, -4.222, 1.331, 0.49, 0],
  ],
  circles: [
    [-3.048, -0.388, 0.938],
    [3.3, -0.137, 0.422],
    [-2.104, -0.839, 0.27],
  ],
  areas: [
    { id: targetId, p: [0, 0.287, 1.689], reach: 4.96, angle: 0 },
    { id: 'mirror', p: [2.916, 0.256, 1.361], reach: 2.86, angle: -0.582 },
    { id: 'door', p: [0, -4.49, 1.366], reach: 2.56, angle: PI },
  ],
};
const start = { x: 0, y: -3.303, z: 1.602, yaw: 0, pitch: -0.119 };
const curve = (k) => ((k = clamp(k, 0, 1)), k * k * (3 - 2 * k));
const wrap = (v) => atan2(sin(v), cos(v));
export function framing(ratio, detail = 0) {
  const v = clamp((1.1 - ratio) / 0.55, 0, 1);
  const mix = (near, far) => near * detail + far * (1 - detail);
  const narrow = max(0, 0.61 - ratio);
  return {
    x: 0,
    y: mix(-1.466 - 0.071 * v, -1.693 - 0.236 * v),
    z: mix(1.663 - 0.026 * v, 1.56 - 0.024 * v),
    yaw: 0,
    pitch: mix(-0.041 - 0.032 * v, -0.036 - 0.087 * v),
    fov: mix(24.5 + 7 * v + narrow * 47, 40 + v * 22 + narrow * 74),
  };
}
function camera(s) {
  return { x: s.x, y: s.y, z: s.z, yaw: s.yaw, pitch: s.pitch, fov: s.fov };
}
export class Workshop extends Walk {
  constructor(s) {
    super(roomMap, new Float32Array(4));
    this.s = s;
  }
  ground() {
    return -0.037;
  }
  enter() {
    Object.assign(this.s, start, { room: true, fov: this.lens(), audition: false, speech: null });
    this.base = this.s.z;
    this.bob = this.stride = this.walked = this.velY = this.velX = 0;
    this.next = 0.41;
  }
  lens() {
    return innerWidth < innerHeight ? 75 : 57;
  }
  area() {
    let match = null,
      best = 0.45;
    for (const a of this.areas) {
      const { x, y, z, yaw, pitch } = this.s;
      const dx = a.p[0] - x,
        dy = a.p[1] - y,
        d = hypot(dx, dy);
      const dot = cos(atan2(dx, dy) - yaw) * cos(pitch - atan2(a.p[2] - z, d));
      if (dot < (a.id === targetId ? 0.832 : 0.735) || dot - 0.036 * d < best) continue;
      if (a.id === 'door' && y > -1.2) continue;
      best = dot - 0.036 * d;
      match = { a, d, active: d <= a.reach };
    }
    return match;
  }
  approach(easy) {
    this.seat = camera(this.s);
    this.s.audition = true;
    this.detail = this.portrait ? 1 : 0;
    this.progress = easy ? 1 : 0;
    this.velX = this.velY = 0;
  }
  close() {
    if (!this.seat) return;
    Object.assign(this.s, this.seat, { speech: null, audition: false, fov: this.lens() });
    this.seat = null;
  }
  portraitView(enabled, easy) {
    this.portrait = enabled;
    if (easy) this.detail = enabled ? 1 : 0;
  }
  follow(dt) {
    this.progress = min(1, this.progress + dt * 1.78);
    const a = curve(this.progress);
    this.s.focus = a;
    this.detail = clamp(this.detail + (this.portrait ? 1 : -1) * dt * 2.17, 0, 1);
    const shot = framing(innerWidth / innerHeight, curve(this.detail));
    for (const key of Object.keys(shot)) {
      const d = shot[key] - this.seat[key];
      this.s[key] = this.seat[key] + (key === 'yaw' ? wrap(d) : d) * a;
    }
    if (a === 1) this.s.yaw = 0;
  }
}
