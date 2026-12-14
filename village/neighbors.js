import {
  Group,
  Quaternion,
  Vector3,
  Euler,
  SphereGeometry,
  Mesh,
  Float32BufferAttribute,
} from './vendor/three/three.module.js';
import { clamp } from './trails.js';
const { sin, cos, hypot, PI, max, min, exp, abs, atan2, acos, floor } = Math;
const turn = (a) => atan2(sin(a), cos(a));
const sat = (x) => clamp(x, 0, 1);
const blend = (a, b, t) => a + (b - a) * t;
const ease = (x) => sat(x) ** 2 * (3 - 2 * sat(x));
const inflect = (a, b, t) => a + turn(b - a) * t;
const axes = new Vector3(),
  face = new Euler(),
  item = new Quaternion(),
  up = new Vector3(0, 0, 1);
const journeys = {
  Nora: [
    [-1.382, 2.38],
    [-0.44, 1.31],
    [1.71, 1.25],
    [4.51, 0.976],
    [6.06, 1.095, 5.12, 6.958, 1.461, 'post'],
    [5.26, 2.821],
    [5.63, 5.595],
    [6.82, 7.53],
    [8.64, 9.52],
    [10.23, 10.48, 2.79, 10.8, 11.95, 'stable'],
    [8.53, 9.78],
    [5.04, 9.86],
    [2.3, 10.29],
    [-0.422, 11.43],
    [-3.78, 13.71, 4.78, -3.85, 15.2, 'shop'],
    [-3.481, 11.32],
    [-3.21, 7.51],
    [-2.8, 4.64],
  ],
  Timo: [
    [1.448, -2.613],
    [0.044, -1.558],
    [-1.733, -1.176],
    [-3.928, -1.61],
    [-3.79, -2.393, 3.85, -3.76, -3.18, 'light'],
    [-3.36, -1.23],
    [-4.86, -0.319],
    [-6.57, 0.048, 2.33, -8.5, 0.18, 'oven'],
    [-6.54, 1.75],
    [-5.46, 3.426],
    [-4.25, 4.094, 4.26, -4.69, 4.809, 'light'],
    [-3.23, 2.66],
    [-1.37, 1.475],
    [0.347, 1.622],
    [1.771, 2.885, 3.34, 1.68, 3.978, 'tree'],
    [3.77, 1.14],
    [3.315, -0.783],
    [3.41, -2.498, 3.63, 4, -3.1, 'light'],
  ],
};
export const routes = journeys;
function stepFoot(phase, amplitude) {
  const t = phase - floor(phase),
    down = 0.574;
  if (t <= down) return [(down - 2 * t) * amplitude, 0, 0];
  const u = (t - down) / (1 - down);
  // Heel release, swing and heel strike, with zero lift at both endpoints.
  const k = u * u * (3 - 2 * u),
    stride = down * (-1 + 2 * k) - 0.078 * sin(u * 2 * PI);
  return [
    stride * amplitude,
    amplitude * 0.201 * sin(u * PI) ** 1.39,
    (-0.232 * sin(2 * PI * u) - 0.062 * sin(PI * u)) * amplitude * 2,
  ];
}
function legs(p, h, w, t) {
  const { a, x, y, r, o, cycle, move } = p;
  for (const [sign, key] of [
    [-1, 'R'],
    [1, 'L'],
  ]) {
    let [f, raise, roll] = stepFoot(cycle + (sign > 0 ? 0.5 : 0), p.step * move);
    let lateral = r.hx * sign;
    let u = x + cos(a) * lateral + sin(a) * f,
      v = y + sin(a) * lateral - cos(a) * f;
    let floor = w.ground(u, v),
      ankle = floor + 0.092 + raise + 0.027 * abs(roll);
    let drop = h - ankle,
      d = clamp(hypot(f, drop), 0.112, r.upper + r.lower - 0.00006);
    const base = atan2(-f, drop);
    let alpha =
      base - acos(clamp((d * d + r.upper * r.upper - r.lower * r.lower) / (2 * d * r.upper), -1, 1));
    let beta =
      base + acos(clamp((d * d + r.lower * r.lower - r.upper * r.upper) / (2 * d * r.lower), -1, 1));
    let leg = o['Breeches.' + key];
    leg.position.z = h - p.z;
    leg.rotation.x = alpha;
    o['Shin.' + key].rotation.x = beta - alpha;
    o['Shoe.' + key].rotation.x = -beta + roll;
    o['Shoe.' + key].rotation.z = 0.055 * sign;
    p.feet[sign > 0 ? 1 : 0].set(u, v, ankle - 0.092);
  }
}
// The lip ribbons share the face mesh. Build a sparse set of displacements
// once, then update only the jaw, the rim of the smile or the beard.
function speechPose(head, elf) {
  const geom = head?.geometry;
  if (!geom) return () => {};
  const { position, paint } = geom.attributes;
  let smile;
  if (!elf) {
    const sphere = new SphereGeometry(1, 28, 12);
    const v = sphere.attributes.position,
      colors = [];
    for (let i = 0; i < v.count; i++) {
      let x = v.getX(i),
        z = v.getZ(i);
      let lip = ease((-z - 0.244) * 2.1) * ease((0.97 - abs(x)) * 1.93);
      colors.push(0.241 + 0.347 * lip, 0.069 + 0.107 * lip, 0.083 + 0.104 * lip, 32 / 255);
    }
    sphere.setAttribute('paint', new Float32BufferAttribute(colors, 4));
    const m = Array.isArray(head.material)
      ? head.material.find((t) => t.name === 'RESIDENT')
      : head.material;
    smile = new Mesh(sphere, m);
    smile.name = 'Timo / Smile';
    head.add(smile);
    smile.position.set(0, -0.139, 0.035);
    smile.scale.set(0.034, 0.009, 0.0023);
  }
  const shifts = [];
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      y = position.getY(i),
      z = position.getZ(i),
      k = Math.round(paint.getW(i) * 255);
    const radial = abs(x);
    if (y > -0.06 || z > 0.118 || radial > 0.145) continue;
    let dx = 0,
      dy = 0,
      dz = 0;
    const lower = ease((0.097 - z) / 0.066) * ease((0.15 - radial) / 0.088);
    if (elf) {
      if (k === 32 && z < 0.089 && paint.getX(i) < 0.6) {
        const mid = 0.063 + 0.016 * (x / 0.041) ** 2;
        const fullness = ease((0.046 - radial) / 0.029);
        const side = clamp((z - mid) / 0.004, -1, 1);
        dz = fullness * (0.0128 * side - 0.0061);
        dy = -0.0021 * fullness;
        dx = -0.119 * x;
      } else if (k === 31 && z < 0.075 && y < -0.131 && radial < 0.028 && paint.getY(i) < 0.557) {
        dz = -0.0181 * ease((0.036 - radial) / 0.015);
        dx = -0.168 * x;
      } else if (k === 31) {
        dz = -0.016 * lower;
        dy = 0.0044 * lower;
      }
    } else if (k === 33) {
      const under = ease((0.036 + 0.29 * radial - z) / 0.055);
      const weight = ease((0.158 - radial) / 0.092);
      const upper = (1 - under) * ease((0.117 - z) / 0.029);
      dz = (upper * 0.0116 - under * 0.0202) * weight;
      dy = weight * (-0.0068 * under - 0.0024 * upper);
      dx = 0.045 * x * weight;
    } else if (k === 31) dz = -0.012 * lower;
    if (abs(dx) + abs(dy) + abs(dz) > 0.00001) shifts.push([3 * i, x, y, z, dx, dy, dz]);
  }
  let last = 0;
  return function (value) {
    if (abs(last - value) < 0.0002) return;
    last = value;
    if (smile) {
      smile.scale.set(0.034 - 0.007 * value, 0.009, 0.0023 + 0.0167 * value);
      smile.position.set(0, -0.139 + 0.001 * value, 0.035 - 0.004 * value);
    }
    const array = position.array;
    for (const [j, x, y, z, dx, dy, dz] of shifts) {
      array[j] = x + value * dx;
      array[j + 1] = y + value * dy;
      array[j + 2] = z + value * dz;
    }
    position.needsUpdate = true;
  };
}
function actor(r, w, view) {
  const o = {},
    g = new Group();
  g.name = r.name;
  view.scene.add(g);
  for (const [k, [name, pos, parent]] of Object.entries(r.parts)) {
    const obj = (o[k] = view.names[name]);
    let holder = parent ? o[parent] : g;
    holder.add(obj);
    obj.position.fromArray(pos);
    obj.rotation.set(0, 0, 0, 'ZYX');
    obj.matrixAutoUpdate = true;
  }
  let elf = r.name === 'Nora',
    routes = journeys[r.name],
    p0 = routes[0],
    p1 = routes[1];
  const q = {
    o,
    g,
    r,
    elf,
    talking: false,
    jaw: 0,
    settle: 0,
    articulate: speechPose(o.Head, elf),
    x: r.x,
    y: r.y,
    z: 0,
    a: atan2(p1[0] - p0[0], p0[1] - p1[1]),
    step: elf ? 0.483 : 0.354,
    speed: elf ? 1.014 : 0.788,
    path: routes,
    i: 1,
    cycle: 0,
    walked: 0,
    stop: 0,
    move: 0,
    pace: 0,
    look: 0,
    agile: 0,
    action: null,
    remaining: 0,
    attention: 0,
    stare: 0,
    greet: 0,
    nod: 0,
    peer: 0,
    carry: !elf,
    offset: elf ? 1.373 : 4.827,
    feet: [new Vector3(), new Vector3()],
    lamp: new Vector3(),
    requested: false,
    blocked: 0,
  };
  return q;
}
function travel(p, w, others, s, dt) {
  const dx = s.x - p.x,
    dy = s.y - p.y,
    dist = hypot(dx, dy),
    near = !s.ride && !s.welcome && dist < 4.2;
  p.distance = dist;
  p.greet = max(0, p.greet - dt);
  p.stop = max(0, p.stop - dt);
  const [tx, ty, wait, gx, gy, role] = p.path[p.i];
  // On a first arrival the lamplighter lingers by the bridge. His shift
  // continues after the welcome, a detour or a short wait.
  if (p.watch > 0 && !s.welcome) {
    p.watch = s.ride || s.y > 0.15 || p.talking || p.action ? 0 : max(0, p.watch - dt);
  }
  p.receiving = p.watch > 0 && p.i <= 2;
  const waiting = p.receiving && p.i === 2 && p.x < -0.711;
  if (near) {
    p.attention += dt;
    if (dist < 2.74 && p.peer <= 0 && p.greet <= 0 && !p.stop) {
      p.peer = 1;
      p.greet = 2.21;
    }
  } else {
    p.attention = 0;
    p.peer = 0;
  }
  const len = hypot(tx - p.x, ty - p.y);
  let target = waiting ? 0.182 + 0.113 * sin(s.t * 0.73) : atan2(tx - p.x, p.y - ty);
  const occupied = !s.ride && !s.welcome && hypot(s.x - tx, s.y - ty) < 0.837;
  const reached = len < 0.065 || (occupied && len < 1.416 && p.attention > 3.212);
  if (reached && !p.action && wait) {
    p.action = role;
    p.stop = wait;
    p.remaining = wait;
    p.did = false;
  }
  if (p.action) {
    target = atan2(gx - p.x, p.y - gy);
    if (p.action === 'post' && p.remaining - p.stop > 1.17) {
      p.carry = true;
      if (p.requested) {
        p.requested = false;
        p.registered = true;
        p.event = 'collected';
      }
    }
    if (p.action === 'shop' && p.remaining - p.stop > 1.997) {
      p.carry = false;
      if (p.registered) {
        p.registered = false;
        p.event = 'delivered';
      }
    }
  }
  let done = (reached || p.action) && !p.stop;
  if (done) {
    p.i = (p.i + 1) % p.path.length;
    p.action = null;
  }
  const ahead = dx * sin(target) - dy * cos(target);
  const meet = dist < 1.38 && ahead > -0.15 && !s.ride;
  if (meet) p.blocked += dt;
  else p.blocked = 0;
  const honoring = p.greet > 0;
  if (honoring) target = atan2(dx, -dy);
  let canMove = !waiting && !honoring && !p.stop && !done && (!meet || p.blocked > 2.95);
  if (!honoring && !p.stop && !s.ride && ahead > -0.12 && dist < 2.04) {
    const sign = dx * cos(target) + dy * sin(target) > 0 ? -1 : 1;
    target += sign * ease((2.02 - dist) / 1.234) * 1.46;
  }
  for (let q of others) {
    if (p === q) continue;
    const u = q.x - p.x,
      v = q.y - p.y,
      sep = hypot(u, v);
    if (sep < 1.52 && u * sin(target) - v * cos(target) > 0) {
      target += (u * cos(target) + v * sin(target) > 0 ? -1 : 1) * 1.22 * ease((1.52 - sep) / 0.96);
    }
  }
  if (!done) p.a = inflect(p.a, target, 1 - exp(-4.82 * dt));
  const scale = p.requested || p.registered ? 1.135 : 1;
  const factor = canMove
    ? scale * ease((1.41 - abs(turn(target - p.a))) * 1.529) * (wait ? 0.22 + 0.78 * ease(len / 0.66) : 1)
    : 0;
  p.pace += ((factor || 0) - p.pace) * (1 - exp(-dt * (canMove ? 6.6 : 12.5)));
  let step = min(p.speed * p.pace * dt, len);
  let [x, y] = w.resolve(p.x + sin(p.a) * step, p.y - cos(p.a) * step, 0.267);
  if (hypot(x - p.x, y - p.y) < 0.146) {
    let d = hypot(x - p.x, y - p.y);
    p.walked += d;
    p.cycle += d / (2 * p.step);
    p.x = x;
    p.y = y;
  }
  const active = ease(p.pace / 0.642);
  p.move += (active - p.move) * (1 - exp(-11.21 * dt));
  p.z = w.ground(p.x, p.y);
  let gl = abs(turn(atan2(dx, -dy) - p.a));
  const focus = honoring ? 1 : near ? ease((4.2 - dist) * 0.62) * ease((1.71 - gl) * 1.73) : 0;
  p.look += ((focus || 0) - p.look) * (1 - exp(-dt * 5.746));
  p.agile += ((honoring ? 1 : 0) - p.agile) * (1 - exp(-dt * 7.35));
  p.working = !!p.action && !honoring;
}
const edge = new Vector3(),
  grasp = new Vector3(),
  delta = new Vector3(),
  slotPose = new Quaternion();
