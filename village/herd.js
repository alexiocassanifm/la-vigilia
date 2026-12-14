import { CatmullRomCurve3, Euler, Quaternion, Vector3, Vector4 } from './vendor/three/three.module.js';

const { sin, cos, abs, atan2, PI, hypot, floor, sqrt, min, max } = Math;
const period = 62,
  tau = 2 * PI;
const wrap = (t, span = 1) => t - span * floor(t / span);
const sat = (x) => max(0, min(1, x));
const smooth = (t) => sat(t) ** 2 * (3 - 2 * sat(t));
const hold = (t, a, b, c, d) => smooth((t - a) / (b - a)) * smooth((d - t) / (d - c));
export const pair = ['Cinnamon', 'Frost'];

const bridge = [
  [9.42, 8.48],
  [9.94, 7.53],
  [11.52, 7.46],
  [13.31, 7.83],
  [15.89, 7.73],
  [18.83, 6.99],
  [18.88, 5.08],
  [17.61, 2.52],
  [17.406, -1.62],
  [17.14, -4.01],
  [17.12, -8.51],
  [17.12, -13.22],
  [17.39, -14.946],
  [18.337, -16.03],
  [18.58, -16.94],
  [17.69, -17.644],
  [16.51, -17.329],
  [16.008, -16.139],
  [16.63, -14.711],
  [16.82, -12.1],
  [16.891, -7.41],
  [16.917, -3.76],
  [17.511, -1.13],
  [17.487, 1.96],
  [16.935, 3.719],
  [18.166, 4.472],
  [19.197, 5.882],
  [18.697, 7.81],
  [16.61, 8.202],
  [14.12, 8.05],
  [12.003, 8.931],
  [10.23, 9.42],
].map(([x, y]) => new Vector3(x, y, 0));
const trail = new CatmullRomCurve3(bridge, true, 'centripetal');
trail.arcLengthDivisions = bridge.length * 42;
const arc = trail.getLengths();
const half = arc[14 * 42],
  length = arc.at(-1);
const ap = new Vector3(),
  bp = new Vector3(),
  before = new Vector3(),
  after = new Vector3();
function place(d, position, i) {
  const u = wrap(d, length) / length;
  trail.getPointAt(u, position);
  trail.getPointAt(wrap((d + 0.721) / length), after);
  trail.getPointAt(wrap((d - 0.721) / length), before);
  const a = atan2(after.x - before.x, before.y - after.y);
  if (i) {
    const shift = 0.193 * sin(2 * tau * u) + 0.088 * cos(6 * tau * u);
    position.x += cos(a) * shift;
    position.y += sin(a) * shift;
  }
  return a;
}
function depart(t, span) {
  t = max(0, min(t, span));
  const lead = 1.383;
  return (
    (t < lead
      ? (0.5 * t * t) / lead
      : t > span - lead
        ? span - lead - (0.5 * (span - t) ** 2) / lead
        : t - lead * 0.5) /
    (span - lead)
  );
}
function metre(time, i) {
  const t = wrap(time - 0.528 * i, period);
  const s =
    t < 31 ? half * depart(t - 5.189, 31 - 5.189) : half + (length - half) * depart(t - 35.28, 62 - 35.28);
  return s - i * (1.757 + 0.169 * sin((s / length) * tau * 5));
}
export function crossingAt(time, i = 0) {
  const d = metre(time, i);
  const yaw = place(d, ap, i);
  const speed = wrap(metre(time + 0.025, i) - metre(time - 0.025, i) + length * 0.5, length) - length * 0.5;
  return { x: ap.x, y: ap.y, yaw, d, speed: speed / 0.05, size: i ? 0.682 : 1.04 };
}

const down = new Vector3(0, 0, -1),
  torso = new Vector3(),
  socket = new Vector3(),
  elbow = new Vector3(),
  joint = new Vector3(),
  ankle = new Vector3(),
  bend = new Vector3(),
  reach = new Vector3(),
  direction = new Vector3();
const spine = new Quaternion(),
  flex = new Quaternion(),
  euler = new Euler();
const locate = (p, q, origin, scale, x, y, z) =>
  p.set(x, y, z).multiplyScalar(scale).applyQuaternion(q).add(origin);

function align(obj, start, end, scale, dist, yaw) {
  obj.position.copy(start);
  direction.subVectors(end, start);
  obj.scale.set(scale, scale, direction.length() / dist);
  obj.quaternion.setFromUnitVectors(down, direction.normalize());
  flex.setFromAxisAngle(down, -yaw);
  obj.quaternion.multiply(flex);
}

