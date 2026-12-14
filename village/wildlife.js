import { Euler, Quaternion, Vector3, Vector4 } from './vendor/three/three.module.js';
const { sin, cos, hypot, floor, max, min, atan2, PI } = Math;
const sat = (x) => max(0, min(1, x));
const ease = (t) => sat(t) ** 2 * (3 - 2 * sat(t));
const cycle = (t, len) => t - len * floor(t / len);
const pulse = (u, a, b, c, d) => ease((u - a) / (b - a)) * (1 - ease((u - c) / (d - c)));
const q = new Quaternion(),
  gaze = new Quaternion(),
  foot = new Vector3(),
  neck = new Vector3(),
  nut = new Vector3(),
  euler = new Euler();
const turn = (a, b, k) => a + atan2(sin(b - a), cos(b - a)) * k;
export const landmarks = [
  {
    name: 'Snowshoe',
    trail: [
      [-4.327, 9.245, 0.314],
      [-4.89, 8.048, 1.08],
      [-4.393, 7.127, 0.613],
      [-4.041, 8.057, -0.342],
      [-4.412, 10.082, 0.414],
    ],
    span: 6.42,
    steps: 3,
  },
  {
    name: 'Copper tail',
    trail: [
      [4.116, -0.323, -0.79],
      [4.43, -1.272, -1.14],
      [5.86, -1.467, 0.291],
      [5.974, -0.29, -1.57],
      [4.774, -0.021, -0.51],
    ],
    span: 5.76,
    steps: 4,
  },
];
export function excursion(i, t) {
  const { trail, span, steps } = landmarks[i],
    l = trail.length;
  const beat = cycle(t, l * span) / span,
    index = floor(beat);
  const [x, y, a] = trail[index],
    [nx, ny, b] = trail[(index + 1) % l];
  const distance = hypot(nx - x, ny - y);
  const flight = i === 0 ? 0.391 : 0.253;
  const u = (beat - index) * span;
  const pause = span - flight * steps - 0.621;
  const h = (u - pause) / flight;
  const progress = sat(h / steps);
  const jump = max(0, min(steps, h));
  const frac = jump - floor(jump);
  const lift = 4 * frac * (1 - frac);
  const approach = ease(1 + (u - pause) / 0.391);
  const exit = ease((u - pause - flight * steps) / 0.526);
  const heading = atan2(nx - x, y - ny);
  const yaw = turn(turn(a, heading, approach), b, exit);
  const run = approach * (1 - exit);
  const f = (floor(jump) + 0.64 * frac + 0.36 * ease(frac)) / steps;
  return {
    x: x + (nx - x) * f,
    y: y + (ny - y) * f,
    yaw,
    run,
    phase: frac,
    lift: lift * min(0.214, (0.468 * distance) / steps),
    u,
  };
}

