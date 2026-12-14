import { Vector3, Vector4, Quaternion, Euler } from './vendor/three/three.module.js';
const { floor, sin, cos, min, max, hypot, atan2, PI } = Math;
const tau = PI * 2;
const wrap = (t, period) => t - period * floor(t / period);
const sat = (t) => min(1, max(0, t));
const ease = (t) => sat(t) ** 2 * (3 - 2 * sat(t));
const passage = (s, a, b, c, d) => ease((s - a) / (b - a)) * ease((d - s) / (d - c));
export function timetable(line, time) {
  // Integral of a cosine acceleration ramp with a short station dwell.
  const phase = wrap(time, line.duration);
  const a = 5.45,
    r = 5.1,
    b = line.duration - 1.08;
  const cruise = line.length / (b - a - r);
  const ramp = (t) => 0.5 * t - ((0.5 * r) / PI) * sin((PI * t) / r);
  const d =
    phase < a
      ? 0
      : phase < a + r
        ? ramp(phase - a) * cruise
        : phase < b - r
          ? (phase - a - r * 0.5) * cruise
          : phase < b
            ? line.length - ramp(b - phase) * cruise
            : line.length;
  const speed = 0.5 * cruise * (1 - cos(PI * sat(min(phase - a, b - phase) / r)));
  return { d: line.station + d, speed, phase };
}

export function railPoint(line, d, out = new Vector3()) {
  const { points: p, length } = line;
  const n = p.length,
    u = wrap(d / length, 1) * n,
    i = floor(u),
    f = u - i;
  const a = p[(i + n - 1) % n],
    b = p[i % n],
    c = p[(i + 1) % n],
    h = p[(i + 2) % n];
  const f2 = f * f,
    f3 = f2 * f,
    A = f2 - (f + f3) * 0.5,
    B = 1 + 1.5 * f3 - 2.5 * f2,
    C = 0.5 * f + 2 * f2 - 1.5 * f3,
    D = (f3 - f2) * 0.5;
  return out.set(
    a[0] * A + b[0] * B + c[0] * C + h[0] * D,
    a[1] * A + b[1] * B + c[1] * C + h[1] * D,
    a[2] * A + b[2] * B + c[2] * C + h[2] * D,
  );
}

const v0 = new Vector3(),
  v1 = new Vector3(),
  v2 = new Vector3(),
  rot = new Euler();
export function carriage(line, d, base = 0.1, p = new Vector3(), q = new Quaternion()) {
  railPoint(line, d - base, v0);
  railPoint(line, d + base, v1);
  p.lerpVectors(v0, v1, 0.5);
  v1.sub(v0);
  const yaw = atan2(v1.y, v1.x),
    pitch = atan2(v1.z, hypot(v1.x, v1.y));
  q.setFromEuler(rot.set(0, -pitch, yaw, 'ZYX'));
  return { p, q, yaw, pitch };
}