// Sample the path at the middle of stance, not at the current shoulder.
// That fixes a planted hoof in the snow while the body passes over it.
function imprint(t, i, x, y, v) {
  const angle = place(metre(t, i), v, i);
  v.x += x * cos(angle) - y * sin(angle);
  v.y += x * sin(angle) + y * cos(angle);
  return angle;
}

const stride = [62 / 71, 62 / 103];
function footfall(foot, track, stopped, i, origin, scale, ground, contact) {
  const { side: s, rear, hoof } = foot;
  const x = s * (rear ? 0.143 : 0.159),
    y = rear ? 0.446 : -0.406;
  const cycle = stride[i],
    phase = wrap(track / cycle + (s < 0 ? 0.5 : 0) + (rear ? 0.206 : 0) + i * 0.45);
  const at = track + (0.315 - phase) * cycle;
  const step = sat((phase - 0.63) / 0.37);
  const q = smooth(step);
  const from = imprint(at, i, scale * x, scale * y, ap);
  const to = imprint(at + cycle, i, scale * x, scale * y, bp);
  const span = ap.distanceTo(bp) / scale;
  const apex = min(1, span * 1.41) * sin(PI * step) ** 1.384 * (1 - stopped);
  const heading = from + q * atan2(sin(to - from), cos(to - from));
  ankle.lerpVectors(ap, bp, q);
  const floorZ = ground(ankle.x, ankle.y);
  ankle.z = floorZ + scale * (0.079 + apex * (rear ? 0.166 : 0.127));
  foot.lift = apex;
  const landing = foot.landing;
  // The toe is centred 35 mm ahead of the fetlock in its local rest pose.
  // Keep the strike point fixed while the leg pivots through stance.
  landing.at = track - phase * cycle;
  landing.age = phase * cycle;
  landing.x = ankle.x + sin(heading) * 0.035 * scale;
  landing.y = ankle.y - cos(heading) * 0.035 * scale;
  landing.z = floorZ;
  landing.yaw = heading;
  landing.size = scale;
  landing.planted = phase < 0.63 && span > 0.155 && stopped < 0.68;
  contact.set(ankle.x, ankle.y, floorZ, apex);
  hoof.position.copy(ankle);
  hoof.rotation.set(apex * (0.287 + 0.329 * sin(tau * step)), 0, heading, 'ZYX');
  hoof.scale.setScalar(scale);
  locate(socket, spine, origin, scale, x, y + (rear ? 0.003 : 0.042), rear ? 0.058 : 0.023);
  reach.subVectors(ankle, socket);
  const reachZ = sqrt(max(0, (scale * (rear ? 1.054 : 0.945)) ** 2 - reach.x ** 2 - reach.y ** 2));
  foot.drop = max(0, -reach.z - reachZ);
}
function leg(foot, origin, scale, yaw) {
  const { side: s, rear, upper, lower, cannon, hoof } = foot;
  const x = s * (rear ? 0.143 : 0.159),
    y = rear ? 0.446 : -0.406;
  const apex = foot.lift;
  ankle.copy(hoof.position);
  locate(socket, spine, origin, scale, x, y + (rear ? 0.003 : 0.042), rear ? 0.058 : 0.023);
  reach.subVectors(ankle, socket);
  const foreBack = (-sin(yaw) * reach.x + cos(yaw) * reach.y) / scale;
  const sideways = (cos(yaw) * reach.x + sin(yaw) * reach.y) / scale;
  const size = rear ? 0.36 : 0.309,
    len1 = rear ? 0.354 : 0.319,
    len2 = rear ? 0.338 : 0.303;
  const dy = max(
    -size * 0.84,
    min(size * 0.84, (rear ? -0.178 : 0.151) + 0.422 * foreBack - (rear ? 0.048 : 0.063) * apex),
  );
  const dx = sideways * 0.39;
  locate(elbow, spine, socket, scale, dx, dy, -sqrt(max(0.024, size ** 2 - dy * dy - dx * dx)));
  // Project the elbow onto the feasible cone before solving the carpus.
  // The straightest reach happens as the far hoof touches the bridge crest.
  const span3 = reach.length() / scale;
  reach.normalize();
  const limit = (len1 + len2) * 0.987;
  const arc = min(size, (span3 * span3 + size * size - limit * limit) / (2 * span3));
  direction.subVectors(elbow, socket);
  if (direction.dot(reach) < scale * arc) {
    direction.addScaledVector(reach, -direction.dot(reach)).normalize();
    elbow
      .copy(socket)
      .addScaledVector(reach, scale * arc)
      .addScaledVector(direction, scale * sqrt(max(0, size * size - arc * arc)));
  }
  reach.subVectors(ankle, elbow);
  const d = max(0.001, reach.length() / scale);
  reach.normalize();
  const a = min(len1, (d * d + len1 * len1 - len2 * len2) / (2 * d));
  const h = sqrt(max(0, len1 ** 2 - a * a));
  bend.set(-sin(yaw), cos(yaw), 0.0);
  bend.addScaledVector(reach, -reach.dot(bend)).normalize();
  joint
    .copy(elbow)
    .addScaledVector(reach, scale * (d > len1 + len2 ? (d * len1) / (len1 + len2) : a))
    .addScaledVector(bend, (rear ? 1 : -1) * scale * h);
  align(upper, socket, elbow, scale, size, yaw);
  align(lower, elbow, joint, scale, len1, yaw);
  align(cannon, joint, ankle, scale, len2, yaw);
}

