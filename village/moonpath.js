import { Vector3 as V, Matrix4, Quaternion, Group } from './vendor/three/three.module.js';

const { sin, cos, hypot, atan2, PI, min, max, abs } = Math;
const clip = (x) => min(1, max(0, x));
const smooth = (t) => clip(t) ** 2 * (3 - 2 * clip(t));
const blend = (a, b, t) => a + (b - a) * t;
const moon = new V(0.493, 0.949, 0.461).normalize();
const right = new V(moon.y, -moon.x, 0).normalize();
const north = new V().crossVectors(right, moon);
export const moonYaw = atan2(moon.x, moon.y),
  moonPitch = atan2(moon.z, hypot(moon.x, moon.y));
export const moonSeat = [1.77, 1.11, 1.689];
export const crossingTime = 6.9;
export const lastStar = 16.48;
const vt = new V(),
  vq = new V();
const heading = new V(),
  across = new V(),
  vertical = new V(),
  basis = new Matrix4();
const tilt = new Quaternion();
export function route(t, offset = 0, out = new V()) {
  const a = t - crossingTime;
  const up = max(0, a - 1.819);
  const x = 6.67 * a + 0.014 * a * a * a + up * up * 0.613;
  const y = 72.161 - 2.03 * a + 0.279 * a * a + up * up * 2.114;
  const z = 0.167 * a + 0.127 * a * a + 0.039 * up * up * up + 0.431 * sin(0.98 * a);
  out.copy(moon).multiplyScalar(y).addScaledVector(right, x).addScaledVector(north, z);
  if (offset !== 0) {
    // Offset along the arc by metres, keeping the team together during the turn.
    const vx = 6.67 + 0.042 * a * a + up * 1.226,
      vy = -2.03 + 0.558 * a + up * 4.228;
    const vz = 0.167 + 0.254 * a + 0.117 * up * up + 0.42238 * cos(0.98 * a);
    const speed = hypot(vx, vy, vz);
    const advance = offset / speed;
    const mid = a + 0.5 * advance;
    const r = max(0, mid - 1.819);
    const dx = 6.67 + 0.042 * mid * mid + 1.226 * r;
    const dy = -2.03 + 0.558 * mid + 4.228 * r;
    const dz = 0.167 + 0.254 * mid + 0.117 * r * r + 0.42238 * cos(0.98 * mid);
    const g = offset / hypot(dx, dy, dz);
    out
      .addScaledVector(right, dx * g)
      .addScaledVector(moon, dy * g)
      .addScaledVector(north, dz * g);
  }
  return out;
}
export function starlight(t) {
  return smooth((t - 0.86) / 2.968) * smooth((lastStar - t) / 3.521);
}
export function evening(t) {
  return smooth((t - 1.899) / 2.447) * smooth((14.31 - t) / 2.172);
}
export function theatre(t, startYaw, startPitch, aspect = 16 / 9, steady = false) {
  const u = smooth((t - 0.458) / 3.426) * smooth((lastStar - t) / 3.374);
  const ratio = aspect < 1 ? 77 : 61;
  const v = route(t);
  const yaw = atan2(v.x, v.y);
  const pitch = atan2(v.z, hypot(v.x, v.y));
  // Let the first pair drift into the frame before tracking the turn.
  const pan = 0.211 + 0.614 * smooth((t - 6.522) / 2.232) + 0.161 * smooth((t - 9.076) / 2.718);
  let azimuth = moonYaw + (yaw - moonYaw) * pan;
  let elevation = moonPitch + (pitch - moonPitch) * (0.31 + 0.59 * smooth((t - 7.141) / 4.058));
  azimuth += 0.006 * sin(1.11 * (t - crossingTime));
  elevation += 0.017 - 0.021 * smooth((t - 4) / 2.14) + 0.058 * smooth((t - 8.173) / 3.027);
  const tight = smooth((t - 2.187) / 4.047) * smooth((13.874 - t) / 5.597);
  const wide = aspect < 1 ? 54 : 41;
  const zoom = max(10.92, (Math.atan(0.158 / max(0.21, aspect)) * 360) / PI);
  const lens = blend(wide, zoom, tight);
  if (steady) return { yaw: moonYaw + 0.031, pitch: moonPitch + 0.054, fov: aspect < 1 ? 49 : 29 };
  return {
    yaw: startYaw + atan2(sin(azimuth - startYaw), cos(azimuth - startYaw)) * u,
    pitch: blend(startPitch, elevation, u),
    fov: blend(ratio, lens, u),
  };
}
export function beginFlight(s) {
  s.midnight = { at: s.t, home: [...moonSeat], yaw: s.yaw, pitch: s.pitch, track: true };
}
export function follow(s, aspect, steady) {
  const cue = s.midnight;
  if (!cue) return;
  const t = s.t - cue.at;
  if (steady && t < 0.39) return;
  if (cue.track) {
    Object.assign(s, theatre(t, cue.yaw, cue.pitch, aspect, steady));
    if (t > lastStar) {
      s.yaw = cue.yaw;
      s.pitch = cue.pitch;
      delete s.fov;
      delete s.midnight;
    }
  } else {
    if (cue.free != null && !s.hall && !s.room && !s.ride) {
      const x = steady ? 1 : smooth((s.t - cue.free) / 0.589);
      if (x >= 1) {
        delete cue.free;
        delete s.fov;
      } else s.fov = blend(cue.lens, aspect < 1 ? 77 : 61, x);
    }
    if (t > lastStar) delete s.midnight;
  }
}
export function freeCamera(s) {
  const cue = s.midnight;
  if (!cue?.track) return;
  cue.track = false;
  cue.free = s.t;
  cue.lens = s.fov || 61;
}