function transfer(p, w, held, elapsed) {
  const collecting = p.action === 'post',
    sending = p.action === 'shop';
  w.s.paperFlight = 0;
  held.position.fromArray(p.r.parts.Letter[1]);
  held.visible = p.carry;
  if (!collecting && !sending) return;
  // Use the physical opening as the first part of the arc, then turn the
  // paper over as the mitten takes its weight. Coordinates remain hand-local.
  const slide = collecting ? (elapsed - 0.276) / 0.894 : (1.997 - elapsed) / 1.021;
  if (slide < 0 || slide > 1) return;
  held.visible = true;
  const slot = w.areas.find((a) => a.id === (collecting ? 'mail' : 'workshop'));
  const theta = slot.angle,
    u = ease(slide),
    arc = ease((u - 0.371) / 0.629);
  w.s.paperFlight = sin(PI * ease((u - 0.264) / 0.736));
  const reach = (collecting ? -0.054 : -0.109) - 0.136 + 0.356 * ease(u / 0.47);
  const center = collecting ? 1.172 : 1.016;
  edge.set(slot.p[0] + sin(theta) * reach, slot.p[1] - cos(theta) * reach, center);
  slotPose.setFromEuler(face.set(-PI * 0.5, 0, theta, 'ZYX'));
  held.quaternion.slerp(slotPose.premultiply(item), 1 - arc);
  delta.set(-0.031, 0, 0.046).applyQuaternion(held.quaternion);
  held.parent.localToWorld(grasp.copy(held.position).add(delta));
  edge.lerp(grasp, arc);
  edge.z += 0.105 * sin(PI * arc);
  held.position.copy(held.parent.worldToLocal(edge)).sub(delta);
}
function pose(p, w, s) {
  const { r, g, o, elf, x, y, z, a, move, cycle, look, working } = p;
  const wave = p.agile * (1 - 0.812 * p.settle);
  const t = s.t + p.offset,
    d = hypot(x - s.x, y - s.y);
  const swing = cos(cycle * 2 * PI) * move;
  const breath = 0.004 * sin(t * 2.186);
  const elapsed = p.remaining - p.stop;
  const weight = p.action ? ease(elapsed / 0.67) * ease(p.stop / 0.69) * (1 - wave) : 0;
  const lean = weight * (p.action === 'light' ? 0.14 : 0.099);
  let h = z + r.hip + 0.016 * cos(cycle * 4 * PI - PI * 0.175) * move - 0.011 * move - 0.011 * weight;
  g.position.set(x, y, z);
  g.rotation.z = a;
  o.Coat.position.set(0.011 * swing, 0, h - z + breath);
  o.Coat.rotation.set(-0.039 * move - lean, 0.043 * swing, -0.062 * swing + 0.041 * sin(t * 1.231));
  legs(p, h, w, t);
  const eyesTo = clamp(turn(atan2(s.x - x, y - s.y) - a), -0.904, 0.904);
  const pitch = clamp(atan2(z + r.eye - s.z, max(0.1, d)), -0.515, 0.44);
  let focus = weight * (p.action === 'light' ? -0.34 : p.action === 'oven' ? -0.052 : 0.086);
  p.articulate(p.jaw);
  const nod = wave * (0.032 + 0.064 * sin(t * 5.7)) + 0.032 * p.jaw;
  o.Head.rotation.set(
    blend(0.058 * sin(t * 1.787) + focus, pitch, look) + nod + move * 0.043,
    -swing * 0.031 + 0.037 * sin(t),
    blend(0.124 * sin(t * 1.179), eyesTo, look),
  );
  let blink = Math.pow(0.5 + 0.5 * sin(t * (elf ? 1.683 : 1.923)), 738);
  o.Eyes.scale.z = max(0.052, 1 - blink * 0.969);
  o.Eyes.position.x = 0.006 * sin(eyesTo) * look;
  o['Arm.R'].rotation.set(blend(-0.097 + 0.409 * swing, -0.387, wave), 0.191 + wave * 1.193, 0);
  o['Sleeve.R'].rotation.set(
    blend(-0.273 - 0.082 * swing, -0.207, wave),
    0.033 + wave * (1.532 + 0.377 * sin(t * 8.01)),
    0,
    'YXZ',
  );
  o['Mitten.R'].rotation.set(0.059, 0.12 + wave * 0.354 * sin(t * 8.01 + 0.134), 0.225 * wave);
  let offer =
    weight *
    (p.action === 'light'
      ? 1
      : p.action === 'shop'
        ? ease((2.84 - elapsed) / 1.194)
        : p.action === 'post'
          ? ease((2.14 - elapsed) / 0.968)
          : 0);
  let lifted = elf && p.carry ? 1 : 0;
  if (elf && p.action === 'post') lifted = ease((elapsed - 0.56) / 0.896);
  if (elf && p.action === 'shop') lifted = ease((2.41 - elapsed) / 0.885);
  o['Arm.L'].rotation.set(
    -0.238 - 0.153 * swing - 0.173 * lifted - offer * 0.39,
    -0.317 + 0.042 * swing,
    -0.092 * lifted,
  );
  o['Sleeve.L'].rotation.set(
    -0.757 - 0.637 * lifted - offer * 0.414,
    0.071 + 0.309 * lifted,
    -0.244 - 0.419 * lifted,
  );
  o['Mitten.L'].rotation.set(0.082, 0.068, -0.128);
  g.updateMatrixWorld(true);
  const held = elf ? o.Letter : o.Lantern;
  const sway = 0.08 * sin(t * 4.143) + 0.149 * swing;
  face.set(elf ? -0.157 : sway * 0.71, elf ? 0.029 : 0.055 * sin(t * 3.823), a + (elf ? 0.277 : 0), 'ZYX');
  held.parent.getWorldQuaternion(item);
  item.invert();
  held.quaternion.setFromEuler(face).premultiply(item);
  if (elf) transfer(p, w, held, elapsed);
  held.updateMatrixWorld(true);
  if (!elf) {
    p.lamp.set(0, 0, -0.25).applyMatrix4(held.matrixWorld);
  }
}
export function community(w, view) {
  const actors = w.world.residents.map((r) => actor(r, w, view));
  const s = w.s;
  function step(dt) {
    for (const p of actors) {
      travel(p, w, actors, s, dt);
      // Keep the glove down between the last syllable and the first step away.
      const settled = p.talking ? p.speechAge > 0.961 : p.settle > 0.31 && p.agile > 0.19;
      p.settle += ((settled ? 1 : 0) - p.settle) * (1 - exp(-5.71 * dt));
      pose(p, w, s);
    }
    view.neighbors(actors, dt);
    const event = actors[0].event;
    actors[0].event = null;
    return event;
  }
  function space() {
    for (const p of actors) {
      let u = s.x - p.x,
        v = s.y - p.y,
        d = hypot(u, v);
      if (d < 0.748 && !s.ride && !s.welcome) {
        const t = 0.748 / max(0.0001, d);
        let [x, y] = w.resolve(p.x + u * t, p.y + v * t);
        if (hypot(x - s.x, y - s.y) < 0.533) {
          s.x = x;
          s.y = y;
        }
      }
    }
  }
  function close() {
    let candidate = null,
      mind = 2.87;
    for (let p of actors) {
      const dx = p.x - s.x,
        dy = p.y - s.y,
        d = hypot(dx, dy);
      const dot = dx * sin(s.yaw) + dy * cos(s.yaw);
      const pitch = atan2(p.z + p.r.eye - s.z, d);
      const speaking = p.talking && p.greet > 0;
      if (
        d < mind &&
        dot > d * (speaking ? 0.607 : 0.786) &&
        abs(pitch - s.pitch) < (speaking ? 0.921 : 0.69)
      ) {
        candidate = { a: { id: p.r.name, p: [p.x, p.y, p.z + p.r.eye] }, d, active: true, person: p };
        mind = d;
      }
    }
    return candidate;
  }
  function greet(actor) {
    actor.greet = 2.83;
    actor.peer = 1;
  }
  function meet(name) {
    const q = actors.find((a) => a.r.name === name);
    if (!q) return false;
    let best = null,
      high = -1e9;
    for (let i = 0; i < 32; i++) {
      let a = q.a + (i * PI) / 16;
      for (let d of [2.28, 1.98, 1.58, 1.15]) {
        let x = q.x + sin(a) * d,
          y = q.y - cos(a) * d;
        let [u, v] = w.resolve(x, y, 0.364);
        if (hypot(u - x, v - y) > 0.013) continue;
        if (actors.some((r) => r !== q && hypot(r.x - x, r.y - y) < 0.93)) continue;
        let free = true;
        for (let j = 0.1; j < 1; j += 0.123) {
          let k = q.x + (x - q.x) * j,
            l = q.y + (y - q.y) * j,
            [tx, ty] = w.resolve(k, l, 0.251);
          if (hypot(k - tx, l - ty) > 0.021) {
            free = false;
            break;
          }
        }
        if (!free) continue;
        const h = w.ground(x, y),
          z = h + 1.642;
        let value = d * 1.745 + 0.57 * cos(a - q.a) - abs(h - q.z) * 1.3;
        if (value > high) {
          high = value;
          best = { x, y, z, yaw: atan2(q.x - x, q.y - y), pitch: atan2(q.z + q.r.eye - 0.186 - z, d) };
        }
        break;
      }
    }
    if (!best) return false;
    Object.assign(s, best);
    w.velX = w.velY = w.bob = w.stride = 0;
    w.base = best.z;
    w.next = w.walked + 0.37;
    q.greet = 3.63;
    q.peer = 1;
    q.pace = 0;
    return true;
  }
  return {
    actors,
    step,
    space,
    close,
    greet,
    meet,
    atBridge() {
      const timo = actors[1];
      [timo.x, timo.y] = timo.path[1];
      timo.i = 2;
      timo.watch = 22;
      timo.a = atan2(timo.path[2][0] - timo.x, timo.y - timo.path[2][1]);
    },
    posted() {
      actors[0].requested = true;
    },
  };
}