export function bells(names, shaders, ground, articulated) {
  const shadows = (shaders.herdPosition = { value: [new Vector4(), new Vector4()] }).value;
  const contacts = (shaders.hooves = { value: Array.from({ length: 8 }, () => new Vector4()) }).value;
  const carrot = names['Crossing / Carrot'];
  articulated.add(carrot.name);
  const once = () => ({
    body: new Vector3(),
    tip: new Vector3(),
    nose: new Vector3(),
    strike: [0, 0, 0, 0],
  });
  const field = [once(), once()];
  const rigs = pair.map((name) => {
    function part(id) {
      const key = name + ' / ' + id;
      articulated.add(key);
      return names[key];
    }
    const legs = [];
    for (const side of [-1, 1])
      for (const rear of [false, true]) {
        const suffix = (rear ? ' hind ' : ' fore ') + side;
        legs.push({
          side,
          rear,
          landing: {},
          upper: part('Haunch' + suffix),
          lower: part('Shank' + suffix),
          cannon: part('Cannon' + suffix),
          hoof: part('Hoof' + suffix),
        });
      }
    return {
      name,
      body: part('Body'),
      neck: part('Neck'),
      head: part('Head'),
      tail: part('Tail'),
      bell: part('Bell'),
      eyes: part('Eyes'),
      ears: [part('Ear -1'), part('Ear 1')],
      legs,
    };
  });
  for (let i = 0; i < rigs.length; i++) field[i].prints = rigs[i].legs.map((l) => l.landing);
  return function pose(s) {
    const t = s.t;
    s.grazers = field;
    carrot.visible = false;
    carrot.position.set(0, 0, -12);
    const track = t + (s.offsets?.crossing || 0);
    for (let i = 0; i < rigs.length; i++) {
      const { x, y, yaw, size, speed } = crossingAt(track, i);
      const { body, neck, head, tail, bell, eyes, ears, legs } = rigs[i];
      const time = t * (i ? 1.157 : 1) + i * 2.761;
      const stopped = s.yielding || 0;
      const moving = sat(speed * 0.91) * (1 - stopped);
      const cycle = tau * (track / stride[i] + i * 0.45);
      const bob = (0.018 * sin(2 * cycle + 0.657) + 0.003 * cos(cycle)) * moving;
      const roll = 0.036 * cos(cycle) * moving + 0.008 * cos(1.71 * time);
      const rise = 0.0071 * sin(3.716 * time) + bob;
      const v = 0.431 * size;
      const z = ground(x, y);
      const f = ground(x + v * sin(yaw), y - v * cos(yaw));
      const b = ground(x - v * sin(yaw), y + v * cos(yaw));
      const slope = atan2(b - f, 2 * v);
      spine.setFromEuler(euler.set(slope + 0.017 * moving * sin(cycle * 2), roll, yaw, 'ZYX'));
      torso.set(x, y, (f + b + 0.41 * z) / 2.41 + size * (0.894 + rise));
      shadows[i].set(x, y, z, yaw);
      body.position.copy(torso);
      body.quaternion.copy(spine);
      body.scale.set(size * (1 + 0.012 * cos(time * 2.749)), size, size * (1 + 0.014 * sin(time * 2.671)));
      for (let j = 0; j < 4; j++)
        footfall(legs[j], track, stopped, i, torso, size, ground, contacts[i * 4 + j]);

      const settle = max(...legs.map((l) => l.drop));
      torso.z -= min(0.115 * size, settle);
      body.position.copy(torso);
      for (const limb of legs) leg(limb, torso, size, yaw);
      locate(tail.position, spine, torso, size, 0, 0.556, 0.142);
      tail.quaternion.copy(spine);
      tail.rotateX(-0.576 + 0.158 * cos(cycle * 2) * moving + 0.151 * sin(time * 4.333));
      tail.rotateZ(
        0.18 * sin(cycle) + 0.374 * sin(19 * time) * Math.pow(0.5 + 0.5 * sin(time * 1.013), 19),
      );
      tail.scale.setScalar(size);
      const dx = s.x - x,
        dy = s.y - y;
      const dist = hypot(dx, dy),
        delta = atan2(dx, -dy) - yaw;
      const phi = atan2(sin(delta), cos(delta));
      const interest =
        (1 - smooth((dist - 0.96) / 4.21)) *
        (1 - smooth((abs(phi) - 1.51) / 1.23)) *
        (s.welcome || s.hall || s.ride || s.room ? 0 : 1);
      const rest = wrap(track - 30.963 * i, period);
      const feed = s.treat?.i === i ? t - s.treat.at : -1;
      const hello = hold(feed, 0.013, 0.689, 2.284, 3.8);
      const graze = hold(rest, 0.49, 1.638, 2.919, 4.381) * (1 - interest) * (1 - hello) * (1 - moving);
      const chew = 0.5 + 0.5 * cos(time * 13.065);
      const bite = graze * 0.031 * chew + hello * (0.023 + 0.042 * chew);
      const look =
        (max(-0.979, min(0.979, phi)) * interest + 0.139 * sin(time * 1.609) + 0.064 * cos(time * 2.418)) *
        (1 - graze * 0.8);
      const nod = 0.057 * sin(time * 2.46) + 0.026 * sin(2 * cycle - 0.746) * moving;
      const inclination = 1.041 - 1.855 * graze + nod - 0.247 * hello - bite;
      locate(neck.position, spine, torso, size, 0, -0.418, 0.113);
      neck.quaternion.copy(spine);
      neck.rotateZ(0.414 * look);
      neck.rotateX(-inclination);
      neck.scale.set(size, size * (1 + 0.129 * graze + 0.083 * hello), size);
      locate(
        bell.position,
        neck.quaternion,
        neck.position,
        size,
        0,
        (-0.359 * neck.scale.y) / size,
        -0.188,
      );
      bell.rotation.set(
        -0.124 + 0.287 * moving * cos(cycle * 2) + 0.113 * sin(time * 4.113),
        0.226 * moving * sin(cycle),
        yaw + look * 0.414,
        'ZYX',
      );
      bell.scale.setScalar(size);
      locate(head.position, neck.quaternion, neck.position, size, 0, (-0.554 * neck.scale.y) / size, 0.018);
      head.quaternion.copy(spine);
      head.rotateZ(look);
      head.rotateX(0.013 - 0.808 * nod + 0.694 * graze + 0.191 * hello + bite * 1.37);
      head.rotateY(0.036 * sin(time * 2.8) + 0.065 * hello);
      const hs = size * (i ? 1.148 : 1.04);
      head.scale.setScalar(hs);
      const loc = field[i];
      loc.body.copy(body.position);
      loc.speed = moving;
      locate(loc.nose, head.quaternion, head.position, hs, 0, -0.34, -0.103);
      locate(loc.tip, spine, body.position, size, 0, 0.392, 0);
      for (let j = 0; j < 4; j++) loc.strike[j] = legs[j].lift;
      if (feed > 0 && feed < 2.591) {
        const lift = smooth(feed / 0.682),
          munch =
            0.343 * smooth((feed - 0.941) / 0.113) +
            0.26 * smooth((feed - 1.383) / 0.127) +
            0.365 * smooth((feed - 1.883) / 0.121);
        carrot.visible = true;
        const progress = smooth((2.591 - feed) / 0.436) * smooth(feed / 0.281);
        locate(
          carrot.position,
          head.quaternion,
          head.position,
          hs,
          0,
          -0.304 + 0.184 * munch,
          -0.162 + 0.007 * chew,
        );
        const start = s.treat.from;
        if (start) carrot.position.lerp(direction.fromArray(start), 1 - lift);
        carrot.position.z += 0.061 * sin(PI * lift);
        carrot.quaternion.copy(head.quaternion);
        carrot.rotateX(0.219 + 0.118 * sin(PI * lift) + 0.219 * munch);
        carrot.rotateZ(-0.623 - 0.057 * chew);
        carrot.scale.setScalar(progress * 1.082);
      }
      const blink = 1 - 0.986 * Math.pow(0.5 + 0.5 * sin(time * 1.638 + 0.791), 437);
      locate(eyes.position, head.quaternion, head.position, hs, 0, 0, 0.015);
      eyes.quaternion.copy(head.quaternion);
      eyes.scale.set(hs, hs, hs * blink);
      for (let k = 0; k < 2; k++) {
        const side = k ? 1 : -1,
          ear = ears[k];
        const twitch = sin(21.981 * time) * Math.pow(0.5 + 0.5 * cos(time * 1.537 + k * 1.931), 17);
        locate(ear.position, head.quaternion, head.position, hs, 0.108 * side, 0.06, 0.053);
        ear.quaternion.copy(head.quaternion);
        ear.rotateZ(0.198 * side + 0.156 * twitch + 0.145 * look);
        ear.rotateY(side * (1.093 - 0.226 * interest + 0.056 * sin(time * 4.21) + 0.173 * twitch));
        ear.rotateX(0.249 * twitch + 0.341 * graze - 0.126);
        ear.scale.setScalar(hs);
      }
    }
  };
}