export function railway(line, names, shaders, animated) {
  const key = (name) => {
    const id = 'Northbound / ' + name;
    animated.add(id);
    return names[id];
  };
  const head = (shaders.beacon = { value: new Vector4() }).value;
  const lights = (shaders.northbound = { value: line.trucks.map(() => new Vector4()) }).value;
  const trucks = line.trucks.map(([name, span, back, axles], index) => ({
    body: key(name),
    span,
    back,
    base: (axles.at(-1)[0] - axles[0][0]) * 0.5,
    wheels: axles.map(([x, turns], i) => ({
      x,
      turns,
      r: line.length / (turns * tau),
      m: key(name + ' axle ' + i),
    })),
    coupling: index ? key('Screw coupling ' + index) : null,
  }));
  const rods = [key('Valve gear -1'), key('Valve gear 1')];
  const forward = new Vector3(1, 0, 0),
    spindle = new Vector3(0, 1, 0),
    spin = new Quaternion();
  const a = new Vector3(),
    b = new Vector3();
  const attach = (o, x, src, y = 0, z = 0) =>
    o.set(x, y, z).applyQuaternion(src.quaternion).add(src.position);
  function link(part, length) {
    b.sub(a);
    part.position.copy(a);
    part.scale.x = b.length() / length;
    part.quaternion.setFromUnitVectors(forward, b.normalize());
  }
  return (s) => {
    const time = s.t + (s.offsets?.rail || 0);
    const { d, speed, phase } = timetable(line, time);
    for (let i = 0; i < trucks.length; i++) {
      const { body, span, back, base, wheels, coupling } = trucks[i];
      const u = d - back;
      const { yaw } = carriage(line, u, base, body.position, body.quaternion);
      lights[i].set(body.position.x, body.position.y, body.position.z, yaw);
      for (const wheel of wheels) {
        const { x, r, m, turns } = wheel;
        carriage(line, u + x, 0.098, m.position, m.quaternion);
        m.position.add(v2.set(0, 0, r - 0.002).applyQuaternion(m.quaternion));
        m.quaternion.multiply(spin.setFromAxisAngle(spindle, (u * turns * tau) / line.length));
      }
      if (!i) {
        attach(a, 1.399, body, 0, 1.702);
        head.set(a.x, a.y, a.z, yaw);
        for (let j = 0; j < rods.length; j++) {
          const side = j ? 1 : -1;
          for (let h = 0; h < 2; h++) attach(h ? b : a, 0.164, wheels[h].m, 0.557 * side);
          link(rods[j], 1);
        }
      } else {
        const last = trucks[i - 1];
        attach(a, span * 0.5, body);
        attach(b, -last.span * 0.5, last.body);
        link(coupling, 0.45);
      }
    }
    const p = trucks[0].body.position;
    s.express = { time, phase, d, speed, x: p.x, y: p.y, z: p.z };
  };
}

export function railJourney(line, t, look = 0, tilt = 0, steady = false, front = false) {
  const time = t + 3.68,
    { d, speed } = timetable(line, time);
  const u = d - line.trucks[2][2];
  const frame = front ? carriage(line, d, 0.855) : carriage(line, u, 1.037);
  const velocity = steady ? 0 : speed / 4.6;
  const swaying = velocity * (0.009 * cos(t * 8.15) + 0.014 * sin(t * 3.48));
  const vertical = 0.007 * velocity * (cos(u * 2.6) + 0.52 * cos(u * 5.173));
  const seat = front
    ? new Vector3(1.37, -0.211 + swaying, 1.984 + vertical)
    : new Vector3(0.032, 0.137 + swaying, 1.669 + vertical);
  seat.applyQuaternion(frame.q).add(frame.p);
  const opening = passage(u, 1.8, 11, 26, 37);
  const square = passage(u, 89, 108, 119, 124);
  const bridge = passage(u, 120, 128, 134, 144);
  const village = passage(u, 157, 166, 183, 196);
  const gallery = passage(u, 187, 190, 199, 206);
  const near = passage(u, 203, 212, 220, 226);
  const loft = passage(u, 31, 43, 82, 107);
  const azimuth =
    1.411 -
    0.411 * opening -
    0.237 * square +
    0.031 * bridge +
    0.111 * village -
    0.317 * gallery +
    0.213 * near +
    0.098 * cos(u * 0.099);
  const pan = front
    ? 0.037
    : steady
      ? 1.39
      : azimuth - 0.58 * (1 - ease((u - 2.27) / 5.36)) - 0.58 * ease((u - line.length + 4.4) / 6.58);
  const pitch = front
    ? -0.137 + frame.pitch
    : steady
      ? -0.068
      : -0.017 -
        0.091 * opening -
        0.159 * loft -
        0.126 * square -
        0.216 * village -
        0.151 * bridge +
        0.136 * gallery -
        0.033 * cos(u * 0.126);
  return {
    x: seat.x,
    y: seat.y,
    z: seat.z,
    yaw: PI * 0.5 - frame.yaw + pan + look,
    pitch: max(-1.154, min(1.128, pitch + tilt)),
    ride: {
      line: true,
      front,
      time,
      x: frame.p.x,
      y: frame.p.y,
      z: frame.p.z,
      a: frame.yaw,
      pitch: frame.pitch,
      bank: 0,
    },
  };
}
export const passageTime = 58.18;
