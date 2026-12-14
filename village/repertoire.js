// Notes are [start time, MIDI pitch, key travel in seconds, touch].
// Each line has its own meter and a small ritardando at the cadence.
const { sin, max, min } = Math;
export const blackKey = (midi) => [1, 3, 6, 8, 10].includes(midi % 12);
export const scale = [60, 62, 64, 65, 67, 69, 71, 72, 74, 76];

function book(title, beat) {
  let marker = 0.275;
  const notes = [];
  function bar(down, figures, tune, { meter = 6, pace = 1, vol = 1, pluck = false } = {}) {
    const t = beat * pace;
    function write(k, when, hold, strength, lead = 0) {
      const warp = 0.019 * sin(2.184 * marker + when * 2.821) + 0.009 * sin(k * 0.713 + when);
      const touch = vol * strength * (1 + 0.064 * sin(k * 2.75 + when * 1.41 + marker));
      notes.push([marker + when * t + warp + lead, k, max(0.085, t * hold), min(1, touch)]);
    }
    write(down, 0, pluck ? 1.57 : meter * 0.862, pluck ? 0.48 : 0.53, -0.01);
    if (pluck) {
      for (const i of [2, 4])
        figures.forEach((v, j) => write(v, i, i === 4 ? 0.87 : 1.021, 0.336 - 0.019 * j, 0.018 * j));
    } else {
      const cycle = figures.length;
      figures.forEach((v, j) =>
        write(
          v,
          1 + (j * (meter - 1)) / cycle,
          min(2.21, meter - 0.889 - (j * (meter - 1)) / cycle),
          0.373 - 0.017 * j,
          0.012,
        ),
      );
    }
    for (const [w, k, d, h = 1] of tune) {
      const keys = Array.isArray(k) ? k : [k];
      keys.forEach((pitch, i) =>
        write(
          pitch,
          w,
          d * (pluck ? 0.693 : 0.941),
          0.787 * h * (i === keys.length - 1 ? 1 : 0.687),
          i * 0.011,
        ),
      );
    }
    marker += t * meter;
  }
  function finish() {
    notes.sort((a, b) => a[0] - b[0]);
    const prior = new Map();
    for (const q of notes) {
      const p = prior.get(q[1]);
      if (p) p[2] = min(p[2], max(0.074, q[0] - p[0] - 0.064));
      prior.set(q[1], q);
    }
    return { title, seconds: marker + 1.619, notes };
  }
  return { bar, finish };
}
function bridge() {
  const { bar, finish } = book('Il ponte delle stelle', 0.3087);
  const line = [
    [0, 64, 1.51],
    [1.5, 67, 0.5],
    [2, 71, 2],
    [4, 69, 2],
    [6, 67, 1],
    [7, 64, 1],
  ];
  const answer = [
    [0, 62, 2],
    [2, 67, 1],
    [3, 69, 3],
    [6, 67, 1],
    [7, 62, 1],
  ];
  const time = (vol = 1, pace = 1) => ({ meter: 8, vol, pace });
  bar(36, [43, 52, 55, 59, 64, 59, 55], line, time(0.91));
  bar(35, [43, 50, 55, 59, 62, 59, 55], answer, time(0.938));
  bar(
    33,
    [40, 48, 52, 57, 60, 57, 52],
    [
      [0, 64, 1.5],
      [1.5, 67, 0.5],
      [2, 72, 2],
      [4, 76, 2],
      [6, 74, 2],
    ],
    time(),
  );
  bar(
    41,
    [48, 53, 57, 60, 64, 60, 57],
    [
      [0, [64, 72], 3],
      [3, 69, 2],
      [5, 67, 1],
      [6, 65, 2],
    ],
    time(0.943, 1.038),
  );
  bar(
    38,
    [45, 53, 57, 60, 65, 60, 57],
    [
      [0, 62, 1],
      [1, 65, 1],
      [2, 69, 1.5],
      [3.5, 72, 0.5],
      [4, 76, 2],
      [6, 74, 2],
    ],
    time(),
  );
  bar(
    43,
    [50, 55, 59, 62, 65, 62, 59],
    [
      [0, 71, 2],
      [2, 69, 1.5],
      [3.5, 71, 0.5],
      [4, [67, 74], 2],
      [6, 79, 2],
    ],
    time(0.97),
  );
  bar(
    40,
    [47, 52, 55, 59, 64, 59, 55],
    [
      [0, [71, 76], 4],
      [4, 74, 1.5],
      [5.5, 72, 0.5],
      [6, 71, 1],
      [7, 67, 1],
    ],
    time(1.02),
  );
  bar(
    33,
    [40, 48, 52, 57, 64, 60, 57],
    [
      [0, 69, 2],
      [2, 72, 1.5],
      [3.5, 76, 0.5],
      [4, 79, 2],
      [6, 81, 2],
    ],
    time(1.055),
  );
  bar(
    41,
    [48, 53, 57, 60, 64, 60, 57],
    [
      [0, [72, 79], 2],
      [2, 77, 2],
      [4, 76, 3],
      [7, 74, 1],
    ],
    time(),
  );
  bar(
    43,
    [50, 55, 59, 62, 67, 65, 59],
    [
      [0, [67, 74], 3],
      [3, 71, 1],
      [4, 69, 2],
      [6, 67, 2],
    ],
    time(0.916, 1.073),
  );
  bar(36, [43, 52, 55, 59, 62, 59, 55], line, time(0.836, 1.049));
  bar(
    41,
    [48, 53, 57, 60, 64, 60],
    [
      [0, 65, 2],
      [2, 69, 1],
      [3, 72, 3],
      [6, 69, 1],
      [7, 65, 1],
    ],
    time(0.801, 1.079),
  );
  bar(
    31,
    [43, 50, 55, 59, 62, 55],
    [
      [0, 64, 1.5],
      [1.5, 67, 0.5],
      [2, 71, 2],
      [4, 69, 2],
      [6, 62, 2],
    ],
    time(0.873, 1.106),
  );
  bar(
    36,
    [43, 48, 52, 55, 60, 64],
    [
      [0, [60, 64, 67], 4],
      [5, 72, 3, 0.743],
      [7.24, 79, 3, 0.56],
    ],
    time(0.778, 1.224),
  );
  return finish();
}

