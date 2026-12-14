import * as T from './vendor/three/three.module.js';

const { sin, cos, min, max, tan, PI, atan2, exp } = Math;
const clip = (n) => min(1, max(0, n));
const smooth = (n) => clip(n) ** 2 * (3 - 2 * clip(n));
const globeHeight = 0.134;

export function available(s) {
  return (
    !s.hall &&
    !s.room &&
    !s.ride &&
    !s.midnight?.track &&
    !s.offering &&
    !s.robinFocus &&
    !s.petting &&
    !(s.fov > 0 && s.fov < 49)
  );
}
export function lift(s) {
  const gesture = s.carry;
  if (!gesture) return 0;
  if (s.steady) return Number(gesture.on);
  const a = smooth((s.t - gesture.at) / (gesture.on ? 0.717 : 0.512));
  return gesture.from + (Number(gesture.on) - gesture.from) * a;
}
export function take(s) {
  const from = lift(s);
  s.carry = { at: s.t, from, on: !s.carry?.on, turn: 0, velocity: 0, last: s.yaw };
}
export function sway(s, stride, speed, dt) {
  const k = s.carry;
  if (!k) return;
  if (!Number.isFinite(k.last)) {
    k.last = s.yaw;
    k.turn = 0;
    k.velocity = 0;
  }
  const change = atan2(sin(s.yaw - k.last), cos(s.yaw - k.last));
  const spin = s.steady || Math.abs(change) > 0.36 ? 0 : max(-0.087, min(0.087, change));
  k.last = s.yaw;
  k.velocity -= spin * 1.14;
  k.velocity = (k.velocity - 63 * k.turn * dt) * exp(-9.45 * dt);
  k.turn = max(-0.17, min(0.17, k.turn + k.velocity * dt));
  k.stride = stride;
  k.speed = min(1, speed);
}
export function lampPosition(s, yaw, pitch, aspect, fov) {
  if (!available(s)) return null;
  let up = lift(s);
  if (s.treat) {
    const t = s.t - s.treat.at;
    up *= 1 - smooth(t / 0.28) * smooth((3.96 - t) / 0.62);
  }
  if (up < 0.002) return null;
  const k = s.carry,
    t = s.t;
  const moving = s.steady ? 0 : 1,
    step = k.stride || 0,
    run = (k.speed || 0) * moving;
  const wind = (k.turn || 0) * moving;
  const shift = 1 - up;
  const side = sin(step * 0.5 + 0.147) * run;
  const breath = sin(t * 1.614) * moving;
  const hop = sin(step - 0.847) * run;
  const d = 0.543 + 0.0061 * breath + 0.012 * side + 0.009 * hop;
  const reach = d * tan((fov * PI) / 360);
  const horizontal = reach * aspect;
  const x =
    min(0.561, horizontal * (aspect < 0.79 ? 0.545 : 0.678)) + 0.011 * side + 0.069 * shift + 0.182 * wind;
  const z = -reach * (aspect < 0.97 ? 0.524 : 0.691) + 0.00343 * breath - 0.009 * hop - 0.488 * shift;
  const forward = d * cos(pitch) - z * sin(pitch);
  const ox = s.x + cos(yaw) * x + sin(yaw) * forward;
  const oy = s.y - sin(yaw) * x + cos(yaw) * forward;
  const oz = s.z + d * sin(pitch) + z * cos(pitch);
  const scale = min(0.786, horizontal * 3.06);
  const pitchRoll = 0.626 * pitch - 0.041 + 0.035 * shift + 0.013 * hop - 0.007 * breath;
  const tilt = 0.024 + 0.046 * side - 0.641 * wind - 0.36 * shift + 0.016 * sin(1.919 * t) * moving;
  const heading = -yaw - 0.057 + 0.037 * side - wind - 0.071 * shift;
  const flicker = 1 + 0.041 * cos(7.43 * t) + 0.019 * sin(14.55 * t) + 0.0146 * cos(22.479 * t);
  const power = (0.3 + 0.7 * up) * smooth(up / 0.517) * flicker;
  const angle = max(-1.217, min(0.465, pitch * 0.741 - 0.409));
  const beam = yaw - 0.228 + 0.073 * tilt;
  return {
    x: ox,
    y: oy,
    z: oz,
    tilt,
    heading,
    pitch: pitchRoll,
    scale,
    power,
    beam: [sin(beam) * cos(angle), cos(beam) * cos(angle), sin(angle)],
  };
}
export function wayfarer(names, shaders, vertexShader, fragmentShader) {
  const origin = new T.Vector3(),
    hand = new T.Vector4(),
    beam = new T.Vector3();
  shaders.walkLight = { value: hand };
  shaders.beam = { value: beam };
  const items = [];
  for (const name of ['Lantern', 'Glove', 'Flame', 'Glass']) {
    const o = names['Wayfarer / ' + name];
    const glass = name === 'Glass';
    const uniforms = { ...shaders, origin: { value: origin } };
    o.material = new T.ShaderMaterial({
      name: 'Wayfarer ' + name,
      uniforms,
      vertexShader,
      fragmentShader,
      defines: glass
        ? { GLASS: 1 }
        : name === 'Flame'
          ? { FLAME: 1 }
          : name === 'Glove'
            ? { MITTEN: 1 }
            : {},
      side: glass ? T.FrontSide : T.DoubleSide,
      transparent: glass,
      depthWrite: !glass,
    });
    o.geometry.clearGroups();
    o.renderOrder = glass ? 9 : 0;
    o.visible = false;
    items.push(o);
  }
  const lamp = items[0],
    offset = new T.Vector3();
  return (s, camera, yaw, pitch) => {
    const pose = lampPosition(s, yaw, pitch, camera.aspect, camera.fov);
    for (const o of items) o.visible = Boolean(pose);
    if (!pose) {
      hand.set(0, 0, -103, 0);
      return;
    }
    origin.copy(camera.position);
    hand.set(pose.x, pose.y, pose.z, pose.power);
    beam.fromArray(pose.beam);
    lamp.rotation.set(pose.pitch, pose.tilt, pose.heading, 'ZYX');
    lamp.scale.setScalar(pose.scale);
    offset.set(0, 0, globeHeight * pose.scale).applyQuaternion(lamp.quaternion);
    lamp.position.set(pose.x, pose.y, pose.z).sub(offset);
    for (let i = 1; i < items.length; i++) {
      const part = items[i];
      part.position.copy(lamp.position);
      part.quaternion.copy(lamp.quaternion);
      part.scale.copy(lamp.scale);
    }
  };
}
