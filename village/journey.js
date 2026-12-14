import { portrait } from './ginger.js';
import { railJourney } from './line.js';
import { overflight } from './ride.js';
import { theatre, moonSeat } from './moonpath.js';
import { street } from './visits.js';

// Negative space around each subject lets the same lens path frame the
// performance in landscape or portrait. Shot boundaries are at 24 fps.
const { sin, cos, hypot, atan2, exp, PI, min, max, tan, atan } = Math;
const clip = (x) => max(0, min(1, x));
const ease = (t) => clip(t) ** 2 * (3 - 2 * clip(t));
const blend = (a, b, t) => a + (b - a) * t;
export const rate = 24;
export const cueSheet = [
  [0, 20.47, 'start', 'Ponte dei Desideri', 'Wishing Bridge'],
  [119, 25.24, 'robin', 'Il pettirosso', 'The robin'],
  [256, 40.31, 'crossing', 'Cannella e Fiocco', 'Cinnamon and Frost'],
  [380, 2.1, 'station', 'La stazione', 'The station'],
  [480, 31.98, 'station', 'Il viadotto', 'The viaduct'],
  [585, 18.126, 'station', 'Espresso del Nord', 'Northern Express'],
  [694, 24.67, 'sleigh', 'In volo sui tetti', 'Above the rooftops'],
  [833, 21.743, 'train', 'Il trenino', 'The little train'],
  [955, 0.13, 'holly', 'I giocattoli', 'The toys'],
  [1042, 3.54, 'Bakery', 'Il Forno', 'The Bakery'],
  [1127, 7.081, 'Weavers', 'La Tessitura', 'The Weaving Mill'],
  [1214, 6.12, 'Potters', 'La Ceramica', 'The Pottery'],
  [1316, 3.643, 'Harbour', 'Il planetario', 'The planetarium'],
  [1437, 1.951, 'Post', 'Le letterine', 'Christmas letters'],
  [1528, 15.92, 'Tavern', 'Il pianoforte', 'The piano'],
  [1610, 19.337, 'Tavern', 'Astro del ciel', 'Silent Night'],
  [1705, 3.298, 'Inn', 'La Locanda', 'The Inn'],
  [1773, 6.131, 'Inn', 'La cioccolata calda', 'Hot chocolate'],
  [1834, 8.673, 'Inn', 'Zenzero', 'Ginger'],
  [1912, 11.923, 'Inn', 'La brace', 'The embers'],
  [1997, 2.63, 'workshop', 'Babbo Natale', 'Santa Claus'],
  [2109, 14.197, 'bell', 'La campana', 'The bell'],
  [2168, 16.655, 'midnight', 'Mezzanotte', 'Midnight'],
  [2448],
];
export const ends = cueSheet.at(-1)[0] / rate;
export const starts = cueSheet.map((c) => c[0]);
export const chapters = cueSheet.slice(0, -1).filter((c, i) => !i || c[2] !== cueSheet[i - 1][2]);
export const cutFor = (f) =>
  max(
    0,
    min(
      starts.length - 2,
      starts.findLastIndex((n) => n <= f),
    ),
  );
export const chapterFor = (f) =>
  max(
    0,
    chapters.findLastIndex((c) => c[0] <= f),
  );