// Ease both travellers to a stop before a pedestrian, and keep a lane open
// on the opposite side of the footbridge. All times are on the village clock.
export function makeWay(w, dt) {
  const s = w.s;
  const nearby = !s.ride && !s.hall && !s.room && !s.welcome && s.x > 5.3;
  const active = s.treat && s.t - s.treat.at >= 0 && s.t - s.treat.at < 3.96;
  if (s.treat && !active) delete s.treat;
  let hold = active ? 1 : 0;
  if (nearby) {
    for (let i = 0; i < 2; ++i) {
      const { x, y, yaw, size } = crossingAt(s.t + (s.offsets?.crossing || 0), i);
      const dx = s.x - x,
        dy = s.y - y;
      const front = dx * sin(yaw) - dy * cos(yaw),
        side = abs(dx * cos(yaw) + dy * sin(yaw));
      if (front > 0 && side < 1.38) {
        const ease = 1 - smooth((front - size * 2.347) / 1.462);
        hold = max(hold, min(1, ease * 1.04) * (1 - smooth((side - 1.071) / 0.309)));
      }
    }
  }
  s.yielding = hold + ((s.yielding || 0) - hold) * Math.exp(-dt * (hold > 0.3 ? 8 : 3));
  if (s.yielding < 0.001) s.yielding = 0;
  if (s.yielding > 0.999) s.yielding = 1;
  if (!s.yielding && !nearby) return;
  s.offsets ??= {};
  s.offsets.crossing = (s.offsets.crossing || 0) - dt * s.yielding;
  if (!nearby || !s.grazers) return;
  for (let i = 0; i < 2; i++) {
    const { body, tip, nose } = s.grazers[i];
    for (const obj of [tip, body, nose]) {
      const dx = s.x - obj.x,
        dy = s.y - obj.y;
      const r = i === 0 ? (obj === nose ? 0.487 : 0.704) : obj === nose ? 0.401 : 0.567;
      const d = hypot(dx, dy);
      if (d < r && d > 0.001) {
        const amount = min(0.21, r - d) / d;
        [s.x, s.y] = w.resolve(s.x + dx * amount, s.y + dy * amount);
      }
    }
  }
}
export function approachPair(s) {
  if (!s.grazers || s.x < 5.3 || s.hall || s.room || s.ride) return null;
  let winner;
  for (const [i, { nose, body }] of s.grazers.entries()) {
    const dx = nose.x - s.x,
      dy = nose.y - s.y;
    const d = hypot(dx, dy);
    if (d > 2.65 || d < 0.21) continue;
    const azimuth = cos(atan2(dx, dy) - s.yaw);
    const altitude = cos(atan2(nose.z - s.z, d) - s.pitch);
    if (azimuth < 0.729 || altitude < 0.694) continue;
    if (hypot(body.x - s.x, body.y - s.y) < d - 0.197) continue;
    const score = d * 0.14 - azimuth * altitude;
    if (!winner || score < winner.score)
      winner = { a: { id: 'carrot', p: nose.toArray() }, i, d, active: true, score };
  }
  return winner;
}
