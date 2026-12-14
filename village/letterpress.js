import { stamp, engraving } from './postage.js';
import { paper, lettering, fixedBorder, bouquet, cancel, inks } from './stationery.js';
const { min, max, PI, hypot, sin, cos, round, floor, sqrt } = Math;
const serif = "Georgia,'Times New Roman',serif";
const sans = "Avenir,'Helvetica Neue',Arial,sans-serif";
const script = "'Snell Roundhand','Apple Chancery','Segoe Script','URW Chancery L',Georgia,serif";
const fir = '#194a3b',
  moss = '#438061',
  wine = '#922624',
  scarlet = '#be3523',
  oak = '#633420',
  brown = '#9d592f',
  amber = '#d38124',
  sun = '#efb743',
  night = '#193451',
  blue = '#397497',
  cream = '#fff0c8',
  ice = '#a2c6cd';
export const width = 924,
  height = 639;
export const pencils = [wine, fir, '#214f79', '#d17816', '#764581', '#3c2923'];
export const subjects = ['fir', 'robin', 'cabin', 'deer', 'ginger', 'flake'];
export const signs = {
  fir: ['Abete', 'Fir tree'],
  robin: ['Pettirosso', 'Robin'],
  cabin: ['Casetta', 'Cottage'],
  deer: ['Renna', 'Reindeer'],
  ginger: ['Zenzero', 'Ginger'],
  flake: ['Fiocco di neve', 'Snowflake'],
};
export const requests = [
  {
    mode: 'clear',
    row: 'planetarium',
    names: ['Aurora', 'Aurora'],
    wish: ['vorrei vedere l’aurora sopra il ponte.', 'I would love to see the northern lights.'],
    note: [
      'Ho portato la tua stella fuori dalla bottega per vederla meglio. Si è alzata in punta di piedi e ha tirato un filo verde dal cielo.\nSul ponte lo vedrai ondeggiare. Tienilo per un capo. Io tengo l’altro.',
      'I took your star outside the workshop for a better look. It stood on tiptoe and pulled a green thread from the sky.\nYou can see it dancing over the bridge. Hold on to one end. I’ll hold the other.',
    ],
    ending: ['Ci vediamo sul ponte,', 'See you on the bridge,'],
  },
  {
    mode: 'snow',
    row: 'seeds',
    names: ['Neve', 'Snow'],
    wish: ['vorrei che nevicasse su tutto il villaggio.', 'I wish it would snow all over the village.'],
    note: [
      'Nora ha posato la tua busta sul tavolo e un fiocco è caduto proprio sulla stella. Prima che si sciogliesse ho fatto in tempo a copiarlo.\nMentre attraversi il ponte, guarda bene. Uno di quei fiocchi l’ho disegnato io per te.',
      'As Nora set your letter on my desk, a snowflake landed right on the star. I copied it just before it melted.\nLook closely when you cross the bridge. I drew one of those snowflakes especially for you.',
    ],
    ending: ['Con un abbraccio,', 'With a big hug,'],
  },
  {
    mode: 'dawn',
    row: 'carrot',
    names: ['Alba', 'Dawn'],
    wish: [
      'vorrei vedere il sole che sorge sui tetti.',
      'I wish I could see the sun rise over the rooftops.',
    ],
    note: [
      'Stamattina ho preso in prestito un po’ d’oro dalla tua stella. L’ho mescolato con il rosa che era rimasto sul pennello degli elfi.\nCannella ha intinto il naso nel colore. Sul ponte vedrai dove l’abbiamo steso ad asciugare.',
      'This morning I borrowed a little gold from your star. I mixed it with the pink left on the elves’ paintbrush.\nCinnamon dipped her nose in the paint. Look up from the bridge to see where we hung it out to dry.',
    ],
    ending: ['Buon Natale,', 'Merry Christmas,'],
  },
  {
    mode: 'midnight',
    row: 'bell',
    names: ['Slitta', 'Sleigh'],
    wish: ['vorrei vederti passare davanti alla luna.', 'I wish I could see you fly across the moon.'],
    note: [
      'Ho fissato il tuo disegno al sedile della slitta. La tua stella mi farà da bussola quando la neve coprirà le strade.\nSe senti un tintinnio, guarda la luna. Ti saluterò agitando il guanto rosso.',
      'I pinned your drawing to the seat of my sleigh. Your star will be my compass when the snow hides the roads.\nListen for the bells and look up at the moon. I’ll wave to you with my red mitten.',
    ],
    ending: ['A mezzanotte,', 'See you at midnight,'],
  },
];
function rng(seed) {
  let s = seed >>> 0;
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
}
export function vignette(ctx, id, x, y, size, angle = 0) {
  const { mark, line, star, dot, oval, place } = engraving(ctx);
  place(
    x,
    y,
    size / 100,
    () => {
      ctx.lineCap = ctx.lineJoin = 'round';
      if (id === 'fir') {
        oval(0, 42, 38, 4, '#6496b34f');
        mark('M-6 28L-5 44L5 46L7 25Z', oak);
        for (let j = 2; j >= 0; j--) {
          const r = 0.64 + 0.29 * j;
          place(0, 6 + j * 15, r, () => {
            mark(
              'M-28 1Q-9 -16 -1 -43Q11 -15 29 1L12 -3L19 5L4 2L0 8L-11 0L-20 4L-16 -3Z',
              j === 1 ? '#22664f' : fir,
              night,
              1.3,
            );
            mark('M-19 -9Q-5 -24 -2 -39Q5 -21 19 -9L3 -15L7 -9L-4 -15L-11 -7L-10 -14Z', moss);
            line('M-15 -13Q-9 -14 -5 -21T-1 -37', cream, 2.14);
            line('M-14 -7Q-2 0 16 -14', sun, 1.46);
          });
        }
        for (const [x, y, j] of [
          [-8, -10, 0],
          [6, -7, 1],
          [-1, 8, 1],
          [13, 3, 0],
          [-13, 12, 0],
          [20, 23, 1],
          [-4, 27, 0],
          [-20, 27, 1],
          [6, 19, 0],
        ]) {
          dot(x, y, 3.54, j ? sun : '#cc2f1e', j ? amber : wine, 1);
          dot(x - 1, y - 1, 1.13, cream);
        }
        star(-0.69, -31, 12, amber, 5, 0.464);
        star(-1.3, -32, 9, sun, 5, 0.429);
      } else if (id === 'robin') {
        line('M-44 36Q-12 30 2 34T47 20M-31 34L-40 25M27 29L39 37M29 27L23 18', oak, 4.12);
        line('M31 25L44 14M34 22L49 22M30 27L48 31', fir, 3.1);
        dot(33, 24, 4.27, scarlet, wine, 1);
        dot(41, 25, 4.3, scarlet, wine, 1);
        line('M-9 13L-7 32L-14 35M2 14L7 32L14 34', night, 2.4);
        mark('M-19 6L-48 18Q-48 24 -41 27L-14 20Z', oak);
        mark('M-31 7Q-31 -26 11 -32Q31 -32 31 -6L40 -1L31 2C28 35 -18 31 -31 7Z', '#f0c492', oak, 2.39);
        mark('M-29 1Q-19 -35 10 -32Q29 -33 29 -15Q19 -24 7 -19Q-3 -18 -3 -3Z', '#985135');
        oval(12, 1, 16.9, 19.1, '#d85020', null, 0, 0.481);
        oval(15, -3, 13.4, 12.41, '#ed732d');
        mark('M-3 -11Q-19 -16 -39 13Q-5 15 0 1Z', '#70402d', oak, 1.42);
        line('M-30 9L-15 -3M-21 9L-10 0M-12 8L-5 4', '#c98748', 2.4);
        mark('M23 -11L42 -7L26 -4Z', night);
        dot(18, -16, 4.41, night);
        dot(19, -17, 1.4, cream);
        star(-25, -26, 8.5, amber);
      } else if (id === 'cabin') {
        oval(0, 34, 48, 5, '#5990ab68');
        mark('M-36 35L-36 0L-4 -34L34 -4L35 35Z', '#9a3723', oak, 2.3);
        mark('M18 1L37 -2L39 32L18 36Z', oak);
        mark('M16 -24L15 -38H26V-14Z', brown, oak, 2);
        line('M13 -38H29', cream, 4.7);
        mark('M-45 0L-7 -38L16 -37L46 -5L18 -2L-7 -26L-38 4Z', fir, night, 1.82);
        mark('M-44 -4L-9 -39L16 -39L45 -8L21 -6L-7 -31L-40 1Z', '#fffcdf');
        line('M-39 1L-7 -28L19 -3', sun, 2.12);
        mark('M-12 35V9Q-6 3 2 10V35Z', fir, oak, 2);
        dot(-1, 23, 1.57, sun);
        for (const [u, v] of [
          [-25, 17],
          [12, 16],
          [29, 14],
          [-7, -9],
        ]) {
          place(u, v, 1, () => {
            mark('M-6 -7H6V7H-6Z', sun, oak, 2);
            line('M0 -7V7M-6 0H6', brown, 1.37);
            line('M-6 7H6', cream, 1.67);
          });
        }
        line('M22 -45C31 -68 43 -33 54 -51', '#587994', 2.6);
        star(-38, -31, 6.81, amber);
      } else if (id === 'deer') {
        for (const side of [-1, 1]) {
          place(
            0,
            1,
            1,
            () => {
              line('M11 -14Q38 -27 24 -49M25 -28L43 -34L47 -41M29 -41L19 -44', oak, 3.53);
              mark('M16 -19Q22 -30 42 -18Q33 -1 19 -5Z', brown, oak, 2);
              mark('M22 -15Q33 -18 35 -15L21 -9Z', '#e7a276');
            },
            0,
            side < 0,
          );
        }
        mark('M-24 -6C-24 -36 24 -36 24 -6L18 18Q0 41 -18 16Z', '#bf7445', oak, 2.25);
        oval(0, 14, 17, 13, '#f3d19a');
        for (let u of [-12, 12]) {
          dot(u, -3, 3.17, night);
          dot(u - 0.45, -4, 1.23, cream);
        }
        line('M-25 20Q-2 39 22 21L21 34Q-3 44 -24 30Z', wine, 6);
        oval(0, 10, 8.4, 5.9, scarlet, wine, 1.51);
        oval(-3, 8, 3, 1.2, cream);
        line('M-5 17Q0 22 5 17', oak, 1.38);
        dot(-1, 36, 6.69, sun, brown, 1.37);
        line('M-2 40L0 37L4 39', oak, 1.3);
      } else if (id === 'ginger') {
        oval(-2, 33, 45, 5, '#4e789648');
        mark('M-41 19Q-43 -15 -3 -12Q34 -14 33 20L19 31H-30Z', '#c46a2d', oak, 1.9);
        line('M-30 -3L-23 7M-20 -7L-15 2M-8 -8L-5 -3', brown, 4);
        mark(
          'M-10 -12L-11 -32L4 -25Q14 -29 23 -25L38 -37L35 -11C42 7 28 16 15 16Q-17 17 -10 -12Z',
          '#d5803b',
          oak,
          2.3,
        );
        mark('M-5 -25L-5 -17L1 -21ZM26 -20L34 -29L32 -17Z', '#ffae8b');
        for (let x of [6, 14, 22]) line('M' + x + ' -24l-3 8', brown, 3.4);
        oval(13, 5, 16, 8, '#fbe8c7');
        line('M-3 -6Q2 -1 7 -6M18 -6Q23 -1 28 -6', night, 2.1);
        line('M11 1H15L12 3ZM12 3L12 6M-3 2L-18 0M-2 5L-18 7M27 2L43 -1M27 5L42 9', oak, 1.47);
        line('M-36 10C-43 36 -7 33 15 25S36 25 37 10', brown, 15);
        line('M-36 10C-43 36 -7 33 15 25S36 25 37 10', '#d77d32', 10.71);
        for (let [x, y] of [
          [-23, 26],
          [-11, 28],
          [2, 27],
          [26, 22],
        ])
          line('M' + x + ' ' + y + 'l-3 -9', brown, 3.4);
      } else if (id === 'flake') {
        for (let j = 0; j < 6; j++) {
          place(
            0,
            0,
            1,
            () => {
              line('M0 0V-45M-10 -38L0 -29L11 -38M-13 -24L0 -15L13 -24', blue, 3.4);
              dot(0, -45, 3.7, ice, blue, 1.4);
              dot(0, -28, 3.1, cream, blue, 1.4);
            },
            (j * PI) / 3,
          );
        }
        star(0, 0, 13, blue, 6, 0.627);
        star(0, 0, 8.4, cream, 6, 0.681);
      }
    },
    angle,
  );
}