export function snowSurface(world, ground, i) {
  const data = world.snowbeds[i];
  const [x0, y0, res, n, bump] = data;
  return function height(x, y) {
    const u = (x - x0) / res,
      v = (y - y0) / res;
    const a = floor(u),
      b = floor(v);
    const h = ground(x, y);
    if (a < 0 || b < 0 || a >= n - 1 || b >= n - 1) return h;
    const du = u - a,
      dv = v - b,
      k = a + b * n;
    return (
      h +
      0.001 *
        ((1 - dv) * ((1 - du) * bump[k] + du * bump[k + 1]) +
          dv * ((1 - du) * bump[k + n] + du * bump[k + n + 1]))
    );
  };
}
export function woodland(world, names, shaders, ground, articulated) {
  const slopes = [0, 1].map((i) => snowSurface(world, ground, i));
  const contact = (shaders.visitors = { value: [new Vector4(), new Vector4()] });
  const deer = world.herd.map(([tag, x, y, z, yaw, size]) => {
    const pieces = ['nose', 'chest', 'eyes', 'earA', 'earB'].map((word) => names[tag + word]);
    for (const o of pieces) articulated.add(o.name);
    return { x, y, z, yaw, size, pieces };
  });
  for (const key of Object.keys(names))
    if (landmarks.some((o) => key.startsWith(o.name + ' / '))) articulated.add(key);
  function graze(s) {
    for (let j = 0; j < deer.length; j++) {
      const { x, y, z, yaw, size, pieces } = deer[j];
      const t = s.t;
      const dist = hypot(x - s.x, y - s.y);
      const attention = (1 - ease((dist - 1.397) / 5.94)) * (s.welcome || s.ride ? 0 : 1);
      const angle = atan2(s.x - x, y - s.y) - yaw;
      const follow = max(-0.581, min(0.581, atan2(sin(angle), cos(angle)))) * attention;
      const hello = j === 0 ? s.sniff || 0 : 0;
      const time = cycle(t + 4.91 * j, 12.269 + j * 1.217);
      const reach = pulse(time, 2.1, 3.319, 5.56, 6.91) * (1 - hello);
      const nibble = pulse(time, 3.192, 3.61, 8.153, 8.67) * (1 - hello);
      const bite = (0.57 * sin(14.913 * t + 3.1 * j) + 0.43 * sin(18.9 * t)) * nibble;
      const idle = t * (1.076 + j * 0.107) + j * 2.319;
      const facing =
        follow * (1 - 0.919 * reach) +
        (0.086 * sin(idle) + 0.041 * sin(idle * 2.97)) +
        0.147 * j * 0.541 * cos(idle * 0.29);
      const pitch =
        0.018 * sin(idle * 1.473) +
        0.037 * cos(idle * 0.54) -
        hello * 0.364 +
        reach * (0.405 + 0.039 * cos(idle * 4.6)) +
        0.028 * bite;
      const top = z + 0.012 * sin(2.12 * idle) + 0.052 * hello - 0.22 * reach + 0.014 * bite;
      const blink = 0.021 + 0.979 * (1 - Math.pow(0.5 + 0.5 * sin(idle * 1.387), 493));
      for (let i = 0; i < 5; i++) {
        const part = pieces[i],
          chest = i === 1,
          scale = chest ? 0.221 : 1;
        const twitch =
          sin(9.43 * idle) * Math.pow(0.5 + 0.5 * cos(idle * 1.124 + (i === 3 ? 0 : 2.48)), 14) * 0.26;
        part.rotation.set(
          pitch * scale + (i >= 3 ? twitch : 0),
          chest ? 0 : 0.017 * sin(1.33 * idle),
          yaw + facing * scale,
          'ZYX',
        );
        part.position.set(
          x + sin(yaw) * 0.028 * reach,
          y - cos(yaw) * 0.028 * reach,
          chest ? z + (top - z) * 0.617 : top,
        );
        part.scale.set(
          size,
          size * (chest ? 1 + 0.024 * sin(idle * 2.16) : 1),
          size * (i === 2 ? blink : 1),
        );
      }
    }
  }
  function actor(i, s) {
    const key = landmarks[i].name;
    const obj = (k) => names[key + ' / ' + k];
    const squirrel = i === 1;
    const t = s.t + (s.offsets?.[squirrel ? 'squirrel' : 'hare'] || 0);
    const { x, y, yaw, run, phase, lift, u } = excursion(i, t);
    const surface = slopes[i];
    const z = surface(x, y);
    const live = 1 - ease(lift / 0.123);
    const hForward = surface(x + 0.158 * sin(yaw), y - 0.158 * cos(yaw));
    const hBack = surface(x - 0.125 * sin(yaw), y + 0.125 * cos(yaw));
    const incline = atan2(hBack - hForward, 0.283);
    const slope = live * min(0.32, max(-0.32, incline));
    const scale = squirrel ? 1.2 : 1.088;
    const idle = 1 - run;
    const lean = idle * (squirrel ? 0.061 * sin(t * 4.836) : 0.039 * sin(t * 3.23));
    const gait = run * sin(2 * PI * phase);
    const curl = 0.114 * gait;
    const far = hypot(s.x - x, s.y - y);
    const interest = (1 - ease((far - 0.69) / 2.86)) * idle * (s.welcome || s.ride ? 0 : 1);
    const look = atan2(s.x - x, y - s.y) - yaw;
    const glance = max(-0.644, min(0.644, atan2(sin(look), cos(look)))) * interest;
    const faceYaw = glance + idle * (0.204 * sin(t * 1.73 + 1.414 * i) + 0.144 * cos(t * 2.08));
    q.setFromEuler(euler.set(slope, 0, yaw, 'ZYX'));
    foot.set(x, y, z + lift - 0.013 + live * min(0.021, max(-0.021, (hBack + hForward) * 0.5 - z)));
    contact.value[i].set(x, y, z, lift);
    function at(k, xx, yy, zz, pose = q) {
      const o = obj(k);
      o.scale.setScalar(scale);
      o.position.set(xx, yy, zz).multiplyScalar(scale).applyQuaternion(q).add(foot);
      o.quaternion.copy(pose);
      return o;
    }
    const body = at('Body', 0, 0, 0);
    body.rotateX(lean - curl);
    body.scale.z *= 1 + 0.028 * idle * sin(t * 3.768) + 0.19 * lift;
    const leanDown = squirrel ? 0.079 * run : 0.096 * pulse(u, 0.793, 1.431, 2.411, 3.149) * idle;
    const bob = sin(t * (squirrel ? 11.31 : 4.326)) * 0.009 * idle;
    const head = at(
      'Head',
      0,
      (squirrel ? -0.067 : -0.123) - leanDown * 0.591,
      (squirrel ? 0.313 : 0.282) - leanDown + bob + 0.036 * gait,
    );
    head.rotateZ(faceYaw);
    head.rotateX(0.013 + leanDown * 2.913 - 0.296 * interest + lean * 1.23 - curl);
    neck.copy(head.position);
    gaze.copy(head.quaternion);
    const tail = at('Tail', 0, squirrel ? 0.086 : 0.166, squirrel ? 0.076 : 0.209);
    tail.rotateX(0.119 * idle * cos(t * 3.169 + i) + 0.29 * gait - 0.226 * run);
    tail.rotateZ((squirrel ? 0.36 : 0.083) * sin(t * 3.031 + i));
    for (const sign of [-1, 1]) {
      const ear = obj('Ear ' + sign);
      const twitch = Math.pow(0.5 + 0.5 * cos(1.826 * t + sign * 1.561), 14) * sin(t * 16.36);
      ear.position
        .set(sign * (squirrel ? 0.039 : 0.053), squirrel ? 0.019 : 0.036, squirrel ? 0.054 : 0.061)
        .multiplyScalar(scale)
        .applyQuaternion(gaze)
        .add(neck);
      ear.scale.setScalar(scale);
      ear.quaternion.copy(gaze);
      ear.rotateY(sign * ((squirrel ? 0.24 : 0.163) + 0.076 * sin(3.21 * t + sign) + twitch * 0.14));
      ear.rotateX(-(squirrel ? 0.181 : 0.162) - 0.79 * run + 0.191 * twitch - 0.137 * gait);
      const haunch = at(
        'Haunch ' + sign,
        sign * (squirrel ? 0.066 : 0.091),
        0.101 + 0.059 * gait,
        squirrel ? 0.093 : 0.112,
      );
      haunch.rotateX(0.751 * gait + 0.034 * idle * sin(t * 0.71));
      // Set each foot against the local slope at the toe. Keep the leg free
      // at the top of a leap, easing it back down as weight returns to it.
      const stance = 1 - ease(lift / 0.113);
      const toe = nut
        .set(0, -0.059 * (squirrel ? 0.78 : 1), -0.112 * (squirrel ? 0.78 : 1))
        .multiplyScalar(scale)
        .applyQuaternion(haunch.quaternion)
        .add(haunch.position);
      const base = surface(toe.x, toe.y);
      haunch.position.z += stance * max(-0.044, min(0.061, base - 0.017 + lift - toe.z));
      const paw = at(
        'Paw ' + sign,
        sign * (squirrel ? 0.048 : 0.061),
        squirrel ? -0.034 - 0.057 * run : -0.117,
        0.144 + (squirrel ? 0.043 * idle : 0),
      );
      paw.rotateZ(squirrel ? -sign * 0.32 * idle : sign * 0.064);
      paw.rotateX(
        -1.637 * idle * (squirrel ? 1 : 0) - 0.71 * gait + (squirrel ? 0.081 * sin(11.31 * t) * idle : 0.0),
      );
      if (!squirrel || idle < 0.5) {
        toe.set(0, -0.039, -0.145).multiplyScalar(scale).applyQuaternion(paw.quaternion).add(paw.position);
        paw.position.z += stance * max(-0.053, min(0.054, surface(toe.x, toe.y) - 0.016 + lift - toe.z));
      }
    }
    if (squirrel) {
      const acorn = at('Hazelnut', 0, -0.151 - 0.041 * run, 0.235 - 0.068 * run + bob);
      acorn.rotateY(0.191 * sin(4.26 * t));
    }
  }
  return (s) => {
    graze(s);
    actor(0, s);
    actor(1, s);
  };
}
