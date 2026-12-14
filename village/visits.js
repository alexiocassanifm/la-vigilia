// Coordinates are measured from the front door, looking towards the back of each shop.
const { sin, cos, hypot, min, max, abs, atan2, PI, exp } = Math;
const clip = (x, l = 0, h = 1) => max(l, min(h, x));
const ease = (t) => clip(t) ** 2 * (3 - 2 * clip(t));
const mix = (x, y, t) => x + (y - x) * t;
const delta = (x, y) => atan2(sin(y - x), cos(y - x));
export const names = {
  Bakery: 'Il Forno',
  Post: 'Le Poste',
  Inn: 'La locanda',
  Harbour: 'Il Porto',
  Weavers: 'La Tessitura',
  Potters: 'La Ceramica',
  Tavern: 'L’Osteria',
};
export const atGlass = {
  holly: 'Workshop',
  anise: 'Bakery',
  penny: 'Post',
  cider: 'Inn',
  polaris: 'Harbour',
  alba: 'Weavers',
  terra: 'Potters',
  aria: 'Tavern',
};
export function street({ center, theta }, u, v) {
  return [center[0] + u * cos(theta) - v * sin(theta), center[1] + u * sin(theta) + v * cos(theta)];
}
export function local({ center, theta }, x, y) {
  const a = x - center[0],
    b = y - center[1];
  return [a * cos(theta) + b * sin(theta), b * cos(theta) - a * sin(theta)];
}
// Walk a disk along the perimeter of the furniture, including rounded corners.
export function resolveRoom(room, u, v, r = 0.236) {
  const [W, D] = room.bounds;
  const left = -W + 0.21 + r,
    right = W - 0.21 - r,
    near = 0.42 + r,
    far = D - 0.21 - r;
  for (let pass = 0; pass < 18; pass++) {
    u = clip(u, left, right);
    v = clip(v, near, far);
    let clear = true;
    for (const [x, y, w, d] of room.solids) {
      if (abs(x - u) > w + r || abs(y - v) > d + r) continue;
      const dx = u - clip(u, x - w, x + w),
        dy = v - clip(v, y - d, y + d);
      const z = hypot(dx, dy);
      if (z >= r - 1e-6) continue;
      if (z < 1e-6) {
        if (w - abs(u - x) < d - abs(v - y)) u = x + (w + r) * (u < x ? -1 : 1);
        else v = y + (d + r) * (v < y ? -1 : 1);
      } else {
        u += dx * (r / z - 1);
        v += dy * (r / z - 1);
      }
      clear = false;
    }
    if (clear) break;
  }
  return [clip(u, left, right), clip(v, near, far)];
}
function clearPath(room, u, v) {
  for (const [x, y, w, d] of room.solids) {
    const dx = max(0, abs(u - x) - w),
      dy = max(0, abs(v - y) - d);
    if (dx * dx + dy * dy < 0.235998 ** 2) return false;
  }
  return true;
}
const front = -0.183;
// Side step in the door frame, depth of the stoop and turn towards the public path.
// The lamp by the inn and the spruce at the post office stand on the doorway axes.
const landings = {
  Bakery: [0, -1.717, -0.471],
  Post: [-0.346, -1.734, 0.539],
  Inn: [-1.004, -1.877, 0.026],
  Harbour: [0, -1.621, -0.21],
  Weavers: [0, -1.617, 0.13],
  Potters: [-0.639, -1.52, 0.958],
  Tavern: [0, -1.576, 0.109],
};
function exitPose(name, room, walk) {
  const [offset, depth, turn] = landings[name];
  const [x, y] = walk.resolve(...street(room, offset, depth));
  return { x, y, turn };
}
export class Visits {
  constructor(w) {
    this.w = w;
    this.rooms = w.world.rooms;
    this.s = w.s;
    this.reset();
  }
  reset() {
    this.dx = this.dy = this.bob = this.step = 0;
    this.next = 0.35;
  }
  // Approach only a door in front of the player. Keep the street-side carillon
  // and mailbox individually targetable when they are close to a doorway.
  door() {
    const s = this.s;
    for (const key of Object.keys(names)) {
      const room = this.rooms[key];
      const inside = s.hall === key;
      if (s.hall && !inside) continue;
      const [u, v] = local(room, s.x, s.y);
      const d = hypot(u, v - front);
      if (d > (inside ? 2.54 : 2.79) || (inside ? v < front : v > front + 0.08)) continue;
      const [x, y] = street(room, 0, front);
      const turn = delta(s.yaw + (s.glance || 0), atan2(x - s.x, y - s.y));
      if (abs(turn) > 0.764 || abs(s.pitch) > 0.77 || abs(u) > 2.02) continue;
      if (abs(u) > 1.05 && abs(v - front) < 0.697) continue;
      return { a: { id: inside ? 'street' : 'enter' + key, p: [x, y, 1.416] }, shop: key, d, active: true };
    }
    return null;
  }
  moveTo(x, y, yaw, pitch = 0.0) {
    const { w, s } = this;
    w.jump('start');
    [s.x, s.y] = w.resolve(x, y);
    s.yaw = yaw;
    s.pitch = pitch;
    s.z = w.base = w.ground(s.x, s.y) + 1.642;
    s.hall = null;
    delete s.fov;
  }
  glass(id) {
    const room = this.rooms[atGlass[id]];
    const [cx, cy, z, theta] = this.w.world.windows[room.windows[0]];
    const x = cx + 0.015 * sin(theta),
      y = cy - 0.015 * cos(theta);
    const standoff = 1.296;
    const s = this.s;
    this.moveTo(x + standoff * sin(theta), y - standoff * cos(theta), -theta);
    s.yaw = atan2(x - s.x, y - s.y);
    s.pitch = atan2(z - s.z, hypot(x - s.x, y - s.y));
  }
  outside(name) {
    const room = this.rooms[name];
    const { x, y, turn } = exitPose(name, room, this.w);
    this.moveTo(x, y, PI - room.theta + turn, 0.071);
  }
  inside(name) {
    const room = this.rooms[name],
      s = this.s;
    this.reset();
    [s.x, s.y] = street(room, 0.052, 1.299);
    Object.assign(s, { hall: name, z: room.floor + 1.513, yaw: -room.theta, pitch: -0.076 });
    delete s.fov;
  }
  start(name) {
    const room = this.rooms[name],
      s = this.s;
    const [u, v] = local(room, s.x, s.y);
    const leaving = !!s.hall;
    const { x, y, turn } = exitPose(name, room, this.w);
    const [endU, endV] = leaving ? local(room, x, y) : [0.052, 1.299];
    const h = leaving ? this.w.ground(x, y) + 1.642 : room.floor + 1.513;
    this.path = { name, room, u, v, z: s.z, yaw: s.yaw, pitch: s.pitch, leaving, endU, endV, h, turn };
    s.entry = { id: room.id, at: s.t };
  }
  // Cross the threshold in world space. Keep the camera inside the clear opening
  // while the leaf swings and keep the viewing direction continuous across +/-pi.
  advance() {
    const s = this.s;
    const { name, room, u, v, z, yaw, pitch, leaving, endU, endV, h, turn } = this.path;
    const time = s.t - s.entry.at;
    const t = ease((time - 0.195) / 1.375);
    const x = mix(mix(u, 0.085, ease(time / 0.652)), endU, ease((time - 0.978) / 0.589));
    const y = mix(v, endV, t);
    [s.x, s.y] = street(room, x, y);
    s.yaw = yaw + delta(yaw, (leaving ? PI : 0) - room.theta) * ease(time / 1.211);
    if (leaving) s.yaw += turn * ease((time - 0.642) / 0.923);
    s.pitch = mix(pitch, leaving ? 0.071 : -0.076, ease(time / 1.557));
    s.z = mix(z, h, t) + 0.029 * sin(t * PI) ** 2 - 0.013 * sin(5 * PI * t);
    s.hall = y > front ? name : null;
    if (time < 1.57) return false;
    s.lastEntry = { id: room.id, at: s.t };
    delete s.entry;
    this.path = null;
    if (leaving) this.outside(name);
    else this.inside(name);
    return true;
  }
  tick(dt, f, r, speed, steady, sound) {
    const s = this.s,
      room = this.rooms[s.hall];
    let [u, v] = local(room, s.x, s.y);
    const bearing = s.yaw + room.theta,
      h = (speed * 0.616) / max(1, hypot(f, r));
    const gain = 1 - exp(-17 * dt);
    this.dx = mix(this.dx, (sin(bearing) * f + cos(bearing) * r) * h, gain);
    this.dy = mix(this.dy, (cos(bearing) * f - sin(bearing) * r) * h, gain);
    const n = max(1, Math.ceil((hypot(this.dx, this.dy) * dt) / 0.077));
    const startX = u,
      startY = v;
    for (let j = 0; j < n; j++) {
      const [x, y] = resolveRoom(room, u + (this.dx * dt) / n, v + (this.dy * dt) / n);
      if (hypot(x - u, y - v) > 0.153) continue;
      // At acute concave corners keep the last safe position and try one axis at a time.
      if (clearPath(room, x, y)) {
        u = x;
        v = y;
      } else if (clearPath(room, x, v)) u = x;
      else if (clearPath(room, u, y)) v = y;
    }
    const d = hypot(u - startX, v - startY);
    [s.x, s.y] = street(room, u, v);
    this.step += d;
    if (this.step > this.next) {
      sound(true, speed > 3.6);
      this.next += speed > 3.6 ? 0.629 : 0.571;
    }
    this.bob = mix(this.bob, steady ? 0 : clip(d / max(0.001, dt)) * 0.014, 1 - exp(-13 * dt));
    s.z = room.floor + 1.513 - this.bob * cos(10.73 * this.step);
  }
}