function wishStar(ctx, x, y, r) {
  const { mark, star, line, place, dot } = engraving(ctx);
  place(
    x,
    y,
    r / 61,
    () => {
      const halo = ctx.createRadialGradient(0, 0, 10, 0, 0, 96);
      halo.addColorStop(0, '#ffb91cb3');
      halo.addColorStop(1, '#ffcb3611');
      dot(0, 0, 95, halo);
      for (let i = 0; i < 15; i++) {
        place(0, 0, 1, () => line('M0 -68V-81', i % 3 ? amber : '#ac6332', 1.8), (i * 2 * PI) / 15);
      }
      const p = new Path2D();
      for (let i = 0; i <= 10; i++) {
        const a = -PI / 2 + i * PI * 0.2,
          d = (i % 2 ? 0.449 : 1) * 60;
        p[i ? 'lineTo' : 'moveTo'](cos(a) * d, sin(a) * d);
      }
      mark(p, sun, '#a45213', 5.31);
      star(-1, -1, 50, '#ffdc72', 5, 0.427);
      for (let j = 0; j < 5; j++)
        place(
          0,
          0,
          1,
          () => mark('M0 0L0 -56L15 -21Z', j === 0 || j === 4 ? '#fff5b4' : '#d18a1c'),
          j * PI * 0.4,
        );
      star(0, 0, 19, cream, 5, 0.478);
      for (const [a, b, r] of [
        [-83, -24, 8],
        [-59, 68, 6],
        [-85, 23, 4.7],
        [70, -54, 5.3],
      ]) {
        star(a, b, r, amber);
      }
    },
    0.116,
  );
}
function fringe(ctx, w, h) {
  const { line, dot, star, place, oval } = engraving(ctx);
  fixedBorder(ctx, w, h, inks[0]);
  for (let i = 0; i < 4; i++) {
    const [x, y, a] = [
      [0, 0, 0],
      [w, 0, PI / 2],
      [w, h, PI],
      [0, h, -PI / 2],
    ][i];
    place(
      x,
      y,
      1,
      () => {
        line('M24 99Q25 37 40 36Q43 30 55 31L93 27M30 90Q27 35 67 31', brown, 1.8);
        for (let j = 0; j < 5; j++) {
          const k = 29 + j * 9;
          oval(27, k + 14, 4.9, 10 - j * 0.524, j % 2 ? moss : fir, null, 0, 0.4);
          oval(k + 18, 26, 10 - j * 0.36, 4.42, j % 2 ? fir : moss, null, 0, 0.41);
        }
        dot(40, 39, 7, scarlet, wine, 1);
        dot(35, 47, 5.7, wine);
        dot(49, 33, 5.47, wine);
        dot(38, 36, 2.1, cream);
        star(56, 58, 8, amber, 5, 0.416);
      },
      a,
    );
  }
}
function contain(canvas, w, h, wanted) {
  const q = round(wanted);
  const height = round((q * h) / w);
  if (canvas.width !== q || canvas.height !== height) {
    canvas.width = q;
    canvas.height = height;
  }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(q / w, 0, 0, height / h, 0, 0);
  ctx.clearRect(0, 0, w, h);
  ctx.lineJoin = ctx.lineCap = 'round';
  return ctx;
}
export function face(canvas, lang = 'it', wish = 0, message = '', size = 1848) {
  const w = width,
    h = height,
    ctx = contain(canvas, w, h, size);
  const { line, star, place, dot, rect } = engraving(ctx);
  paper(ctx, w, h);
  fringe(ctx, w, h);
  const en = lang === 'en',
    entry = requests[wish];
  const sign = en ? 'Dear Santa,' : 'Caro Babbo Natale,';
  lettering(ctx, sign, 381, 74, 589, 50, serif, wine, 'italic 500', 0.32);
  lettering(ctx, entry.wish[Number(en)], 381, 127, 558, 27.3, serif, fir, 'italic');
  for (const a of [-1, 1]) {
    place(
      382,
      159,
      1,
      () => {
        line('M19 0H224', brown, 1.3);
        line('M52 5H151', amber, 0.78);
        dot(12, 0, 2.66, amber);
        star(234, 0, 5.9, amber);
      },
      0,
      a < 0,
    );
  }
  star(382, 159, 8.2, amber, 8, 0.411);
  const r = rng(584538);
  for (let i = 0; i < 31; i++) {
    let x = 101 + r() * 702,
      y = 122 + r() * 374;
    if ((x > 129 && x < 711 && y < 176) || y > 444) continue;
    ctx.globalAlpha = 0.258 + r() * 0.238;
    star(x, y, 2.39 + 5 * r(), i % 3 ? amber : blue, 4, 0.271);
  }
  ctx.globalAlpha = 1;
  wishStar(ctx, 754, 131, 76);
  const label = message.trim();
  if (label) {
    lettering(ctx, label, 462, 550, 762, 34, serif, night, 'italic');
    line('M104 579H820', brown, 0.81);
  }
  lettering(
    ctx,
    en ? '24 DECEMBER     ✧     NORTH POLE POST' : '24 DICEMBRE     ✧     POSTE DEL POLO NORD',
    462,
    602,
    622,
    15,
    sans,
    fir,
    '600',
    3.13,
  );
  return canvas;
}