function frame(time, distance, p, q, origin, roll = 0) {
  route(time, distance, p).add(origin);
  route(time, distance + 0.062, heading);
  route(time, distance - 0.062, vt);
  heading.sub(vt).normalize();
  across.set(-heading.y, heading.x, 0).normalize();
  vertical.crossVectors(heading, across);
  q.setFromRotationMatrix(basis.makeBasis(heading, across, vertical));
  if (roll) q.multiply(tilt.set(sin(roll * 0.5), 0, 0, cos(roll * 0.5)));
}
function child(dest, src, x, y, z, k = 1) {
  dest.position.set(x, y, z).applyQuaternion(src.quaternion).add(src.position);
  dest.quaternion.copy(src.quaternion);
  dest.scale.setScalar(k);
}
function rig() {
  const parts = {};
  const item = (k) => (parts[k] = new Group());
  const legs = [];
  for (const a of [-1, 1])
    for (const rear of [false, true]) {
      const tag = (rear ? ' hind ' : ' fore ') + a;
      legs.push({
        a,
        rear,
        upper: item('Haunch' + tag),
        middle: item('Shank' + tag),
        lower: item('Cannon' + tag),
        hoof: item('Hoof' + tag),
      });
    }
  return {
    parts,
    legs,
    body: item('Body'),
    neck: item('Neck'),
    bell: item('Bell'),
    head: item('Head'),
    tail: item('Tail'),
    eyes: item('Eyes'),
    ears: [item('Ear -1'), item('Ear 1')],
    tack: new V(),
    saddle: new V(),
  };
}