function winter() {
  // A quiet piano setting of the traditional melody in C.
  const { bar, finish } = book('Astro del ciel', 0.387);
  const first = [
    [0, 67, 1.5],
    [1.5, 69, 0.5],
    [2, 67, 1],
    [3, 64, 3],
  ];
  const turn = [
    [0, 69, 1.5],
    [1.5, 69, 0.5],
    [2, 72, 1],
    [3, 71, 1.5],
    [4.5, 69, 0.5],
    [5, 67, 1],
  ];
  const tail = [
    [0, 69, 1.5],
    [1.5, 67, 0.5],
    [2, 65, 1],
    [3, 64, 3],
  ];
  bar(36, [43, 52, 55, 60, 55], first, { vol: 0.889 });
  bar(40, [48, 52, 55, 60, 55], first, { vol: 0.808, pace: 1.057 });
  bar(
    43,
    [50, 59, 62, 65, 62],
    [
      [0, 74, 2],
      [2, 74, 1],
      [3, 71, 3],
    ],
  );
  bar(
    36,
    [43, 52, 55, 60, 64],
    [
      [0, 72, 2],
      [2, 72, 1],
      [3, 67, 3],
    ],
    { pace: 1.068 },
  );
  bar(41, [48, 53, 57, 60, 57], turn);
  bar(40, [48, 55, 60, 55, 52], tail, { pace: 1.041 });
  bar(41, [48, 53, 57, 60, 57], turn, { vol: 1.008 });
  bar(36, [43, 52, 55, 60, 55], tail, { pace: 1.086 });
  bar(
    43,
    [47, 50, 55, 59, 62],
    [
      [0, 74, 2],
      [2, 74, 1],
      [3, 77, 1.5],
      [4.5, 74, 0.5],
      [5, 71, 1],
    ],
    { vol: 1.07 },
  );
  bar(
    36,
    [43, 52, 55, 60, 64],
    [
      [0, [64, 72], 3],
      [3, [67, 76], 3],
    ],
    { pace: 1.119 },
  );
  bar(
    36,
    [43, 52, 55, 60, 55],
    [
      [0, [67, 72], 3],
      [3, 67, 1],
      [4, 64, 1],
      [5, 67, 1],
    ],
    { vol: 0.882, pace: 1.076 },
  );
  bar(
    43,
    [50, 55, 59, 53],
    [
      [0, 65, 1.5],
      [1.5, 62, 0.5],
      [2, 59, 1],
      [3, 62, 3],
    ],
    { vol: 0.829, pace: 1.17 },
  );
  bar(
    36,
    [43, 48, 52, 55],
    [
      [0, [52, 60], 6],
      [3, 64, 2, 0.54],
      [4, 72, 3, 0.421],
    ],
    { vol: 0.787, pace: 1.31 },
  );
  return finish();
}
function waltz() {
  const { bar, finish } = book('Il valzer delle renne', 0.219);
  const riff = [
    [0, 74, 1],
    [1, 71, 1],
    [2, 67, 2],
    [4, 71, 2],
  ];
  const step = [
    [0, 72, 1],
    [1, 69, 1],
    [2, 66, 2],
    [4, 69, 2],
  ];
  const t = (vol = 1, pace = 1) => ({ pluck: true, vol, pace });
  bar(43, [55, 59, 62], riff, t(0.941));
  bar(38, [54, 57, 60], step, t(0.911));
  bar(
    43,
    [55, 59, 62],
    [
      [0, 71, 1],
      [1, 74, 1],
      [2, 79, 2],
      [4, 78, 2],
    ],
    t(),
  );
  bar(
    40,
    [52, 55, 59],
    [
      [0, 76, 3],
      [3, 74, 1],
      [4, 71, 2],
    ],
    t(0.964, 1.037),
  );
  bar(
    36,
    [52, 55, 60],
    [
      [0, 72, 1],
      [1, 76, 1],
      [2, 79, 2],
      [4, 76, 2],
    ],
    t(1.021),
  );
  bar(
    43,
    [55, 59, 62],
    [
      [0, 71, 1],
      [1, 74, 1],
      [2, 79, 2],
      [4, 74, 2],
    ],
    t(),
  );
  bar(
    45,
    [52, 57, 60],
    [
      [0, 69, 1],
      [1, 72, 1],
      [2, 76, 1],
      [3, 74, 1],
      [4, 72, 1],
      [5, 71, 1],
    ],
    t(0.956),
  );
  bar(
    38,
    [54, 57, 60],
    [
      [0, 69, 3],
      [4, 66, 2],
    ],
    t(0.907, 1.101),
  );
  bar(43, [55, 59, 62], riff, t());
  bar(38, [54, 57, 60], step, t());
  bar(
    43,
    [55, 59, 62],
    [
      [0, 71, 1],
      [1, 74, 1],
      [2, 79, 2],
      [4, 81, 2],
    ],
    t(1.071),
  );
  bar(
    47,
    [54, 59, 62],
    [
      [0, 83, 2],
      [2, 81, 1],
      [3, 79, 1],
      [4, 78, 2],
    ],
    t(1.033),
  );
  bar(
    36,
    [52, 55, 60],
    [
      [0, 76, 2],
      [2, 79, 3],
      [5, 76, 1],
    ],
    t(),
  );
  bar(
    43,
    [55, 59, 62],
    [
      [0, 74, 2],
      [2, 79, 3],
      [5, 74, 1],
    ],
    t(),
  );
  bar(
    38,
    [54, 57, 60],
    [
      [0, 72, 1],
      [1, 71, 1],
      [2, 69, 1],
      [3, 74, 1],
      [4, 78, 2],
    ],
    t(1, 1.079),
  );
  bar(
    31,
    [43, 55, 59],
    [
      [0, [71, 74, 79], 2],
      [2.5, 67, 1.5],
      [4.28, [55, 59, 62, 67], 3],
    ],
    t(0.997, 1.172),
  );
  return finish();
}
export const melodies = [bridge(), waltz(), winter()];
export function rollTime(s) {
  const cue = s.piano;
  return cue ? (cue.time || 0) + (cue.run ? s.t - cue.at : 0) : -1;
}
const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
export function keyTravel(values, s) {
  values.fill(0);
  const cue = s.piano;
  if (!cue) return false;
  const now = rollTime(s);
  function stroke(note, t, dur) {
    if (t < -0.027 || t > dur + 0.093) return;
    values[note] = max(values[note], smooth((t + 0.027) * 21.6) * smooth((dur + 0.093 - t) * 10.753));
  }
  if (cue.run) {
    for (const [at, n, hold] of melodies[cue.score].notes) {
      if (at > now + 0.036) break;
      stroke(n, now - at, hold);
    }
  }
  for (const [k, n] of Object.entries(cue.manual || {})) stroke(+k, s.t - n.begin, n.end - n.begin);
  return cue.run && now >= 0 && now < melodies[cue.score].seconds;
}

// The paper advances past a brass tracker bar at 53 mm/s. Each note cuts
// one slot. Its width is fixed and its length follows the damper duration.
export function perforate(vertices, score, time) {
  const capacity = vertices.length / 12;
  let index = 0;
  for (const [at, n, duration] of melodies[score].notes) {
    const lower = 0.04 + (at - time) * 0.053;
    if (lower > 0.299) break;
    const upper = lower + 0.053 * duration;
    if (upper < 0.001) continue;
    const x = (n - 64.5) * 0.00378,
      left = x - 0.001477,
      right = x + 0.001477;
    const lo = max(0.001, lower),
      hi = min(0.299, upper);
    for (const k of [left, 0, lo, right, 0, lo, right, 0, hi, left, 0, hi]) vertices[index++] = k;
  }
  if (index > capacity * 12) throw new Error('Paper capacity');
  vertices.fill(0, index);
  return index / 12;
}