const gap = (a, b) => hypot(a[0] - b[0], a[1] - b[1]);
function charcoal(ctx, op) {
  const samples = op.path;
  if (!samples.length) return;
  const tone = pencils[op.ink],
    size = op.size;
  ctx.save();
  ctx.strokeStyle = ctx.fillStyle = tone;
  ctx.lineJoin = ctx.lineCap = 'round';
  let a = samples[0],
    previous = a;
  const r = rng(37 + floor(a[0] + a[1] * 3.7));
  ctx.globalAlpha = 0.914;
  ctx.beginPath();
  ctx.arc(a[0], a[1], size * (a[2] || 0.87) * 0.462, 0, 2 * PI);
  ctx.fill();
  for (let i = 1; i < samples.length; i++) {
    const here = samples[i],
      next = samples[i + 1] || here;
    const end = [(here[0] + next[0]) * 0.5, (here[1] + next[1]) * 0.5];
    const radius = size * (here[2] || 0.87);
    ctx.beginPath();
    ctx.moveTo(previous[0], previous[1]);
    ctx.quadraticCurveTo(here[0], here[1], ...end);
    ctx.lineWidth = radius;
    ctx.globalAlpha = 0.795 + 0.144 * r();
    ctx.stroke();
    if (gap(previous, end) > 0.327) {
      const length = min(42, Math.round(gap(previous, end) * 1.21));
      for (let j = 0; j < length; j++) {
        const k = r(),
          x = previous[0] * (1 - k) + k * end[0],
          y = previous[1] * (1 - k) + k * end[1];
        ctx.globalAlpha = 0.13 + 0.171 * r();
        ctx.fillRect(
          x + (r() - 0.53) * radius * 1.38,
          y + (r() - 0.5) * radius * 1.31,
          r() + 0.24,
          r() * 1.7 + 0.23,
        );
      }
    }
    previous = end;
  }
  ctx.restore();
}
export function art(ctx, layers) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(44, 177, width - 88, 345);
  ctx.clip();
  const begin = layers.findLastIndex((a) => a.type === 'clear') + 1;
  for (let i = begin; i < layers.length; i++) {
    const mark = layers[i];
    if (mark.type === 'pencil') charcoal(ctx, mark);
    if (mark.type === 'sticker') vignette(ctx, mark.id, mark.x, mark.y, mark.size, mark.angle);
  }
  ctx.restore();
}
export function artwork(canvas, design, size = 1848, base = null) {
  const { lang, wish, note, marks } = design;
  const ctx = contain(canvas, width, height, size);
  if (base) ctx.drawImage(base, 0, 0, width, height);
  else face(canvas, lang, wish, note, size);
  art(ctx, marks);
  return canvas;
}
export function vignetteSet(wish) {
  const options = [
    [
      ['fir', 177, 378, 217, -0.04],
      ['cabin', 383, 351, 281, 0.012],
      ['fir', 549, 390, 154, 0.06],
      ['robin', 711, 398, 146, -0.107],
      ['flake', 623, 279, 67, 0.12],
      ['flake', 229, 225, 47, 0.33],
    ],
    [
      ['flake', 161, 257, 123, 0.06],
      ['flake', 569, 238, 93, 0.13],
      ['fir', 339, 366, 265, 0.031],
      ['robin', 481, 415, 162, -0.123],
      ['fir', 701, 372, 222, -0.032],
      ['flake', 161, 387, 48, 0.213],
    ],
    [
      ['fir', 154, 391, 165, -0.06],
      ['deer', 356, 359, 237, 0.072],
      ['ginger', 583, 408, 173, -0.045],
      ['fir', 747, 322, 207, 0.024],
      ['flake', 542, 248, 62, 0.32],
    ],
    [
      ['deer', 195, 352, 202, -0.103],
      ['deer', 386, 345, 193, 0.066],
      ['deer', 592, 336, 189, 0.151],
      ['fir', 751, 395, 167, 0.04],
      ['flake', 474, 231, 51, 0.031],
    ],
  ];
  return options[wish].map(([id, x, y, size, angle]) => ({ type: 'sticker', id, x, y, size, angle }));
}
function paragraph(ctx, text, x, y, measure, size, lead) {
  ctx.save();
  ctx.font = 'italic ' + size + 'px ' + serif;
  ctx.fillStyle = '#372720';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  const rows = text.split('\n');
  for (let i = 0; i < rows.length; i++) {
    let row = '';
    for (const word of rows[i].split(' ')) {
      if (row && ctx.measureText(row + ' ' + word).width > measure) {
        ctx.fillText(row, x, y);
        row = '';
        y += lead;
      }
      row += (row ? ' ' : '') + word;
    }
    if (row) ctx.fillText(row, x, y);
    if (i < rows.length - 1) y += lead * 1.37;
  }
  ctx.restore();
  return y;
}
export function waxSeal(ctx, x, y, k = 1) {
  const { place, line, dot, mark, star } = engraving(ctx);
  place(
    x,
    y,
    k,
    () => {
      const profile = new Path2D();
      for (let i = 0; i <= 144; i++) {
        const t = (i * PI) / 72;
        const r =
          54 + 1.52 * cos(7 * t) + 2.64 * sin(5 * t) + 1.62 * sin(3 * t + 0.47) + 0.56 * cos(16 * t);
        const a = r * cos(t),
          b = r * sin(t);
        if (i) profile.lineTo(a, b);
        else profile.moveTo(a, b);
      }
      profile.closePath();
      const gloss = ctx.createLinearGradient(-34, -63, 28, 69);
      for (const [p, c] of [
        [0, '#ff8557'],
        [0.11, '#aa1611'],
        [0.379, '#cf3619'],
        [0.478, '#922220'],
        [0.679, '#7c1111'],
        [0.94, '#ce3d22'],
        [1, '#721812'],
      ])
        gloss.addColorStop(p, c);
      ctx.save();
      ctx.translate(1, 3);
      ctx.shadowColor = '#21060480';
      ctx.shadowBlur = 6 * k;
      ctx.shadowOffsetY = 3 * k;
      mark(profile, '#5b0d0e', '#710b09', 2.24);
      ctx.restore();
      mark(profile, gloss, '#841412', 1.4);
      for (const [r, c, b] of [
        [45, '#511211', 1.8],
        [43, '#e75e36', 1.71],
        [40, '#6f0a08', 0.93],
        [31, '#eb5837', 1.8],
      ]) {
        dot(0, 0, r, null, c, b);
      }
      star(0.44, 2, 29, '#490509', 8, 0.314);
      star(0, 0, 29, '#ee6d3f', 8, 0.339);
      star(0, 1, 24, '#ad2618', 8, 0.349);
      star(0, -1, 17, '#ffd57b', 8, 0.324);
      for (let i = 0; i < 24; i++) {
        const a = (i * PI) / 12;
        dot(36 * cos(a), 36 * sin(a), 1.47, i % 6 === 0 ? '#ffe272' : '#ed8054');
      }
      line('M-29 -40Q-5 -54 14 -47', '#ffc992', 1.4);
    },
    -0.241,
  );
}
export function reply(canvas, letter, lang, wish, size = 2480) {
  const w = 1000,
    h = (w * 3508) / 2480,
    ctx = contain(canvas, w, h, size);
  const req = requests[wish],
    en = lang === 'en',
    i = Number(en);
  const { star, line, place, dot, rect, mark } = engraving(ctx);
  paper(ctx, w, h);
  ctx.save();
  ctx.translate(17, 17);
  fixedBorder(ctx, w - 34, h - 34, inks[1]);
  ctx.restore();
  lettering(ctx, en ? 'NORTH POLE POST' : 'POSTE DEL POLO NORD', 488, 93, 556, 19, sans, fir, '700', 5.7);
  lettering(
    ctx,
    en ? 'From Santa’s desk' : 'Dal tavolo di Babbo Natale',
    493,
    166,
    674,
    49,
    serif,
    wine,
    '500',
    -0.6,
  );
  line('M198 218H464M538 218H804', brown, 1.6);
  for (let s of [-1, 1]) {
    star(500 + s * 23, 218, 6, amber, 5, 0.407);
    dot(500 + s * 289, 218, 2.5, wine);
  }
  star(500, 218, 13, amber, 8, 0.337);
  bouquet(ctx, 107, 153, 0.659);
  place(
    880,
    134,
    0.976,
    () => {
      stamp(ctx, req.row, 0, 0, 99, lang, { shadow: false });
      cancel(ctx, -41, 18, 53, lang, -0.32, false);
    },
    0.114,
  );
  const bottom = paragraph(ctx, req.note[i], 105, 293, 790, 34.3, 48);
  const base = max(624, bottom + 77);
  lettering(ctx, req.ending[i], 661, base, 456, 30, serif, fir, 'italic');
  ctx.save();
  ctx.translate(669, base + 62);
  ctx.rotate(-0.083);
  lettering(ctx, en ? 'Santa Claus' : 'Babbo Natale', 0, 0, 489, 65, script, wine, 'italic 500');
  line('M-159 43Q38 16 195 36Q123 28 7 48', wine, 1.68);
  ctx.restore();
  waxSeal(ctx, 207, base + 12, 1.135);
  ctx.save();
  ctx.translate(w * 0.5, h - 377);
  ctx.rotate(-0.041);
  ctx.shadowOffsetY = 0.008 * size;
  ctx.shadowOffsetX = 0.001 * size;
  ctx.shadowBlur = 0.016 * size;
  ctx.shadowColor = '#341b1166';
  ctx.drawImage(letter, -350, -242, 700, (700 * height) / width);
  ctx.restore();
  place(
    500,
    h - 617,
    0.827,
    () => {
      mark('M-35 -14H36L28 -7L36 -1L31 5L36 12H-33L-27 4L-36 1L-30 -6Z', '#ddbb7d84');
      line('M-29 5L31 -9M-21 7L28 -4', '#feffe966', 1.3);
    },
    -0.151,
  );
  cancel(ctx, 849, h - 205, 65, lang, -0.178, false);
  const footer = en ? '24 DECEMBER     •     CHRISTMAS EVE' : '24 DICEMBRE     •     LA VIGILIA';
  lettering(ctx, footer, 500, h - 76, 674, 19, sans, fir, '600', 4.84);
  for (const t of [-1, 1]) star(500 + t * 286, h - 76, 9, amber, 8, 0.378);
  return { bottom, base, width: canvas.width, height: canvas.height };
}
export function signature(data) {
  return String(data)
    .replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 96);
}
