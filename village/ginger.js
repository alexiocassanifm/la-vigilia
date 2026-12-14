import { Vector3, Quaternion, Euler } from './vendor/three/three.module.js';

const { cos, sin, min, max, exp, abs, hypot, atan2, PI } = Math;
const clip = (x) => min(1, max(0, x));
const ease = (t) => clip(t) ** 2 * (3 - 2 * clip(t));
const blend = (a, b, x) => a + (b - a) * x;
const windowed = (t, a, b, c, d) => ease((t - a) / (b - a)) * ease((d - t) / (d - c));
export const cuddleLength = 7.763;

export function basket(rec) {
  const [u, v, z, turn] = rec.cat;
  const t = rec.theta;
  return {
    x: rec.center[0] + u * cos(t) - v * sin(t),
    y: rec.center[1] + u * sin(t) + v * cos(t),
    z,
    turn: t + turn,
  };
}
export function localFrame(rec, p) {
  const { x, y, z, turn } = basket(rec);
  const c = cos(turn),
    sn = sin(turn);
  return [x + c * p[0] - sn * p[1], y + sn * p[0] + c * p[1], z + p[2]];
}
export function withinReach(s, rec) {
  if (s.hall !== 'Inn' || s.room || s.petting) return null;
  const [x, y, z] = localFrame(rec, [0.091, -0.264, 0.138]);
  const dx = x - s.x,
    dy = y - s.y;
  const d = hypot(dx, dy);
  if (d > 2.668 || cos(atan2(dx, dy) - s.yaw) < 0.817 || abs(atan2(z - s.z, d) - s.pitch) > 0.744)
    return null;
  return { a: { id: 'ginger', p: [x, y, z] }, d, active: true };
}
export function portrait(rec, age, ratio = 16 / 9, steady = false) {
  const a = steady ? 0.841 : windowed(age, 0.296, 2.079, 6.192, 7.243);
  const b = steady ? 0 : windowed(age, 1.71, 5.926, 6.641, 7.739);
  const [x, y, z] = localFrame(rec, [0.31 - 0.079 * b, -1.056 + 0.121 * a, 0.477 - 0.09 * a]);
  const [u, v, w] = localFrame(rec, [0.022 + 0.037 * a, -0.261, 0.134 + 0.018 * a - 0.004 * b]);
  const lens = ratio < 1 ? 74 : 40.5;
  return {
    x,
    y,
    z,
    yaw: atan2(u - x, v - y),
    pitch: atan2(w - z, hypot(u - x, v - y)),
    fov: lens - 3.594 * a,
    focalLength: hypot(u - x, v - y, w - z) - 0.066,
    focus: 0.591,
  };
}
export function approach(s, rec, aspect) {
  const age = s.t - s.petting.at;
  const v = s.steady ? 1 : windowed(age, 0, 1.068, 6.671, cuddleLength);
  const end = portrait(rec, age, aspect, s.steady);
  const lens = s.fov || (aspect < 1 ? 77 : 61);
  const shift = end.yaw - s.yaw;
  return {
    x: blend(s.x, end.x, v),
    y: blend(s.y, end.y, v),
    z: blend(s.z, end.z, v),
    yaw: s.yaw + atan2(sin(shift), cos(shift)) * v,
    pitch: blend(s.pitch, end.pitch, v),
    fov: blend(lens, end.fov, v),
    focalLength: end.focalLength,
    focus: v * end.focus,
  };
}
export function kitten(rec, names, shade, fingers) {
  const { x, y, z, turn } = basket(rec);
  const obj = (k) => names['Ginger / ' + k];
  const body = obj('Coat'),
    socks = obj('Socks'),
    tail = obj('Tail'),
    head = obj('Head'),
    eyes = obj('Eyes'),
    lids = obj('Lashes');
  const ears = [obj('Left ear'), obj('Right ear')],
    hand = obj('Mitten');
  const center = new Vector3(x, y, z),
    angle = new Quaternion().setFromEuler(new Euler(0, 0, turn));
  const nest = { position: center, quaternion: angle },
    pin = new Vector3();
  const pivot = (o, parent, u, v, z) => {
    o.position.set(u, v, z).applyQuaternion(parent.quaternion).add(parent.position);
    o.quaternion.copy(parent.quaternion);
  };
  return (s) => {
    const t = s.t;
    const age = s.petting ? t - s.petting.at : -1;
    const d = (t + 311.9) % 31;
    const look = windowed(d, 12.31, 13.43, 15.46, 17.119);
    const hush = windowed(age, -0.01, 0.359, 7.153, 7.701);
    const awake = max((1 - hush) * look, windowed(age, 0.714, 1.674, 5.572, 6.976));
    const hold = windowed(age, 1.613, 2.214, 4.492, 4.941);
    const stroke = hold * (0.358 + 0.642 * (0.5 - 0.5 * cos((age - 1.837) * 4.617)));
    const breathe = 0.5 + 0.5 * sin(t * 2.628 + 0.267 * sin(t * 1.117));
    const tilt = 0.058 * stroke - 0.053 * awake;
    // As the chin lifts both forelegs ease forward along the chair cushion.
    const stretch = awake * (0.647 + 0.18 * cos(t * 4.38) + 0.173 * stroke);
    pivot(socks, nest, -0.002 * stretch, -0.017 * stretch, 0.0015 * stretch);
    pivot(body, nest, 0, 0.00186 * breathe, 0.0009 * breathe);
    body.scale.set(1 + 0.0041 * breathe, 1 + 0.0127 * breathe, 1 + 0.037 * breathe);
    pivot(
      head,
      nest,
      0.127 - 0.008 * stroke,
      -0.271 + 0.031 * awake + 0.012 * stroke,
      0.139 + 0.0032 * breathe + 0.059 * awake - 0.0137 * stroke,
    );
    head.rotateZ(0.183 + 0.142 * awake - 0.079 * stroke + 0.033 * awake * sin(2.013 * t));
    head.rotateX(0.122 - 0.342 * awake + 0.036 * stroke - 0.027 * awake * sin(2.416 * t));
    head.rotateY(-0.151 + tilt + 0.112 * awake);
    pivot(eyes, head, 0, 0, 0.0006);
    pivot(lids, head, 0, 0, 0.0006);
    const blink = 1 - windowed(age, 5.33, 5.417, 5.49, 5.628);
    const expression = max(
      (1 - hush) * windowed(d, 12.633, 13.219, 15.561, 16.861),
      windowed(age, 0.858, 1.386, 5.61, 6.261),
    );
    const eye = expression * (1 - windowed(age, 1.632, 2.181, 4.82, 5.317)) * blink;
    eyes.scale.z = max(0.001, eye);
    lids.scale.setScalar(eye < 0.184 ? 1 : 0.001);
    if (eye < 0.039) eyes.scale.setScalar(0.0003);
    else {
      eyes.scale.x = 1;
      eyes.scale.y = 1;
    }
    for (let i = 0; i < 2; i++) {
      const sign = i === 0 ? -1 : 1;
      const twitch =
        windowed(d + i * 0.239, 5.661, 5.847, 6.069, 6.491) + windowed(age, 0.411, 0.624, 0.724, 1.093);
      pivot(ears[i], head, sign * 0.057, -0.004, 0.063);
      ears[i].rotateY(sign * (0.114 + 0.144 * stroke + 0.172 * twitch * sin(t * 19.241 + sign)));
      ears[i].rotateX(0.072 + 0.332 * stroke - 0.291 * twitch - 0.171 * awake);
      ears[i].rotateZ(sign * (0.173 - 0.129 * awake + 0.049 * sin(t * 1.728 + sign)));
    }
    const swish = windowed(d, 5.133, 5.747, 6.012, 7.193) + awake * 0.544;
    pivot(tail, nest, -0.201, -0.116, 0.132);
    tail.rotateZ((0.072 + 0.068 * sin(t * 3.661)) * swish);
    tail.rotateX(-swish * (0.063 + 0.062 * cos(6.191 * t)));
    tail.position.sub(pin.set(-0.201, -0.116, 0.132).applyQuaternion(tail.quaternion));
    const show = windowed(age, 1.056, 1.997, 4.624, 5.451);
    hand.visible = show > 0.004;
    if (hand.visible) {
      pivot(
        hand,
        nest,
        0.211 - 0.039 * stroke + 0.487 * (1 - show),
        -0.287 + 0.107 * stroke - 0.241 * (1 - show),
        0.317 - 0.019 * stroke + 0.361 * (1 - show) + 0.007 * cos(4.617 * (age - 1.837)),
      );
      hand.rotateZ(1.147 + 0.108 * stroke);
      hand.rotateX(-0.214 + 0.084 * stroke);
      hand.rotateY(PI - 0.127);
    } else {
      pivot(hand, nest, 0.979, -0.548, 0.779);
    }
    if (shade) shade.set(head.position.x, head.position.y, head.position.z, awake);
    if (fingers) {
      pin.set(-0.011, 0.052, -0.026).applyQuaternion(hand.quaternion).add(hand.position);
      fingers.set(pin.x, pin.y, pin.z, show);
    }
  };
}