// For a filmed delivery, drive the same gait and waypoint logic on a separate
// clock. The square's live residents resume where the visitor left them.
const postalRate = 48;
const actions = [
  'x',
  'y',
  'z',
  'a',
  'cycle',
  'move',
  'stop',
  'remaining',
  'action',
  'carry',
  'i',
  'walked',
];
function castMember(original, from, index) {
  const [x, y] = original.path[from],
    next = original.path[index];
  return {
    ...original,
    x,
    y,
    i: index,
    z: 0,
    a: atan2(next[0] - x, y - next[1]),
    step: original.step,
    remaining: 0,
    carry: !original.elf,
    action: null,
    greet: 0,
    stop: 0,
    move: 0,
    requested: original.elf,
    registered: false,
    talking: false,
    watch: 0,
    agile: 0,
    stare: 0,
    peer: 0,
    nod: 0,
    attention: 0,
    settle: 0,
    blocked: 0,
    look: 0,
    pace: 0,
    cycle: 0,
    walked: 0,
    jaw: 0,
    event: null,
    feet: [new Vector3(), new Vector3()],
    lamp: new Vector3(),
  };
}
export function postalRoute(w, actors) {
  const actor = castMember(actors[0], 3, 4);
  const target = { x: -71, y: -57, z: 1.6, t: 0, ride: {}, welcome: true };
  const frames = [],
    stops = {},
    step = 1 / postalRate;
  let previous = null;
  for (let n = 0; n < postalRate * 58; n++) {
    target.t = n * step;
    travel(actor, w, [], target, step);
    if (actor.action && actor.action !== previous) stops[actor.action] = target.t;
    if (actor.event) stops[actor.event] = target.t;
    previous = actor.action;
    actor.event = null;
    frames.push(Object.fromEntries(actions.map((key) => [key, actor[key]])));
    if (stops.delivered && target.t > stops.delivered + 2.55) break;
  }
  if (!stops.delivered) throw new Error('Postal route does not reach the workshop');
  function sample(t) {
    const at = max(0, min(frames.length - 1, t * postalRate));
    const a = frames[floor(at)],
      b = frames[min(frames.length - 1, floor(at) + 1)];
    const p = { ...a };
    for (const k of ['x', 'y', 'z', 'cycle', 'move', 'walked']) p[k] = blend(a[k], b[k], at % 1);
    p.a = inflect(a.a, b.a, at % 1);
    if (a.action === b.action) p.stop = blend(a.stop, b.stop, at % 1);
    return p;
  }
  return { sample, stops, length: (frames.length - 1) / postalRate };
}
export function courier(w, actors, view) {
  const route = postalRoute(w, actors);
  const nora = castMember(actors[0], 3, 4),
    timo = castMember(actors[1], 1, 2);
  const stage = Object.create(w);
  timo.z = w.ground(timo.x, timo.y);
  const cast = [nora, timo];
  function present(state, delivery, dt) {
    stage.s = state;
    Object.assign(nora, { agile: 0, look: 0, jaw: 0, working: !!delivery.action }, delivery);
    pose(nora, stage, state);
    pose(timo, stage, state);
    view.neighbors(cast, dt);
  }
  function restore() {
    for (const actor of actors) pose(actor, w, w.s);
    view.neighbors(actors, 0);
  }
  return { present, restore, route };
}
