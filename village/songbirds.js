import { Euler, Quaternion, Vector3 } from './vendor/three/three.module.js';
const { sin, cos, hypot, min, max, abs, atan2, exp, PI, floor } = Math;
const sat = (x) => min(1, max(0, x));
const ease = (t) => sat(t) ** 2 * (3 - 2 * sat(t));
const cycle = (t, len) => t - len * floor(t / len);
const pulse = (t, a, b, c, d) => ease((t - a) / (b - a)) * (1 - ease((t - c) / (d - c)));
const arc = (a, b, u) => a + atan2(sin(b - a), cos(b - a)) * u;
const mix = (a, b, u) => a + (b - a) * u;
const hand = new Vector3(),
  palm = new Vector3(),
  shift = new Vector3(),
  roll = new Quaternion(),
  seat = new Quaternion(),
  euler = new Euler();
export const offeringTime = 6.9;
export const robinView = [1.29, -8.196, 1.911, 0.828, -0.139, 1.051, 34];
export function atFeeder(s, world) {
  if (!world.birds || s.room || s.hall || s.ride) return null;
  const [x, y, z] = world.birds.tray;
  const d = hypot(s.x - x, s.y - y);
  if (d > 3.32 || d < 0.328 || s.x > 1.977 || s.x < -0.257) return null;
  const look = cos(atan2(x - s.x, y - s.y) - s.yaw);
  if (look < 0.622 || s.pitch > 0.414 || s.pitch < -0.831) return null;
  return {
    a: { p: [x, y, z + 0.077], id: 'seeds' },
    d,
    active: d < 2.114 && look > 0.8 && abs(s.pitch - atan2(z + 0.077 - s.z, d)) < 0.471,
  };
}
export function beginOffering(s) {
  s.offering = { at: s.t, x: s.x, y: s.y, z: s.z, yaw: s.yaw, pitch: min(0.12, max(-0.596, s.pitch)) };
}
export function carry(s) {
  const o = s.offering;
  if (!o) return;
  if (s.t >= o.at + offeringTime || s.ride || s.hall || s.room || hypot(o.x - s.x, o.y - s.y) > 1.21) {
    delete s.offering;
    return;
  }
  if (
    (hypot(o.x - s.x, o.y - s.y) > 0.058 || cos(o.yaw - s.yaw) < 0.885 || abs(o.pitch - s.pitch) > 0.447) &&
    !o.leave
  )
    o.leave = s.t;
}
function extend(o, age) {
  const show = pulse(age, 0.047, 0.764, 5.854, 6.642);
  const d = 0.536 * cos(o.pitch) - 0.186 * (1 - show);
  const side = 0.01 + 0.106 * (1 - show) + 0.0041 * sin(age * 2.813);
  hand.set(
    o.x + d * sin(o.yaw) + side * cos(o.yaw),
    o.y + d * cos(o.yaw) - side * sin(o.yaw),
    o.z + 0.536 * sin(o.pitch) - 0.087 - 0.458 * (1 - show) + 0.0036 * sin(age * 3.1),
  );
  roll.setFromEuler(
    euler.set(
      -0.026 - 0.38 * (1 - show) + 0.018 * sin(age * 1.52),
      -0.061 + 0.036 * sin(age * 2.71),
      0.285 - o.yaw + 0.281 * (1 - show),
      'ZYX',
    ),
  );
  palm.set(0.024, -0.017, 0.0008).applyQuaternion(roll).add(hand);
  return show;
}
function pose(x, y, z, yaw, flight = 0, peck = 0) {
  return { x, y, z, yaw, air: flight, lean: 0, turn: 0, peck, beak: 0, rest: 0 };
}
function lane(t, tray, b) {
  const [x, y, z] = tray;
  const u = cycle(t, 31);
  const a = pose(x + 0.107, y - 0.006, z + 0.001, -2.768);
  const c = pose(x - 0.107, y + 0.028, z + 0.001, -0.718);
  const perch = b ? c : a;
  // Short sorties over open water. Both birds keep the lamp on their right.
  const first = b ? 4.2 : 13.6;
  const length = b ? 5.8 : 5.25;
  const f = (u - first) / length;
  if (f > 0 && f < 1) {
    const v = f * 2 * PI;
    const r = sin(PI * f);
    const speed = pulse(f, 0, 0.047, 0.954, 1);
    const k = sin(PI * f) ** 2;
    const x0 = perch.x;
    const w = b ? 4.187 : 5.191;
    const j = b ? 1 : -1;
    const a = sin(v);
    const m = cos(v);
    const dx = w * r * ease(r / 0.128) + 1.231 * k;
    const dy = j * (-1.833 * k + 0.934 * a - 0.423 * sin(3 * v) * r);
    const sx = w * 0.5 * cos(0.5 * v) + 0.6155 * a;
    const sy =
      j * (-0.9165 * a + 0.934 * m - 0.423 * (3 * cos(3 * v) * r + 0.5 * sin(3 * v) * cos(0.5 * v)));
    perch.x = x0 + dx;
    perch.y += dy;
    perch.z += r * ((b ? 0.86 : 1.518) + 0.483 * sin(2 * v) + 0.37 * sin(v + 0.6)) + 0.27 * ease(r / 0.068);
    perch.air = speed;
    perch.yaw = arc(perch.yaw, atan2(sy, sx), speed);
    perch.lean = -0.341 * cos(2 * v) * speed;
    perch.turn = -0.471 * sin(v) * speed;
  } else {
    const j = cycle(u + (b ? 1.236 : 0), 5.734);
    const hop = pulse(j, 3.98, 4.189, 4.956, 5.179);
    perch.z += 0.0294 * (sin(PI * sat((j - 3.98) / 0.209)) + sin(PI * sat((j - 4.956) / 0.223)));
    perch.x += hop * (b ? 0.028 : -0.052);
    perch.y += hop * (b ? -0.103 : 0.087);
    perch.yaw += hop * (b ? 1.371 : 0.776);
    perch.peck =
      pulse(j, 1.87, 2.036, 2.069, 2.24) +
      pulse(j, 2.298, 2.416, 2.45, 2.598) +
      pulse(j, 4.36, 4.488, 4.576, 4.75);
    perch.beak = pulse(j, 0.074, 0.14, 0.167, 0.252) + pulse(j, 0.281, 0.33, 0.36, 0.418);
  }
  return perch;
}
export function perchAt(t, tray, b, offer) {
  const p = lane(t, tray, b);
  if (!offer || b) return p;
  const u = offer.age;
  const f = pulse(u, 0.651, 1.478, 5.036, 6.104);
  if (f <= 0) return p;
  const onHand = pulse(u, 1.402, 1.579, 4.998, 5.123);
  const rise = sin(f * PI);
  const swoop = u < 3.1 ? 0.094 : 0.127;
  const first = offer.yaw;
  const approach = atan2(palm.y - p.y, palm.x - p.x);
  const toward = u < 3.1 ? approach : approach + PI;
  const heading = arc(toward, 2.346 - first + 0.285, onHand);
  const normal = rise * swoop * (u < 3.1 ? -0.716 : 0.83);
  p.yaw = arc(p.yaw, heading, pulse(u, 0.637, 0.789, 5.977, 6.149));
  p.x = mix(p.x, palm.x, f) + cos(first) * normal;
  p.y = mix(p.y, palm.y, f) - sin(first) * normal;
  p.z = mix(p.z, palm.z, f) + rise * swoop;
  p.lean = mix(p.lean, u < 3.1 ? 0.357 : -0.46, rise);
  p.turn = rise * 0.338;
  p.air = max(p.air * (1 - f), pulse(u, 0.631, 0.818, 1.372, 1.567) + pulse(u, 4.974, 5.119, 5.98, 6.147));
  p.peck *= 1 - f;
  p.peck +=
    pulse(u, 2.096, 2.268, 2.331, 2.472) +
    pulse(u, 2.547, 2.707, 2.753, 2.898) +
    pulse(u, 4.07, 4.244, 4.282, 4.443);
  p.beak =
    pulse(u, 3.125, 3.19, 3.275, 3.324) +
    pulse(u, 3.349, 3.412, 3.461, 3.513) +
    pulse(u, 3.576, 3.631, 3.648, 3.757);
  p.rest = onHand;
  p.yaw += onHand * (0.626 - 0.698 * p.peck);
  return p;
}
export function songbirds(world, names, channels) {
  if (!world.birds) return () => {};
  const tray = world.birds.tray;
  const mitten = names.Offering;
  channels.add(mitten.name);
  const models = ['Robin / ', 'Tit / '].map((prefix, id) => {
    const group = {};
    const bird = id === 1;
    const scale = bird ? 0.873 : 1.142;
    for (const field of ['Breast', 'Crown', 'Iris', 'Tail', 'Left', 'Right', 'Port', 'Starboard', 'Call']) {
      const obj = names[prefix + field];
      group[field] = obj;
      channels.add(obj.name);
    }
    const chest = group.Breast,
      head = group.Crown;
    function face(obj, ref, dx, dy, dz, angle, sz = scale) {
      obj.position.set(dx, dy, dz).multiplyScalar(scale).applyQuaternion(ref.quaternion).add(ref.position);
      obj.quaternion.setFromEuler(angle).premultiply(ref.quaternion);
      obj.scale.setScalar(sz);
    }
    return (t, o) => {
      const p = perchAt(t, tray, bird, o);
      const beat = t + (bird ? 0.857 : 0);
      const air = p.air;
      const pick = p.peck;
      const sweep = 2 * PI * beat * (bird ? 9.27 : 8.174) + 0.68 * sin(beat * 9.382);
      const flex = sin(sweep);
      const stroke = air * (0.343 + 1.083 * flex);
      const lean =
        p.lean + 0.014 * cos(beat * 4.64) + 0.754 * pick - 0.267 * air - 0.077 * p.rest * (1 - pick);
      const bob = 0.00116 * sin(beat * 5.7) - 0.0123 * pick + 0.004 * flex * air;
      seat.setFromEuler(euler.set(p.turn, lean, p.yaw, 'ZYX'));
      chest.quaternion.copy(seat);
      shift.set(0, 0, 0.042).multiplyScalar(scale).applyQuaternion(seat);
      chest.position.set(p.x - shift.x, p.y - shift.y, p.z + 0.042 * scale - shift.z + bob);
      chest.scale.setScalar(scale);
      const saccade =
        0.411 * Math.tanh(5 * sin(5.68 * beat)) +
        0.123 * sin(beat * 2.82) +
        0.181 * Math.tanh(5.18 * cos(3.07 * beat));
      const listen = (1 - pick) * (1 - air);
      const nod = 0.104 * cos(6.78 * beat) * listen;
      const look = listen * (saccade * 0.76 + 0.921 * p.rest + 0.274 * (1 - p.rest) * (bird ? -1 : 1));
      const tilt = listen * (0.112 * sin(3.242 * beat) - 0.152 * Math.tanh(4 * cos(2.31 * beat)));
      face(
        head,
        chest,
        0.0395,
        0.0,
        0.1013,
        nAngle(tilt, nod + 0.075 * p.rest + 0.749 * pick + 0.233 * air, look),
      );
      face(group.Iris, head, 0, 0, 0, nAngle());
      group.Iris.scale.z *= 1 - 0.961 * pulse(cycle(beat, 3.791), 1.199, 1.243, 1.282, 1.354);
      face(group.Call, head, 0, 0, 0, nAngle());
      group.Call.quaternion.multiply(rollForJaw.setFromAxisAngle(jawAxis, 0.164 * p.beak + 0.052 * pick));
      face(
        group.Tail,
        chest,
        -0.047,
        0,
        0.077,
        nAngle(
          0.164 * sin(beat * 1.82),
          -0.077 +
            0.107 * cos(beat * 3.78) +
            0.17 * air +
            0.204 * pulse(cycle(beat, 2.34), 0.122, 0.38, 0.48, 0.781),
          0.056 * cos(4.5 * beat),
        ),
      );
      for (const side of [-1, 1]) {
        const wing = group[side > 0 ? 'Left' : 'Right'];
        face(
          wing,
          chest,
          0.014,
          side * 0.031,
          0.074,
          nAngle(
            side * stroke,
            air * (-0.184 + 0.247 * cos(sweep)),
            -side * (0.04 + air * (1.412 + 0.074 * cos(sweep))),
            'XYZ',
          ),
        );
        wing.scale.set(scale * (1 + 0.096 * air), scale * (1 + air), scale * (1 + air * 0.357));
        const foot = group[side > 0 ? 'Port' : 'Starboard'];
        foot.quaternion.setFromEuler(nAngle(p.turn, 0.993 * air, p.yaw));
        foot.position.set(
          p.x - 0.00346 * cos(p.yaw) * scale,
          p.y - 0.00346 * sin(p.yaw) * scale,
          p.z + 0.042 * scale,
        );
        shift
          .set(0.0, 0.0117 * side, 0)
          .multiplyScalar(scale)
          .applyAxisAngle(vertical, p.yaw);
        foot.position.add(shift);
        foot.scale.set(scale, scale, scale * (1 - 0.083 * air));
      }
    };
  });
  const vertical = new Vector3(0, 0, 1),
    jawAxis = new Vector3(0, 1, 0),
    rollForJaw = new Quaternion();
  function nAngle(x = 0, y = 0, z = 0, order = 'ZYX') {
    return euler.set(x, y, z, order);
  }
  return (state) => {
    const t = state.t + (state.offsets?.robin || 0);
    const offer = state.offering;
    mitten.visible = false;
    let active = null;
    if (offer && !state.room && !state.hall && !state.ride) {
      const age =
        offer.leave !== undefined
          ? max(state.t - offer.at, 5.02 + (state.t - offer.leave) * 2.65)
          : state.t - offer.at;
      if (age >= 0 && age < offeringTime) {
        active = { ...offer, age };
        const v = extend(offer, age);
        mitten.visible = v > 0.002;
        mitten.position.copy(hand);
        mitten.quaternion.copy(roll);
      }
    }
    for (const fly of models) fly(t, active);
  };
}