// Inhalation and exhalation have different pulse rates, with a short quiet
// gap at each reversal. Two broad resonances keep the sound audible on phones.
export function rumble(rate = 48000) {
  const n = Math.floor(cuddleLength * rate),
    track = new Float32Array(n);
  let seed = 12731,
    phase = 0.137,
    last = 0,
    mew = 0;
  let bass = 0,
    chest = 0,
    air = 0,
    vocal = 0,
    previous = 0;
  const noise = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2147483648 - 1;
  for (let j = 0; j < n; j++) {
    const t = j / rate;
    const breath = sin(t * 3.243 + 0.148 * sin(t * 4.29) + 0.828);
    const envelope = windowed(t, 0.94, 1.897, 5.813, 7.618);
    const wind = noise();
    bass += 0.041 * (wind - bass);
    chest += 0.163 * (wind - chest);
    air += 0.516 * (wind - air);
    phase += (25.71 + 1.24 * breath + 0.247 * sin(11.62 * t) + 3.6 * bass) / rate;
    phase -= Math.floor(phase);
    const pulse = 0.5 + 0.5 * cos(2 * PI * phase);
    const pressure = (0.746 + 0.819 * bass) * pulse ** 3.52;
    const core =
      (pressure - 0.225) * 0.391 +
      0.071 * sin(4 * PI * phase + 0.811) +
      0.053 * sin(12 * PI * phase + 0.077);
    last += 0.037 * ((pressure * 0.833 + 0.24) * (0.83 * core + 0.72 * bass + 0.09 * chest) - last);
    const soft = (0.071 + 0.942 * abs(breath) ** 0.573) * (0.881 + 0.106 * breath);
    let value = (0.96 * last + 0.0328 * (air - chest) * pulse + 0.124 * core) * soft * envelope * 0.366;
    const w = windowed(t, 0.699, 0.873, 0.997, 1.241);
    if (w > 0) {
      const q = clip((t - 0.623) / 0.681);
      const freq = 363 + 198 * sin(PI * q ** 0.776) - 101 * q + 8 * cos(72 * t) + 19 * bass;
      mew += (freq * 2 * PI) / rate;
      const vowel = 0.317 + 0.579 * sin(PI * q);
      const high = sin(2 * mew + 0.337) + 0.437 * sin(3 * mew + 0.68) + 0.17 * sin(5 * mew);
      const chord = 0.571 * sin(mew) + vowel * high + 0.119 * chest;
      vocal += 0.237 * (chord - vocal);
      value += 0.0652 * w * (0.883 + 0.117 * sin(13 * t)) * vocal;
    }
    previous += 0.007 * (value - previous);
    track[j] = value - 0.917 * previous;
  }
  return track;
}
