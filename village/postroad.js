import { prelude, counterCamera } from './origami.js';
import { courier } from './neighbors.js';
import { speechAt, lines } from './santa.js';

const { min, max, sin, cos, hypot, tan, atan, atan2, PI, floor } = Math;
const sat = (a) => max(0, min(1, a));
const ease = (n) => sat(n) ** 2 * (3 - 2 * sat(n));
const lerp = (a, b, t) => a + (b - a) * t;
const turns = [0, 2.25, 4.25, 7.708333, 10.75, 13.416667, 16.25, 19.5];
export const atTheDesk = turns.at(-1);
export const pickup = 4.541667;
export const arrival = 17.92;

export function postalShot(route, voices, language, at, aspect, still = false, voice = 0) {
  const outdoor = voices.piazza.Nora.got;
  const santa = voices.takes[voice] || voices.takes[0];
  const end = atTheDesk + santa.seconds + 0.378;
  at = Math.min(end, Math.max(0, at));
  const narrow = ease((1.267 - aspect) / 0.739);
  const inside = at >= atTheDesk;
  const index = turns.findLastIndex((t) => at >= t);
  const local = at - turns[index],
    duration = (turns[index + 1] || end) - turns[index];
  const slide = still ? 0.5 : local / duration;
  const span = 0.542 * slide + 0.458 * ease(slide);
  const L = (a, b) => lerp(a, b, span);
  const scene = {
    t: inside ? local + 4.79 : 41.33 + at,
    steady: still,
    powder: 0.637,
    frost: true,
    glance: 0,
    tilt: 0,
    focus: 0.35,
    room: inside,
    hall: null,
    ride: null,
    speech: null,
    audition: false,
    welcome: true,
    forecast: null,
    offsets: {},
    sniff: 0,
    bake: 0,
    bell: 0,
    mail: at < 4.46 ? max(at / 4.46, 0.00011) : 0,
    swing: 0,
    midnight: null,
    robinFocus: null,
    correspondence: true,
    quillAt: null,
    offering: null,
    petting: null,
    yielding: 0,
    treat: null,
    devices: {},
    piano: null,
    stoke: 0,
    tending: null,
    carry: null,
  };
  const travel = [
    0,
    route.stops.post + 0.233,
    route.stops.post + 1.523,
    8.118,
    25.374,
    31.16,
    route.stops.shop + 0.287,
  ][index];
  const p = inside ? null : route.sample(index === 0 ? 0 : travel + local);
  const speech = inside ? speechAt(santa, local) : null;
  const reading = at >= pickup && at < pickup + outdoor.seconds;
  const message = reading ? outdoor.text : speech ? lines[language][speech.part] : '';
  const sound = reading ? 'nora' : speech ? 'santa' : null;
  const narrator = inside ? (language === 'it' ? 'Babbo Natale' : 'Santa') : 'Nora';
  const elapsed = inside ? local : at - pickup;
  let cut = index;
  function see(x, y, z, a, b, c, angle, focus = 0.368, fit = 0.568, sharp = 0) {
    const dilation = max(1, min(3.094, 1 + fit * (1.282 / max(0.387, aspect) - 1)));
    const fov = min(92, (atan(tan((angle * PI) / 360) * dilation) * 360) / PI);
    Object.assign(scene, {
      x,
      y,
      z,
      yaw: atan2(a - x, b - y),
      pitch: atan2(c - z, hypot(a - x, b - y)),
      fov,
      focalLength: sharp || hypot(a - x, b - y, c - z),
      focus,
    });
  }
  switch (index) {
    case 0:
      see(
        L(5.533, 5.787),
        L(0.249, 0.371),
        L(1.279, 1.411),
        L(6.536, 6.835),
        L(1.245, 1.404),
        L(1.074, 1.206),
        L(43, 37),
        0.591,
        1.017,
      );
      break;
    case 1:
      see(
        L(6.608, 6.405),
        L(-0.317, -0.473),
        L(1.085, 1.228),
        6.414,
        1.134,
        1.061,
        L(45, 37),
        0.588,
        0.941,
      );
      break;
    case 2: {
      const face = ease(local / 0.48) * ease((duration - local) / 0.491);
      const x = L(6.859, 6.635),
        y = L(-0.252, -0.346),
        z = L(1.271, 1.313);
      see(x, y, z, p.x - 0.048 * narrow, p.y, L(1.132, 1.195), L(38, 32), 0.503, 0.932);
      p.a = lerp(p.a, atan2(x - p.x, p.y - y), face * 0.73);
      p.look = 0.95 * face;
      p.agile = 0.761 * face;
      p.working = false;
      const k = elapsed * 60,
        i = floor(k);
      p.jaw = reading ? lerp(outdoor.motion[i] || 0, outdoor.motion[i + 1] || 0, k - i) / 255 : 0;
      break;
    }
    case 3:
      see(p.x - 1.258, p.y + 1.938, L(0.786, 1.214), p.x, p.y + 0.077, 0.877, L(43, 38), 0.4, 0.639);
      break;
    case 4:
      see(L(2.364, 0.751), L(11.873, 12.611), L(0.761, 1.24), p.x, p.y, 0.958, L(43, 49), 0.335, 0.54);
      break;
    case 5:
      see(
        L(-1.137, -2.613),
        L(10.374, 10.688),
        L(1.457, 1.612),
        L(-3.31 + 1.238 * narrow, -3.93),
        L(14.316 - 0.721 * narrow, 14.686),
        L(1.467, 2.137),
        L(53, 56),
        0.25,
        0.567,
      );
      break;
    case 6:
      see(
        L(-5.519, -5.151),
        L(14.018, 13.69),
        L(1.217, 1.096),
        -3.821,
        L(14.047, 14.121) - 0.147 * narrow,
        1.107,
        L(48, 41),
        0.53,
        0.952,
      );
      break;
    default: {
      scene.speech = speech;
      const h = speech?.timing ?? 13.104;
      cut = h > 10.23 && h < 12.194 ? 10 : h > 6.365 ? 9 : h > 5.132 ? 8 : 7;
      if (cut === 7) {
        const pull = ease((h - 0.43) / 4.59);
        see(
          lerp(-0.124, 0.175, pull),
          lerp(-1.419, -1.617, pull),
          lerp(1.652, 1.557, pull),
          lerp(-0.023 - 0.151 * narrow, 0.099, pull),
          0.196,
          lerp(1.642, 1.533, pull),
          lerp(27.1, 38.39, pull),
          0.517,
          0.641 + 0.232 * (1 - pull),
        );
      }
      if (cut === 8) see(0.135, -0.772, 1.643, 0.292 + 0.032 * narrow, -0.038, 1.487, 30, 0.711, 1.136);
      if (cut === 9) {
        const back = ease((h - 6.38) / 3.755);
        const close = ease((h - 11.58) / 1.51);
        const turn = ease((h - 6.524) / 0.997) * ease((9.62 - h) / 1.072);
        const pan = narrow * (0.097 * (1 - back) - 0.258 * turn);
        see(
          L(0.561, 0.128),
          -1.369,
          1.639,
          0.006 + 0.065 * back + pan,
          0.152,
          1.618 - 0.078 * back + 0.106 * close,
          33.71 + 4.57 * back - 13.07 * close,
          0.487,
          0.702 + 0.13 * turn,
        );
      }
      if (cut === 10)
        see(0.352, -0.648, 1.644, 0.318 + 0.014 * narrow, -0.063, 1.474, 31.445, 0.719, 1.203);
      break;
    }
  }
  return { scene, p, message, sound, elapsed, narrator, cut, end };
}
export function sleighPost(w, team, view) {
  const delivery = courier(w, team.actors, view);
  return {
    shoot(bank, lang, t, aspect, steady, voice = 0) {
      const shot = postalShot(delivery.route, bank, lang, t, aspect, steady, voice);
      if (t < 0) {
        Object.assign(shot.scene, counterCamera(w.world.rooms.Post, max(0, t + prelude), aspect));
        shot.cut = -2;
        shot.p = null;
      }
      if (shot.p) delivery.present(shot.scene, shot.p, 0);
      return shot;
    },
    finish: delivery.restore,
  };
}

export function portrait(shot) {
  const s = shot.scene;
  Object.assign(s, {
    x: 0.072,
    y: -1.408,
    z: 1.6,
    yaw: 0.059,
    pitch: 0.029,
    t: 16.613,
    fov: 38.23,
    focus: 0.623,
    focalLength: 1.386,
  });
  if (s.speech) Object.assign(s.speech, { timing: 11.823, jaw: 0.236, width: 0.147, voice: 0.216 });
  return s;
}