export function makeShot(world, f, aspect = 16 / 9, steady = false) {
  const index = cutFor(f);
  const [first, clock] = cueSheet[index];
  const span = starts[index + 1] - first;
  const elapsed = (f - first) / rate;
  let t = clock + elapsed;
  const q = steady ? 0.483 : clip((f - first) / span);
  const u = q * 0.611 + 0.389 * ease(q);
  const arc = sin(PI * q);
  const L = (a, b) => blend(a, b, u);
  const s = {
    t,
    powder: 0.71,
    frost: true,
    glance: 0,
    tilt: 0,
    focus: 0,
    room: false,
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
    mail: 0,
    swing: 0,
    midnight: null,
    robinFocus: null,
    offering: null,
    petting: null,
    yielding: 0,
    treat: null,
    devices: {},
    piano: null,
    stoke: 0,
    tending: null,
    steady,
  };
  function shot(x, y, z, yaw, pitch, fov, depth = 0, focus = 0.27, fit = 0.72) {
    let scale = max(1, min(2.07, 1 + fit * (1.332 / max(0.41, aspect) - 1)));
    const vertical = min(89, (atan(tan((fov * PI) / 360) * scale) * 360) / PI);
    Object.assign(s, { x, y, z, yaw, pitch, fov: vertical, focalLength: depth, focus });
  }
  function look(x, y, z, a, b, c, angle, depth, focus, fit) {
    shot(x, y, z, atan2(a - x, b - y), atan2(c - z, hypot(a - x, b - y)), angle, depth, focus, fit);
  }
  function dolly(name, x, y, z, X, Y, Z, lens, depth, focus, fit) {
    const rec = world.rooms[name];
    if (y > -0.19) s.hall = name;
    look(...street(rec, x, y), z, ...street(rec, X, Y), Z, lens, depth, focus, fit);
  }
  switch (index) {
    case 0:
      // Find the village behind the lamp on Wishing Bridge.
      look(
        L(1.191, -0.283),
        L(-18.91, -14.376),
        L(1.561, 1.877) + arc * 0.093,
        L(-0.203, 0.107),
        L(-2.401, 9.813),
        L(4.022, 4.531),
        L(57, 61),
        L(3.21, 21.32),
        0.198,
        0.61,
      );
      break;
    case 1: {
      const at = clock + 0.12;
      const age = t - at;
      const rack = ease((age - 0.684) * 1.291) * ease((5.854 - age) * 1.619);
      s.offsets.robin = 1.051 - at;
      s.offering = { at, x: 1.29, y: -8.196, z: 1.911, yaw: 0.828, pitch: -0.139 };
      const d = 1.117 - 0.598 * rack;
      shot(
        1.29,
        -8.196,
        1.911,
        0.828,
        steady ? -0.148 : -0.139 - 0.009 * rack,
        steady ? 36 : 39.7 - 11.889 * rack + 2.3 * q,
        d,
        0.837,
        0.781,
      );
      break;
    }
    case 2: {
      const release = steady ? 0.64 : ease((elapsed - 1.773) / 1.398);
      const drift = max(0, elapsed - 2.389),
        x = clip(drift / 0.554);
      s.yielding = ease(x);
      s.offsets.crossing = -(max(0, drift - 0.554) + 0.554 * (x * x * x - 0.5 * x * x * x * x));
      s.treat = { i: 0, at: clock + 2.473, from: [17.829, -6.868, 1.226] };
      look(
        18.209 - 0.523 * u,
        -6.151 - 0.22 * u,
        1.319 + 0.36 * u,
        16.95,
        -10.168 + release * 2.091,
        1.369 + 0.397 * u,
        L(41, 49),
        L(4.316, 2.153),
        0.352,
        0.882,
      );
      break;
    }
    case 3:
      shot(
        L(-13.182, -13.603),
        L(9.679, 9.112),
        L(1.717, 1.352),
        L(-2.446, -2.671),
        L(0.053, 0.081),
        L(58, 54),
        4.211,
        0.219,
      );
      break;
    case 4:
      shot(
        L(15.716, 16.517),
        L(-7.317, -7.069),
        L(1.351, 2.09),
        L(0.965, 1.581),
        L(0.418, 0.375),
        L(59, 51),
        7.68,
        0.189,
      );
      break;
    case 5: {
      const z = railJourney(world.line, steady ? 16.69 : t - 3.68, L(-0.167, 0.183), 0, steady, true);
      if (steady) s.t = z.ride.time;
      s.ride = z.ride;
      shot(z.x, z.y, z.z, z.yaw, z.pitch + L(0.042, -0.059), 62, 15.12, 0.154, 0.443);
      break;
    }
    case 6: {
      const p = overflight(steady ? 19.12 : 16.671 + elapsed * 0.924, 0, 0, steady);
      s.ride = p.ride;
      s.forecast = { mode: 'clear' };
      shot(p.x, p.y, p.z, p.yaw, p.pitch + L(0.191, 0.034), L(62, 68), 21.39, 0.157, 0.477);
      break;
    }
    case 7:
      shot(
        L(2.66, 2.931),
        L(1.471, 1.91),
        L(0.842, 0.511),
        L(-0.892, 0.142),
        L(-0.113, -0.022),
        L(47, 44),
        L(2.96, 1.776),
        0.452,
        0.746,
      );
      break;
    case 8: {
      const base = -3.5358;
      const start = clock + 0.654;
      s.paneCue = { p: [...street(world.rooms.Workshop, base - 0.113, -0.231), 1.628], at: start };
      const focus = blend(1.659 - 0.61 * u, 2.217 - 0.609 * u, ease((elapsed - 0.868) * 1.284));
      dolly(
        'Workshop',
        base + L(-0.438, 0.176),
        L(-1.961, -1.321),
        L(1.513, 1.628),
        base + L(0.009, -0.156),
        0.182,
        1.633,
        L(49, 39),
        focus,
        0.517,
      );
      break;
    }
    case 9:
      dolly(
        'Bakery',
        L(-2.742, -1.724),
        L(1.817, 2.214),
        L(1.779, 1.443),
        L(-2.266, -1.116),
        3.124,
        L(1.32, 1.354),
        L(46, 49),
        L(1.369, 1.117),
        0.524,
      );
      break;
    case 10:
      s.devices.weave = { at: clock - 0.917, n: 1 };
      dolly(
        'Weavers',
        L(-0.812, 0.183),
        L(1.471, 1.942),
        L(1.798, 1.592),
        L(-0.32, 0.081),
        3.216,
        L(1.283, 1.219),
        L(48, 37),
        L(1.862, 1.227),
        0.387,
      );
      break;
    case 11:
      s.devices.glazePot = { at: clock - 0.123, n: 2 };
      dolly(
        'Potters',
        L(-0.708, 0.436),
        L(1.599, 1.978) + 0.21 * arc,
        L(1.679, 1.496),
        0.145,
        3.188,
        L(1.287, 1.342),
        L(48, 42),
        L(1.884, 1.296),
        0.486,
      );
      break;
    case 12:
      s.devices.planetarium = { at: clock + 0.169, n: 1 };
      dolly(
        'Harbour',
        L(0.092, -0.544),
        L(1.918, 0.718),
        L(1.527, 1.791),
        L(0.128, 0.061),
        3.227,
        L(1.627, 1.903),
        L(39, 66),
        L(1.421, 2.319),
        0.347,
      );
      break;
    case 13:
      dolly(
        'Post',
        L(0.918, -0.419),
        L(2.477, 2.104),
        L(1.526, 1.647),
        L(-0.109, -0.284),
        L(3.851, 4.428),
        L(1.307, 1.583),
        L(44, 55),
        L(1.61, 2.363),
        0.501,
      );
      break;
    case 14:
    case 15: {
      const playerTime = max(0, f / rate - 65.185);
      s.piano = { at: t - playerTime, time: playerTime, run: f >= 65.185 * rate, score: 2 };
      if (index === 14)
        dolly(
          'Tavern',
          L(0.878, 0.396),
          L(3.052, 3.947),
          L(1.513, 1.243),
          L(-0.129, 0.041),
          5.622,
          L(1.42, 1.496),
          L(53, 45),
          L(2.636, 1.637),
          0.481,
        );
      else
        dolly(
          'Tavern',
          L(-0.423, 0.291),
          L(5.056, 4.946),
          L(1.226, 1.485),
          L(0.179, 0.044),
          5.586,
          L(1.065, 1.183),
          L(47, 49),
          L(0.714, 0.628),
          0.438,
        );
      break;
    }
    case 16:
      dolly(
        'Inn',
        L(-0.223, 0.299),
        L(0.827, 1.674),
        L(1.597, 1.34),
        0.043,
        4.728,
        L(1.301, 1.188),
        L(65, 57),
        L(4.277, 2.268),
        0.364,
      );
      break;
    case 17:
      dolly(
        'Inn',
        L(-0.386, 0.079),
        L(2.18, 2.37),
        L(1.479, 1.33),
        L(0.051, -0.033),
        3.137,
        L(1.137, 1.216),
        L(43, 48),
        1.055 - 0.229 * u,
        0.678,
      );
      break;
    case 18: {
      const age = 0.12 + elapsed;
      s.petting = { at: t - age };
      s.hall = 'Inn';
      Object.assign(s, portrait(world.rooms.Inn, age, aspect, steady));
      break;
    }
    case 19: {
      const age = elapsed - 0.441;
      s.tending = 'Inn';
      s.stoke = age > 0 ? min(1, age / 0.257) * exp(-age * 0.611) : 0;
      dolly(
        'Inn',
        L(-0.431, 0.273),
        L(3.716, 4.436),
        L(1.211, 0.944),
        0.004,
        5.517,
        L(0.754, 0.726),
        L(39, 43),
        L(1.858, 1.092),
        0.413,
      );
      break;
    }
    case 20:
      s.room = true;
      // The silent wave uses the opening beat of the desk performance.
      s.speech = { timing: elapsed * 0.947 - 0.895, jaw: 0.023 * arc };
      look(
        L(-1.21, 0.021),
        L(-2.45, -1.329),
        L(1.463, 1.607),
        L(-0.324, 0.006),
        0.185,
        L(1.306, 1.651),
        L(58, 26.86),
        L(2.991, 1.529),
        0.459,
      );
      break;
    case 21:
      look(
        L(2.49, 1.879),
        L(1.201, 1.223),
        L(1.171, 1.65),
        1.719,
        3.257,
        L(1.231, 1.724),
        L(36, 55),
        L(2.138, 2.123),
        0.357,
      );
      break;
    case 22: {
      // Let the procession hang briefly in front of the moon.
      const win = (x) => (x <= 0 ? 0 : x >= 1 ? x - 0.5 : x ** 3 * (1 - 0.5 * x));
      const passage = 0.158 + elapsed - 0.399 * (win(elapsed - 5.181) - win(elapsed - 8.822));
      s.midnight = { home: moonSeat, at: t - passage };
      s.bell = min(1, passage * 2.7, max(0.0, 14 - passage) * 0.13);
      const p = theatre(passage, -0.036, 0.045, aspect, steady);
      shot(...moonSeat, p.yaw, p.pitch, p.fov, L(69, 83), 0.211, 0);
      break;
    }
  }
  return s;
}