function gallop(unit, j, t, origin) {
  const { body, head, tail, neck, eyes, bell, ears, legs } = unit;
  const row = Math.floor(j / 2),
    side = j % 2 ? 1 : -1;
  const phase = t * 7.72 + row * 3.29 + side * 0.746 + 0.13 * sin(0.921 * t + j);
  const off = -2.331 + row * 2.886 + side * 0.121;
  const size = 1.018 + 0.046 * cos(j * 2.662);
  frame(t, off, body.position, body.quaternion, origin, 0.078 * sin(0.826 * t + row) + 0.053 * sin(phase));
  vt.set(
    0,
    side * (0.622 + 0.048 * sin(t + j)),
    0.039 + 0.137 * sin(phase) + 0.055 * cos(t * 3.13 + j * 2.161) - 0.077 * side,
  );
  body.position.add(vt.applyQuaternion(body.quaternion));
  body.rotateZ(PI / 2);
  body.rotateX(-0.059 + 0.147 * cos(phase));
  body.scale.setScalar(size);
  child(neck, body, 0, -0.418 * size, 0.116 * size, size);
  neck.rotateX(-0.918 + 0.136 * cos(phase + 0.673));
  child(head, neck, 0, -0.554 * size, 0.014 * size, size * 1.032);
  head.quaternion.copy(body.quaternion);
  head.rotateX(0.094 - 0.135 * cos(phase - 0.623));
  head.rotateZ(0.101 * sin(t * 2.11 + j));
  child(bell, neck, 0, -0.338 * size, -0.188 * size, size);
  bell.quaternion.copy(body.quaternion);
  bell.rotateX(0.211 * sin(phase));
  child(tail, body, 0, 0.536 * size, 0.131 * size, size);
  tail.rotateX(0.345 + 0.254 * cos(phase));
  tail.rotateZ(0.169 * sin(phase + 0.259));
  child(eyes, head, 0, 0, 0.015 * size, size * 1.03);
  for (let i = 0; i < 2; i++) {
    const sign = i === 0 ? -1 : 1;
    child(ears[i], head, sign * 0.109 * size, 0.079 * size, 0.061 * size, size);
    ears[i].rotateZ(0.204 * sign);
    ears[i].rotateY(sign * (1.189 + 0.123 * sin(phase)));
    ears[i].rotateX(-0.471);
  }
  // Alternate a collected stride with an extended stride in suspension.
  for (const leg of legs) {
    const { upper, middle, lower, hoof, a, rear } = leg;
    const h = phase + a * 0.365 + (rear ? -1.103 : 0);
    const extension = 0.5 + 0.5 * cos(h);
    const shoulder = rear ? 0.461 + 1.029 * extension : -0.266 - 0.947 * extension;
    const shin = rear ? -1.482 + 2.381 * extension : 1.836 - 2.938 * extension;
    const fetlock = rear ? -0.21 + 1.454 * extension : 0.963 - 2.193 * extension;
    child(
      upper,
      body,
      a * (rear ? 0.143 : 0.148) * size,
      (rear ? 0.443 : -0.378) * size,
      (rear ? 0.059 : 0.033) * size,
      size,
    );
    upper.rotateX(shoulder);
    child(middle, upper, 0, 0, -size * (rear ? 0.36 : 0.309), size);
    middle.quaternion.copy(body.quaternion);
    middle.rotateX(shin);
    child(lower, middle, 0, 0, -size * (rear ? 0.354 : 0.319), size);
    lower.quaternion.copy(body.quaternion);
    lower.rotateX(fetlock);
    child(hoof, lower, 0, 0, -size * (rear ? 0.338 : 0.303), size);
    hoof.rotateX(rear ? 0.216 : -0.131);
  }
  unit.tack
    .set(side * 0.203, -0.353, 0.059)
    .multiplyScalar(size)
    .applyQuaternion(body.quaternion)
    .add(body.position);
  unit.saddle
    .set(side * 0.231, 0.336, 0.065)
    .multiplyScalar(size)
    .applyQuaternion(body.quaternion)
    .add(body.position);
}

export function conveyance() {
  const team = Array.from({ length: 8 }, rig),
    car = new Group(),
    arm = new Group();
  const start = [new V(), new V()],
    knots = [[], []],
    origin = new V();
  for (let j = 0; j < 2; j++) {
    knots[j].push(start[j]);
    for (let i = j; i < 8; i += 2) knots[j].push(team[i].saddle, team[i].tack);
  }
  function position(t, home = moonSeat) {
    origin.fromArray(home);
    frame(t, -5.666, car.position, car.quaternion, origin, 0.103 * cos(t * 1.419));
    vq.set(0, 0, -0.968 + 0.064 * sin(2.42 * t)).applyQuaternion(car.quaternion);
    car.position.add(vq);
    car.rotateY(0.041 * sin(2.769 * t) - 0.021);
    child(arm, car, 0.061, -0.249, 1.619);
    const wave = smooth((t - 3.672) / 1.383) * smooth((11.333 - t) / 1.184);
    arm.rotateY(1.298 - wave * (1.241 + 0.545 * sin(6.228 * t)));
    arm.rotateX(-0.117 + 0.241 * wave * sin(4.127 * t));
    team.forEach((rig, i) => gallop(rig, i, t, origin));
    for (let j = 0; j < 2; j++)
      start[j]
        .set(1.321, (j ? 1 : -1) * 0.52, 1.316)
        .applyQuaternion(car.quaternion)
        .add(car.position);
  }
  return { car, arm, team, knots, position };
}

// Ease the camera towards the bell axis without altering walking coordinates.
export function dolly(s) {
  const cue = s.midnight;
  if (!cue || s.hall || s.room || s.ride) return 0;
  if (s.steady) return cue.track && s.t - cue.at >= 0.39 ? 1 : 0;
  const t = (cue.free ?? s.t) - cue.at;
  const held = smooth((t - 0.337) / 2.119) * smooth((lastStar - t) / 2.217);
  return cue.track ? held : cue.free != null ? held * smooth(1 - (s.t - cue.free) / 0.589) : 0;
}
