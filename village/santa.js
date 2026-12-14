import * as T from './vendor/three/three.module.js';
const { sin, cos, abs, min, max, exp, atan2, PI, sqrt } = Math;
const sat = (x) => max(0, min(1, x));
const limit = (x, k) => max(-k, min(k, x));
const ease = (t) => ((t = sat(t)), t * t * (3 - 2 * t));
const pulse = (t, center, r) => exp(-((t - center) ** 2) / (r * r));
const windowed = (t, a, b, up, down = up) => ease((t - a) / up) * ease((b - t) / down);
const touching = new T.Vector3(),
  grip = new T.Vector3();
const q = new T.Quaternion(),
  m = new T.Quaternion(),
  angles = new T.Euler();
import { articulate } from './diction.js';
import { partAt } from './phrasing.js';
export { subtitles, lines, sentenceStart } from './phrasing.js';
export function speechAt(take, sec) {
  if (!take || sec < 0 || sec > take.seconds) return null;
  const part = partAt(take, sec);
  // Remap each line to a shared beat sheet to keep the gesture accents on the words.
  const marks = [0, 1.98, 3.69, 6.78, 8.85, 11.5, 13.104];
  const u = (sec - take.cues[part]) / (take.cues[part + 1] - take.cues[part]);
  const timing = marks[part] + u * (marks[part + 1] - marks[part]);
  const index = (sec + 0.045) * 60,
    i = Math.floor(index),
    frac = index - i;
  const a = take.curve[i] || [0, 0, 0],
    b = take.curve[i + 1] || a;
  const at = (k) => (a[k] + (b[k] - a[k]) * frac) * 0.01;
  return { part, timing, ...articulate(take.name, sec, at(0), at(1), at(2)) };
}
function blink(t) {
  return max(
    pulse(t, 1.736, 0.063),
    pulse(t, 4.413, 0.068),
    pulse(t, 7.043, 0.061),
    pulse(t, 8.601, 0.062),
    pulse(t, 11.364, 0.086),
    pulse(t, 13.64, 0.07),
  );
}
export function perform(o, state) {
  const { t, x, y, z } = state;
  const a = state.speech;
  const h = a?.timing ?? -10,
    jaw = a?.jaw || 0,
    vowel = a?.width || 0,
    energy = a?.voice || 0;
  const movement = state.steady ? 0.39 : 1;
  const towards = limit(atan2(x, 0.51 - y), 1.02);
  const raise =
    pulse(h, 0.44, 0.37) +
    0.46 * pulse(h, 2.4, 0.409) +
    0.614 * pulse(h, 9.12, 0.41) +
    0.89 * pulse(h, 12.286, 0.647);
  const nod =
    pulse(h, 1.111, 0.264) +
    0.7 * pulse(h, 2.889, 0.261) +
    0.49 * pulse(h, 5.657, 0.359) +
    0.5 * pulse(h, 10.05, 0.264);
  const wave = windowed(h, 0.01, 2.359, 0.571, 0.744);
  const offer = windowed(h, 6.484, 8.998, 0.841, 0.71);
  const raiseCard = windowed(h, 4.244, 7.162, 0.983, 0.741) + windowed(h, 9.206, 13.091, 1.03, 0.82);
  const down = windowed(h, 4.303, 6.443, 0.41, 0.38) + windowed(h, 9.96, 11.63, 0.449, 0.421);
  const bench = windowed(t % 13.8, 8.616, 10.539, 0.72, 0.69);
  const greeting = a ? 0 : 0.046 * pulse(t % 7.91, 2.298, 0.327);
  const gaze = a ? down : bench;
  const phase = t * 1.988,
    breath = sin(phase) + sin(0.741 * phase + 2.041) * 0.441;
  const b = o.Coat;
  b.position.x = (0.017 * sin(t * 0.812) - 0.029 * offer + 0.011 * raiseCard) * movement;
  b.position.y = 0.552 - (0.009 * breath + 0.049 * raise + 0.033 * nod + 0.019 * gaze) * movement;
  b.position.z = 0.95 + (0.0061 * breath - 0.005 * gaze) * movement;
  b.rotation.x = (0.009 + 0.009 * breath + 0.021 * gaze) * movement;
  b.rotation.z = towards * 0.112 - 0.04 * offer;
  const head = o.Head;
  head.rotation.z =
    limit(towards * 0.699, 0.73) +
    movement *
      (0.026 * sin(0.886 * t) + 0.024 * sin(1.743 * t + 0.7) - 0.374 * offer + 0.367 * gaze + 0.021 * nod);
  head.rotation.y =
    (0.036 * sin(t * 0.67 + 1.661) -
      0.025 * cos(t * 0.971) +
      0.099 * wave -
      0.099 * offer -
      0.117 * raise +
      0.13 * down) *
    movement;
  const eyeLine = atan2(1.735 - z, Math.max(0.5, Math.hypot(x, 0.385 - y)));
  head.rotation.x =
    limit(0.63 * eyeLine, 0.188) +
    (0.021 * sin(t * 1.4) +
      0.011 * breath +
      0.122 * nod -
      0.074 * raise +
      0.263 * gaze +
      greeting +
      0.02 * energy) *
      movement;
  head.position.z = 0.584 + 0.0039 * sin(2.07 * t) * movement;
  const squash = a
    ? blink(h)
    : max(pulse(t % 7.91, 1.971, 0.068), pulse(t % 7.91, 5.52, 0.083), pulse(t % 7.91, 5.793, 0.068));
  const seal = sat(a?.contact || 0);
  const dental = sat(a?.dental || 0);
  const stretch = sat(a?.spread ?? vowel * 1.72);
  const round = sat(a?.rounding ?? -vowel * 2.08);
  const grin = sat(
    0.621 +
      0.263 * wave +
      0.19 * nod +
      0.12 * raise +
      0.099 * sin(0.913 * t + 0.35) -
      0.24 * gaze -
      0.23 * energy -
      0.341 * round,
  );
  const shapes = {
    Smile: {
      voice: jaw,
      rounding: round,
      spread: stretch,
      ease: grin,
      contact: seal,
      dental,
      tongue: a?.tongue || 0,
    },
    Head: {},
  };
  const react = sat(0.129 + 0.36 * grin + 0.164 * nod + 0.14 * stretch + 0.164 * jaw - 0.12 * raise);
  const direction = touching.set(x, y, z);
  head.worldToLocal(direction);
  // Small coordinated fixations are driven by the cadence of the line.
  const shift = sin(t * 5.467) * 0.35 + sin(t * 3.713) * 0.7 + sin(t * 1.463);
  const glance = (0.012 * Math.tanh(shift * 6) + 0.00151 * sin(21.3 * t)) * movement;
  const wink = movement * 0.049 * sin(t * 0.97);
  const lidsHalf = 1 - abs(2 * squash - 1);
  for (const side of ['L', 'R']) {
    const s = side === 'L' ? 1 : -1;
    const lids = o['Lids ' + side],
      g = o['Gaze ' + side],
      brow = o['Brow ' + side],
      whisker = o['Curl ' + side];
    lids.scale.set(1, 0.826, 1);
    const high = sat(raise + 0.186 * energy);
    shapes['Lids ' + side] = {
      lower: lidsHalf,
      shut: max(0, squash * 2 - 1),
      laugh: sat(react + s * wink) * (1 - squash),
      alert: high * (1 - squash),
    };
    shapes.Head['apple' + side] = sat(react + 0.178 * squash + wink * s);
    const look = atan2(direction.x - 0.078 * s, max(0.14, -direction.y - 0.168));
    const level = atan2(
      direction.z - 0.204,
      max(0.16, Math.hypot(direction.x - 0.078 * s, direction.y + 0.168)),
    );
    const yaw = limit(look * (1 - gaze - 0.786 * offer) + 0.254 * gaze - 0.452 * offer + glance, 0.352);
    const tilt = limit(level * (1 - gaze) - 0.318 * gaze - 0.063 * offer + 0.004 * sin(3.87 * t), 0.226);
    g.position.set(0, 0, 0);
    g.rotation.set(-tilt - 0.038 * squash, 0, 0.901 * yaw - s * 0.159, 'ZYX');
    brow.position.z =
      0.248 +
      0.0158 * raise +
      0.0057 * energy -
      0.0048 * squash -
      0.0045 * nod +
      0.0028 * s * sin(0.93 * t) +
      0.0027 * wave * s;
    brow.rotation.y = s * (-0.023 + 0.092 * raise + 0.048 * energy + 0.108 * gaze - 0.032 * grin) + wink;
    whisker.position.z =
      0.1102 + 0.0079 * jaw + 0.0032 * grin - 0.0024 * seal + 0.00189 * sin(t * 2.12 + s * 0.75);
    whisker.position.y = -0.232 - 0.0058 * round - 0.00149 * energy;
    whisker.scale.x = 1 + 0.026 * stretch - 0.031 * round;
    whisker.rotation.y =
      -s *
      (0.116 + 0.067 * nod + 0.021 * raise + 0.042 * jaw + 0.053 * grin + 0.019 * sin(phase + s * 0.7));
  }
  o.Beard.position.z = 0.054 - 0.0472 * jaw - 0.00189 * energy;
  o.Beard.position.y = 0.0089 * jaw;
  o.Beard.rotation.x = -0.062 * jaw + 0.011 * sin(t * 1.89);
  if (o.Spectacles) {
    o.Spectacles.rotation.x = -0.042 - 0.033 * nod - 0.107 * gaze;
    o.Spectacles.rotation.y = 0.013 * sin(t * 1.72) + 0.016 * raise;
    o.Spectacles.position.z = 0.188 - 0.0029 * nod - 0.0036 * gaze + 0.00116 * breath;
    o.Lenses.visible = !state.bare;
    o.Spectacles.visible = !state.bare;
  }
  o.Tassel.rotation.y = (0.132 * sin(t * 2.159) + 0.241 * nod - 0.249 * raise - 0.184 * down) * movement;
  o.Tassel.rotation.x = -0.126 + 0.161 * sin(t * 1.739) * movement;
  o['Forearm R'].rotation.set(
    0.002 - 1.304 * wave - 0.783 * offer,
    0.017 * wave,
    0.44 - 0.621 * wave - 1.136 * offer,
    'ZYX',
  );
  o['Glove R'].rotation.set(
    0.224 - 0.472 * wave - 0.39 * offer,
    -0.05 + (0.39 * sin(h * 9.83) + 0.158) * wave + 0.933 * offer,
    0.08 * offer - 0.079 * wave,
    'ZYX',
  );
  o['Forearm L'].rotation.set(0.002 - 0.841 * raiseCard, 0, -0.44 + 0.399 * raiseCard, 'ZYX');
  o['Glove L'].rotation.set(0.224 - 0.67 * raiseCard, 0.05 + 0.39 * raiseCard, 0.184 * raiseCard, 'ZYX');
  // Keep the longest finger resting on the leather even through the breathing cycle.
  for (const side of ['L', 'R']) {
    const fore = o['Forearm ' + side],
      palm = o['Glove ' + side];
    const rest = 1 - ease((side === 'L' ? raiseCard : wave + offer) * 4);
    const anchor = side === 'L' ? raiseCard : wave + offer;
    const roll = 0.255 * (1 - anchor);
    fore.rotation.x += roll;
    palm.rotation.x -= roll;
    fore.position.z = 0.209;
    if (rest > 0.0001) {
      touching.set(side === 'L' ? -0.0182 : 0.0182, -0.199, -0.028);
      palm.localToWorld(touching);
      const target = side === 'L' ? 1.0184 : 1.0149;
      fore.position.z += (target - touching.z) * rest;
    }
  }
  // Cancel the glove rotation at the paper's pin. Its lower edge stays clear of the blotter.
  q.copy(b.quaternion).multiply(o['Forearm L'].quaternion).multiply(o['Glove L'].quaternion).invert();
  const card = o.Drawing;
  const lift = ease((raiseCard - 0.171) / 0.829);
  m.setFromEuler(angles.set(1.336 * lift, -0.041 * lift, 0.108 * lift - 0.11, 'ZYX'));
  card.quaternion.copy(q).multiply(m);
  card.position.set(-0.018, -0.141, -0.034);
  if (raiseCard < 0.147) {
    grip.copy(card.position);
    o['Glove L'].localToWorld(grip);
    grip.z += (1.0021 - grip.z) * (1 - ease(raiseCard / 0.147));
    card.position.copy(o['Glove L'].worldToLocal(grip));
  }
  if (o['Clock hand']) o['Clock hand'].rotation.y = (t * PI) / 30;
  return shapes;
}
