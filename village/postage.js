// Each plate uses a 120 by 144 print area. The shape and the registration
// lines are shared between the map, the postcard and the album proof.
export const series = [
  [
    'seeds',
    'robin',
    'Il pettirosso',
    'The robin',
    'Offri i semi al pettirosso sul ponte.',
    'Feed the robin on the bridge.',
    '#19544f',
  ],
  [
    'carrot',
    'crossing',
    'Le renne',
    'The reindeer',
    'Offri una carota a una delle renne.',
    'Offer a carrot to one of the reindeer.',
    '#873229',
  ],
  [
    'station',
    'station',
    'L’espresso',
    'The express',
    'Sali sul treno alla Stazione.',
    'Board the train at the station.',
    '#17554f',
  ],
  [
    'mail',
    'mail',
    'La letterina',
    'The letter',
    'Spedisci una letterina a Babbo Natale.',
    'Post a letter to Santa.',
    '#902628',
  ],
  [
    'planetarium',
    'Harbour',
    'Le stelle',
    'The stars',
    'Accendi il planetario al Porto.',
    'Light up the planetarium at the harbor.',
    '#183a62',
  ],
  [
    'weave',
    'Weavers',
    'Il telaio',
    'The loom',
    'Aziona il telaio alla Tessitura.',
    'Start the loom in the weaving mill.',
    '#842136',
  ],
  [
    'glazePot',
    'Potters',
    'La ceramica',
    'The pottery',
    'Smalta un vaso alla Ceramica.',
    'Glaze a vase in the pottery studio.',
    '#243862',
  ],
  [
    'piano',
    'Tavern',
    'La musica',
    'The music',
    'Suona il pianoforte in Osteria.',
    'Play the piano at the tavern.',
    '#4c2941',
  ],
  [
    'ginger',
    'Inn',
    'Zenzero',
    'Ginger',
    'Accarezza il gatto in Locanda.',
    'Pet the cat at the inn.',
    '#18504a',
  ],
  [
    'stoke',
    'fireside',
    'Il camino',
    'The hearth',
    'Ravviva il fuoco nella Locanda.',
    'Stoke the fire at the inn.',
    '#842529',
  ],
  [
    'sleigh',
    'sleigh',
    'La slitta',
    'The sleigh',
    'Sali sulla slitta per volare sopra i tetti.',
    'Board the sleigh to fly over the rooftops.',
    '#153d59',
  ],
  [
    'bell',
    'bell',
    'Mezzanotte',
    'Midnight',
    'Suona la campana della piazza.',
    'Ring the bell in the square.',
    '#19464e',
  ],
];
export const jubilee = ['star', 'start', 'La Vigilia', 'Christmas Eve', '', '', '#684021'];
export const printByName = Object.fromEntries([...series, jubilee].map((row) => [row[0], row]));
const { PI, sin, cos, min, max } = Math;
const ivory = '#fff4d7',
  paper = '#fbefd2',
  saffron = '#eeb856',
  light = '#ffdf98',
  vermilion = '#b52d29',
  wine = '#681f21',
  ink = '#1b2634',
  fir = '#153e38',
  jade = '#297461',
  spruce = '#17545a',
  ginger = '#d56c32',
  earth = '#773926',
  umber = '#a25c32',
  copper = '#d79753',
  pearl = '#fff9e9';
const pathCache = new Map();
function cut(d) {
  if (typeof d !== 'string') return d;
  if (!pathCache.has(d)) pathCache.set(d, new Path2D(d));
  return pathCache.get(d);
}
export function engraving(ctx) {
  function mark(d, colour, outline, width = 1) {
    const path = cut(d);
    if (colour) {
      ctx.fillStyle = colour;
      ctx.fill(path);
    }
    if (outline) {
      ctx.strokeStyle = outline;
      ctx.lineWidth = width;
      ctx.stroke(path);
    }
  }
  function line(d, colour = paper, width = 1) {
    mark(d, null, colour, width);
  }
  function oval(x, y, rx, ry, c, s, width = 1, angle = 0) {
    const o = new Path2D();
    o.ellipse(x, y, rx, ry, angle, 0, PI * 2);
    mark(o, c, s, width);
  }
  function dot(x, y, r, c, s, w) {
    oval(x, y, r, r, c, s, w);
  }
  function rect(x, y, w, h, c, s, width = 1) {
    const panel = new Path2D();
    panel.rect(x, y, w, h);
    mark(panel, c, s, width);
  }
  function star(x, y, r, c = light, n = 4, ratio = 0.241, a = -PI / 2) {
    const p = new Path2D();
    for (let i = 0; i < 2 * n; i++) {
      const d = (i % 2 ? ratio : 1) * r;
      const theta = a + (i * PI) / n;
      p[i ? 'lineTo' : 'moveTo'](x + cos(theta) * d, y + sin(theta) * d);
    }
    p.closePath();
    mark(p, c);
  }
  function place(x, y, scale, fn, rotation = 0, mirror = false) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.rotate(rotation);
    if (mirror) ctx.scale(-1, 1);
    fn();
    ctx.restore();
  }
  function text(s, x, y, size, c, face = 'Georgia,serif', weight = 'bold', maxWidth = 9999) {
    ctx.font = weight + ' ' + size + 'px ' + face;
    ctx.fillStyle = c;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(s, x, y, maxWidth);
  }
  return { mark, line, oval, dot, rect, star, place, text };
}

function vignette(ctx, id, base) {
  const { mark, line, oval, dot, rect, star, place, text } = engraving(ctx);
  const backdrop = ctx.createLinearGradient(0, 8, 0, 111);
  backdrop.addColorStop(0, base);
  backdrop.addColorStop(1, id === 'star' ? '#ca7f37' : '#956847');
  rect(8, 8, 104, 111, backdrop);
  ctx.save();
  for (let i = 0; i < 54; i++) {
    const x = 10 + (((i + 1) * 62.01745) % 100);
    const y = 11 + (((i + 1) * 39.3277 + i * i * 0.4291) % 96);
    if (x < 33 && y < 36) continue;
    ctx.globalAlpha = 0.42 + 0.54 * (0.5 + 0.5 * sin(i * 7.218));
    if (i % 7 === 1) star(x, y, 2.1 + 0.4 * sin(i * 1.71), ivory);
    else dot(x, y, 0.398 + (i % 5) * 0.136, ivory);
  }
  ctx.restore();
  function pine(x, y, height, colour = fir, snow = ivory) {
    place(x, y, height / 60, () => {
      rect(-1, -55, 2, 58, colour);
      for (let j = 0; j < 6; j++) {
        const w = 4.8 + j * 1.65;
        const t = -60 + j * 8.46;
        const p = new Path2D();
        p.moveTo(0, t);
        p.quadraticCurveTo(-w * 0.376, t + 9, -w, t + 13);
        p.quadraticCurveTo(-w * 0.46, t + 12.6, 0, t + 10.7);
        p.quadraticCurveTo(w * 0.46, t + 12.6, w, t + 13);
        p.quadraticCurveTo(w * 0.376, t + 9, 0, t);
        mark(p, colour);
        if (snow) {
          const q = new Path2D();
          q.moveTo(-w, t + 13);
          q.lineTo(-w * 0.36, t + 7.86);
          q.lineTo(0.5, t + 7.39);
          q.quadraticCurveTo(-w * 0.44, t + 10.27, -w, t + 13);
          mark(q, snow);
        }
      }
    });
  }
  function winter() {
    mark('M5 84 26 55 38 68 56 41 61 48 69 44 87 73 97 55 117 76V117H3Z', '#779699');
    mark(
      'M4 83 26 55 35 65 28 62 25 68 23 64 16 75ZM33 75 56 41 61 48 69 44 80 61 70 55 67 61 58 51 54 62 52 54 46 65 44 62ZM84 77 97 55 112 72 98 62 95 69 93 66Z',
      ivory,
    );
    for (let j = -1; j < 12; j++)
      pine(9 + j * 10, 99 + (j % 3) * 2, 27 + 11 * cos(j * 4.771), spruce, paper);
    mark('M4 86Q51 103 116 79V117H4Z', '#d4dfcb');
    mark('M2 91Q45 80 89 98L119 97V118H4Z', ivory);
  }
  function cabin(x, y, scale, wall = vermilion) {
    place(x, y, scale, () => {
      rect(-11, -15, 22, 16, wall, ink, 1);
      mark('M-16 -12L-1 -27 13 -11Z', wall, ink, 1);
      rect(5, -26, 4, 11, earth);
      rect(4, -27, 6, 2, paper);
      mark('M-17 -12 -1 -30 16 -12 12 -11 -1 -23 -13 -10Z', pearl, ink, 0.5);
      rect(-7, -10, 5, 6, saffron, wine, 0.74);
      rect(3, -11, 5, 11, earth);
      line('M-4.5 -10V-4M-7 -7H-2', wine, 0.66);
      dot(5.5, -17, 0.95, ivory);
      line('M-13 1Q0 -2 14 1', pearl, 2);
    });
  }
  const sprig = (x, y, r, a = 0) =>
    place(
      x,
      y,
      r,
      () => {
        line('M-14 8Q0 3 22 -1', fir, 1.43);
        for (const side of [-1, 1])
          for (let i = 0; i < 5; i++) {
            const u = i * 4 - 7;
            const v = 4 - 0.208 * u;
            oval(u + 4, v + side * 2.7, 5.6, 1.4, i % 2 ? jade : fir, null, 1, 0.566 * side);
          }
        for (const [u, v] of [
          [4, -2],
          [9, 0],
          [6, 3],
        ]) {
          dot(u, v, 2.8, vermilion, wine, 0.57);
          dot(u - 0.86, v - 0.93, 0.68, ivory);
        }
      },
      a,
    );
  function ribbon(x, y, s) {
    place(x, y, s, () => {
      mark(
        'M.5 0Q-16 -15 -19 -8Q-24 2 -17 4Q-7 5 .5 0Q14 -13 17 -8Q23 3 16 5Q11 6 .5 0Z',
        vermilion,
        wine,
        1,
      );
      mark('M0 1Q-9 12 -14 17L-8 15 -5 19 1 4 9 18 11 13 17 17 4 1Z', vermilion, wine, 1);
      line('M-2 0L-14 -4M3 0L15 -4', saffron, 1.12);
      oval(0, 0, 3.8, 4.2, vermilion, wine, 0.61);
      dot(-1.3, -1.7, 0.76, ivory);
    });
  }
  function goldBell(x, y, r, angle = 0) {
    place(
      x,
      y,
      r,
      () => {
        dot(0, -18, 4, base, light, 2.9);
        dot(0, 19, 4.8, saffron, earth, 1.3);
        mark('M-21 17C-9 10 -16 -12 -4 -16Q0 -18 5 -16C17 -11 9 9 21 17Z', saffron, earth, 1);
        mark('M4 -16C14 -11 8 11 19 16H3Q9 2 4 -16Z', umber);
        mark('M-3 -14Q-9 -9 -9 9L-5 9Q-6 -4 -3 -14Z', pearl);
        line('M-16 11Q-2 6 16 11', earth, 1.2);
        oval(0, 17, 21.6, 3.2, earth, light, 1.75);
        star(0, -3, 6, pearl, 6, 0.375);
      },
      angle,
    );
  }
  if (id === 'seeds') {
    dot(78, 39, 20, light);
    pine(99, 93, 53);
    pine(21, 88, 35);
    mark('M5 98Q53 87 117 92L116 121H6Z', paper);
    line('M9 112Q32 92 71 94Q97 96 114 87', earth, 3.7);
    line('M21 100Q45 91 72 92L107 87', ivory, 2.8);
    line('M47 80L46 92H51M60 80L64 94H69', ink, 2.3);
    mark('M49 68L16 75 11 81 41 80 19 85 43 84 58 78Z', ink);
    mark(
      'M32 69Q48 56 50 42C51 26 74 25 80 40C82 45 76 48 80 61Q86 85 60 88Q31 88 32 69Z',
      '#f0dbc2',
      ink,
      1.14,
    );
    mark('M32 68Q47 57 50 41Q57 20 78 35L70 43 64 61 53 73 35 77Z', '#84776a');
    mark('M75 36Q82 42 79 52Q91 75 72 82C60 82 57 71 57 60Q57 42 75 36', '#dc612d');
    mark('M83 47L95 45 82 52 77 50Z', ink);
    mark('M29 70Q44 48 56 48Q67 54 51 67Q36 77 26 76Z', '#534b47', ink, 0.94);
    line('M33 72L50 58M31 68L47 55M40 70L56 60M61 35L68 33', copper, 1.21);
    dot(71, 43, 3.37, ink, light, 0.67);
    dot(72, 41.9, 1, pearl);
    sprig(74, 101, 1.03, -0.18);
    sprig(33, 103, 0.74, 0.5);
  } else if (id === 'carrot') {
    dot(58, 59, 34, light);
    pine(20, 93, 47);
    pine(100, 91, 41);
    mark('M16 116Q22 86 53 84Q86 76 97 112L97 118Z', umber);
    for (const m of [false, true])
      place(
        60,
        0,
        1,
        () => {
          const d = 'M-11 55Q-30 47 -35 33L-35 22M-23 45Q-25 34 -20 26M-33 38Q-45 33 -46 26M-35 30L-30 19';
          line(d, earth, 5.22);
          line(d, copper, 3.48);
          line(d, light, 0.81);
          mark('M-17 58Q-45 61 -44 43Q-29 40 -17 58Z', umber, earth, 1);
          mark('M-19 57Q-36 58 -39 46Q-29 47 -19 57Z', '#d99a7c');
        },
        0,
        m,
      );
    mark('M43 58Q44 38 60 40Q78 42 78 60L71 81 75 96 59 104 45 95 49 81Z', '#bc723e', earth, 1);
    mark('M52 51Q62 67 66 51L66 74H54Z', copper);
    oval(60, 77, 14, 10, paper);
    oval(60, 73, 6.1, 4, ink);
    dot(58, 72, 1.1, paper);
    for (const x of [49, 71]) {
      oval(x, 60, 2.5, 3.1, ink);
      dot(x - 0.7, 59, 0.87, ivory);
    }
    line('M55 80Q59 85 65 80', wine, 1.1);
    mark('M40 88Q62 99 79 86L81 95Q60 107 37 96Z', vermilion, wine, 1);
    line('M40 94Q61 102 79 92', saffron, 0.94);
    goldBell(62, 102, 0.45);
  } else if (id === 'station') {
    winter();
    mark('M4 103 119 95V100L4 108Z', earth);
    line('M6 103L116 96', ink, 1.7);
    for (const [x, y, r] of [
      [72, 43, 5],
      [67, 34, 8],
      [54, 29, 9],
      [39, 27, 6],
      [31, 34, 3],
    ])
      dot(x, y, r, ivory);
    rect(22, 57, 27, 30, fir, ink, 1.3);
    rect(26, 61, 17, 12, light, ink, 1);
    rect(33, 61, 2, 13, earth);
    rect(18, 53, 33, 5, vermilion, wine, 1.1);
    rect(45, 65, 41, 20, spruce, ink, 1.6);
    rect(76, 63, 8, 24, ink);
    rect(56, 58, 9, 7, saffron, earth, 0.96);
    rect(72, 48, 9, 17, ink);
    rect(70, 46, 13, 3, vermilion, ink, 0.83);
    for (const u of [48, 55, 72]) rect(u, 65, 2.7, 21, saffron);
    rect(16, 85, 80, 5, vermilion, ink, 1);
    oval(86, 75, 7.8, 12.6, ink, saffron, 1.6);
    dot(91, 66, 4.4, ivory, earth, 1.53);
    mark('M89 89 100 97 89 97Z', vermilion, ink, 1);
    for (const [x, y, r] of [
      [27, 94, 6.1],
      [42, 92, 8],
      [60, 91, 8],
      [76, 93, 5],
      [85, 93, 4.2],
    ]) {
      dot(x, y, r, ink, saffron, 1.31);
      dot(x, y, r * 0.594, vermilion);
      dot(x, y, 1.87, saffron);
    }
    line('M40 94 60 94 79 87', paper, 1.5);
    text('24', 34, 79, 6, ivory);
    sprig(35, 110, 0.75, 0.19);
  } else if (id === 'mail') {
    winter();
    for (const [x, y, a] of [
      [48, 62, -0.28],
      [74, 71, 0.29],
      [56, 81, -0.117],
    ]) {
      place(
        x,
        y,
        1,
        () => {
          rect(-29, -18, 58, 36, paper, earth, 1.42);
          mark('M-28 17L0 -5 28 17Z', '#efd9ac', umber, 1);
          mark('M-29 -17Q0 21 29 -17Z', pearl, copper, 0.94);
          dot(0, 0, 6.6, vermilion, wine, 1.2);
          dot(0, 0, 4.7, wine, ginger, 0.73);
          star(0, 0, 4, saffron, 6);
          line('M-22 -13L-13 -6M22 -13L15 -7', copper, 0.8);
        },
        a,
      );
    }
    sprig(68, 101, 1.41, 0.03);
    star(81, 25, 11, ivory);
  } else if (id === 'planetarium') {
    dot(87, 31, 9, light);
    dot(91, 28, 8.4, base);
    for (const x of [25, 97, 62]) star(x, x === 62 ? 21 : 48, 5.1, light, 4, 0.21);
    mark('M31 107H90L85 101 66 99 64 82H56L54 99 34 101Z', copper, earth, 1.2);
    oval(60, 106, 32, 3.8, earth, light, 0.98);
    line('M81 32L40 92', saffron, 2.1);
    dot(60, 62, 27.7, '#234765', light, 1.91);
    place(
      60,
      62,
      1,
      () => {
        oval(0, 0, 12.41, 27.8, null, saffron, 1.14);
        oval(0, 0, 26.5, 8.83, null, saffron, 1.14);
        line('M0 -29V29M-27 0H27', saffron, 0.9);
        star(-11, -15, 4, ivory, 4);
        star(17, 11, 4.32, ivory, 4);
        oval(0, 0, 17.1, 35.8, null, light, 1.7, -0.577);
        oval(0, 0, 36.4, 10.38, null, copper, 2.83, -0.433);
        oval(0, 0, 36.4, 10.38, null, light, 0.83, -0.433);
        dot(0, 0, 7.44, saffron, earth, 0.85);
        dot(-2, -2, 2.73, ivory);
      },
      0.551,
    );
    dot(31, 83, 4.7, vermilion, light, 1.34);
    dot(91, 59, 3.9, light, ivory, 0.54);
    star(28, 32, 8, ivory);
  } else if (id === 'weave') {
    const yarn = '#f7d897';
    for (const x of [24, 96]) {
      rect(x - 3, 27, 6, 79, umber, wine, 1.2);
      rect(x - 3, 30, 1.9, 72, light);
      dot(x, 27, 4.8, copper, earth, 1);
      rect(x - 6, 99, 12, 8, copper, earth, 1.1);
    }
    rect(24, 33, 72, 5, earth, saffron, 1.4);
    for (let i = 0; i < 23; i++) {
      const x = 33 + i * 2.52;
      line('M' + x + ' 33V86', i % 2 ? light : paper, 0.89);
    }
    rect(32, 55, 56, 40, vermilion, earth, 1.3);
    for (let i = 0; i < 36; i += 2) rect(32, 55 + i, 56, 1, '#ffffff14');
    rect(32, 61, 56, 26, fir);
    for (const y of [59, 62, 85, 89]) rect(32, y, 56, 1.35, yarn);
    for (let x = 39; x <= 81; x += 21) {
      place(x, 74, 0.86, () => {
        line('M-10 0L0 -11 10 0 0 11Z', yarn, 1.7);
        star(0, 0, 7.514, pearl, 6, 0.47);
      });
    }
    for (let i = 0; i < 18; i++) rect(33 + i * 3.1, 93, 1.3, 4 + (i % 4), yarn);
    mark('M15 54Q40 40 77 48Q40 59 15 54Z', copper, earth, 1.2);
    oval(46, 50, 12, 1.75, vermilion, ivory, 0.74, -0.08);
    line('M74 49Q114 58 92 89T63 100', saffron, 1.36);
    dot(71, 101, 10, vermilion, wine, 1.33);
    line('M63 96Q67 96 76 107M64 94Q75 97 78 106M70 94Q77 95 80 101M62 100Q67 102 73 109', copper, 1);
    star(61, 23, 8, ivory, 6, 0.37);
  } else if (id === 'glazePot') {
    dot(60, 59, 32, '#d58c59');
    rect(8, 98, 104, 18, earth);
    oval(60, 100, 41, 6, umber, light, 1.2);
    mark(
      'M43 32H77Q62 44 79 56C105 73 82 96 78 98H42C36 95 17 74 40 56Q56 44 43 32Z',
      '#235289',
      ivory,
      1.72,
    );
    oval(60, 32, 17, 3.1, ink, light, 2.25);
    mark('M48 38L52 39Q54 51 44 58Q31 67 36 83C27 71 42 57 45 53Q51 46 48 38Z', '#9ed2d3');
    mark('M75 41C73 58 88 51 88 74Q88 91 77 97H68Q80 82 76 65Q70 48 75 41Z', '#112f5e');
    line('M46 51Q60 54 74 51M38 59Q60 64 82 59M36 88Q60 92 84 88M41 96Q60 99 79 96', light, 2.042);
    line('M34 79L42 68 48 79M72 79L79 68 87 79', saffron, 1.76);
    star(60, 75, 11.38, ivory, 8, 0.411);
    dot(60, 75, 2.09, copper);
    oval(40, 70, 2.47, 6.67, pearl, null, 1, 0.391);
    sprig(35, 104, 0.97, 0.271);
    star(88, 31, 10, paper);
  } else if (id === 'piano') {
    for (const y of [33, 37, 41, 45, 49]) {
      line('M16 ' + y + 'Q38 ' + (y + 12) + ' 63 ' + y + 'T107 ' + (y - 3), copper, 0.64);
    }
    for (const [x, y, a] of [
      [36, 47, -0.169],
      [60, 45, 0.083],
      [82, 31, -0.183],
    ]) {
      place(
        x,
        y,
        1,
        () => {
          oval(0, 0, 4.62, 3.3, light, null, 1, -0.391);
          line('M4 0V-16Q14 -11 10 -7', light, 1.87);
        },
        a,
      );
    }
    rect(15, 54, 90, 44, earth, ink, 1.3);
    rect(18, 57, 84, 38, fir, copper, 1);
    rect(13, 79, 94, 5, copper, wine, 0.74);
    for (let i = 0; i < 14; i++) rect(18 + i * 6, 84, 5.71, 12, ivory, ink, 0.373);
    for (let i = 0; i < 13; i++) if (i % 7 !== 2 && i % 7 !== 6) rect(22 + i * 6, 84, 3.8, 7.61, ink);
    for (const x of [24, 30, 36, 42, 78, 84, 90, 96]) rect(x, 61, 2.329, 15, light);
    rect(49, 58, 22, 19, ivory, earth, 1);
    for (let j = 0; j < 21; j++) rect(51 + ((j * 5.283) % 18), 59 + ((j * 3.6) % 16), 0.94, 1.92, ink);
    for (const x of [22, 98]) rect(x - 2, 96, 4, 11, fir, copper, 0.743);
    rect(13, 97, 94, 4, earth, copper, 0.616);
    rect(40, 104, 40, 7, vermilion, earth, 1);
    star(98, 49, 7, paper);
  } else if (id === 'ginger') {
    dot(51, 60, 37, '#e1ab64');
    rect(16, 87, 86, 22, vermilion, wine, 2);
    oval(58, 89, 44, 15, '#c64535', wine, 1.6);
    line('M16 98Q50 111 101 100M16 91Q52 106 101 96', light, 1);
    for (const x of [26, 44, 62, 80, 98]) rect(x, 94, 1.43, 12, copper);
    oval(47, 76, 29, 19, ginger, earth, 1.42, -0.266);
    line('M28 66L30 73M35 61L39 70M43 58L48 69', earth, 3.21);
    line('M27 72C10 95 44 101 63 94', earth, 11.6);
    line('M27 72C10 95 44 101 63 94', ginger, 9.81);
    line('M24 85L19 86M32 89L28 96M42 91L41 99', earth, 3.68);
    line('M50 95L61 94', paper, 9.43);
    oval(75, 95, 13, 5.13, ivory, earth, 0.8);
    mark(
      'M49 61L44 36Q59 39 64 49Q74 46 81 49Q90 38 101 37L97 62C115 101 31 102 49 61Z',
      ginger,
      earth,
      1.61,
    );
    mark('M51 56L47 41 59 51ZM86 51L97 41 94 56Z', '#f0a08d');
    mark('M62 50L68 49 69 60ZM71 49H77L74 61ZM80 49L84 51 78 60Z', earth);
    mark('M47 64L57 68 48 68ZM48 71L56 73 48 76ZM98 64L87 68 99 68ZM98 71L88 73 98 76Z', earth);
    oval(72, 81, 18, 9, ivory);
    line('M55 68Q60 76 66 68M79 68Q84 76 89 68', ink, 2.27);
    mark('M69 75Q73 73 77 75L73 79Z', wine);
    line('M67 80Q70 84 73 79Q75 84 79 80', earth, 1.032);
    line('M61 79L42 74M60 81L39 81M83 79L105 75M84 81L104 83', ivory, 1.09);
    star(76, 29, 8.62, ivory);
  } else if (id === 'stoke') {
    rect(20, 37, 80, 66, earth, ink, 1.8);
    for (let y = 42; y < 100; y += 8) {
      line('M21 ' + y + 'H99', copper, 0.76);
      for (let i = y % 16 < 8 ? 26 : 34; i < 96; i += 17) rect(i, y, 0.745, 8, copper);
    }
    mark('M33 99V79A27 27 0 0 1 87 79V99Z', ink, saffron, 2.36);
    rect(15, 34, 90, 7, copper, ink, 1.34);
    rect(16, 100, 88, 7, umber, ink, 1.1);
    for (const x of [26, 96]) {
      rect(x - 2, 28, 4, 6, paper);
      oval(x, 24, 1.57, 2.82, saffron);
    }
    for (const [x, a] of [
      [50, -0.13],
      [70, 0.139],
    ])
      place(
        x,
        40,
        0.63,
        () => {
          mark('M-6 2H7V20Q15 20 17 24Q20 28 16 31C-4 35 -7 33 -6 22Z', vermilion, wine, 1.54);
          rect(-9, 0, 17, 7, ivory);
          star(1, 15, 4, light, 5, 0.445);
        },
        a,
      );
    mark(
      'M44 91Q38 85 43 70Q48 81 51 73Q55 61 64 56Q61 66 69 74Q74 80 75 71Q85 79 76 92Q61 102 44 91Z',
      '#e8691e',
    );
    mark('M48 91Q44 84 52 77Q50 84 57 81L63 70Q62 78 68 82L73 80Q78 96 58 96Z', saffron);
    mark('M53 93Q54 87 58 86L60 79Q69 89 66 93Z', pearl);
    line('M41 91L76 96M82 89L40 96', earth, 5.2);
    line('M41 89L76 94M81 87L53 92', copper, 1.27);
    sprig(53, 29, 0.951, 0.136);
    ribbon(60, 33, 0.54);
  } else if (id === 'bell') {
    dot(64, 57, 38, '#dedfbc');
    pine(16, 109, 58);
    pine(105, 101, 41);
    cabin(31, 108, 0.8);
    cabin(84, 105, 0.641, earth);
    mark('M5 111Q62 99 118 106V118H4Z', ivory);
    goldBell(47, 64, 1.05, 0.44);
    goldBell(75, 67, 1.092, -0.467);
    sprig(36, 39, 1.05, -0.36);
    sprig(73, 32, 1.154, 0.68);
    ribbon(60, 40, 1.26);
    star(60, 21, 6, pearl);
  } else {
    if (id === 'star') {
      for (let j = 0; j < 20; j++) {
        const a = (j * PI) / 10;
        const p = new Path2D();
        p.moveTo(60, 46);
        p.lineTo(60 + 106 * cos(a), 46 + 106 * sin(a));
        line(p, '#ffec9c57', j % 2 ? 1.174 : 3.37);
      }
    }
    winter();
    pine(17, 111, 48, fir, paper);
    pine(106, 107, 34, fir, paper);
    if (id === 'sleigh') {
      dot(67, 44, 23, light);
      for (let j = 0; j < 4; j++) star(16 + j * 7, 72 - j * 3, 2 + j * 0.4, ivory);
      place(
        56,
        60,
        0.953,
        () => {
          line('M-28 7H11Q24 6 22 -1Q20 -5 16 -2M-18 1V6M7 -2V7', saffron, 2);
          mark('M-30 -18Q-22 -15 -19 -4H5Q13 1 14 -14L18 -17Q21 4 5 4H-18Q-28 5 -30 -18Z', wine, ink, 1.3);
          line('M-30 -18Q-24 -17 -21 -7H4Q13 -1 16 -16', saffron, 1.84);
          rect(-24, -26, 13, 16, vermilion, ink, 0.96);
          rect(-19, -26, 2, 16, light);
          rect(-24, -21, 13, 2, light);
          rect(-13, -20, 11, 11, fir, ink, 0.87);
          rect(-9, -20, 1.76, 11, light);
          line('M17 -12Q28 -9 36 -20', ink, 0.941);
        },
        -0.221,
      );
      place(
        92,
        35,
        0.817,
        () => {
          oval(0, 0, 10, 5, earth, ink, 1);
          line('M-7 0L-14 3 -18 3M5 1L11 7 15 7M7 -1L10 -9H15M-7 3L-9 10', ink, 3.951);
          line('M11 -9L5 -12 3 -18M8 -10L8 -18M6 -11L0 -12', ink, 1.316);
          dot(16, -9, 2, vermilion);
        },
        -0.38,
      );
    } else {
      star(60, 46, 26, light, 8, 0.273);
      star(60, 46, 31, ivory, 4, 0.183);
      star(60, 46, 13, saffron, 8, 0.457);
      dot(60, 46, 4, pearl);
    }
    cabin(35, 104, 0.831);
    cabin(60, 108, 1.21, earth);
    cabin(88, 100, 0.831, vermilion);
    line('M11 110Q60 105 109 111', ivory, 3.8);
  }
  ctx.save();
  // Alternating engraving lines and tiny printing gaps catch the coloured stock.
  ctx.globalAlpha = 0.109;
  ctx.lineWidth = 0.476;
  ctx.strokeStyle = ivory;
  ctx.beginPath();
  for (let j = -102; j < 126; j += 1.962) {
    ctx.moveTo(j, 7);
    ctx.lineTo(j + 91, 119);
  }
  ctx.stroke();
  ctx.restore();
}

let perforations;
export function stamp(ctx, key, x, y, width, lang = 'it', options = {}) {
  const row = printByName[key] || series[0];
  const [id, , , , , , base] = row;
  const { rect, mark, star, text } = engraving(ctx);
  const { angle = 0, shadow = true } = options;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(width / 120, width / 120);
  ctx.translate(-60, -72);
  ctx.lineCap = ctx.lineJoin = 'round';
  if (!perforations) {
    const p = (perforations = new Path2D());
    const r = 2.36;
    p.moveTo(0.5, 0.5);
    for (let i = 4; i < 120; i += 8) p.arc(i, 0.5, r, PI, 0, true);
    p.lineTo(119.5, 0.5);
    for (let i = 4; i < 144; i += 8) p.arc(119.5, i, r, -PI * 0.5, -PI * 1.5, true);
    p.lineTo(119.5, 143.5);
    for (let i = 116; i > 0; i -= 8) p.arc(i, 143.5, r, 0, -PI, true);
    p.lineTo(0.5, 143.5);
    for (let i = 140; i > 0; i -= 8) p.arc(0.5, i, r, PI * 0.5, -PI * 0.5, true);
    p.closePath();
  }
  ctx.save();
  if (shadow) {
    const scale = ctx.getTransform().a;
    ctx.shadowColor = '#220e0699';
    ctx.shadowBlur = min(24, max(1, scale * 3.1));
    ctx.shadowOffsetY = scale * 2.7;
    ctx.shadowOffsetX = scale * 0.517;
  }
  ctx.fillStyle = paper;
  ctx.fill(perforations, 'evenodd');
  ctx.restore();
  rect(7, 7, 106, 130, base);
  ctx.save();
  ctx.beginPath();
  ctx.rect(10, 10, 100, 104);
  ctx.clip();
  vignette(ctx, id, base);
  ctx.restore();
  rect(9, 9, 102, 106, null, light, 1.17);
  rect(7.5, 7.5, 105, 129, null, base, 1);
  mark('M11 10H32V30H10Z', base);
  text(id === 'star' ? '★' : '24', 21, 20, 14, ivory);
  text(
    row[lang === 'en' ? 3 : 2].toLocaleUpperCase(lang),
    60,
    125.9,
    10.28,
    ivory,
    'Georgia,serif',
    'bold',
    91,
  );
  for (const x of [37, 93]) star(x, 16, x === 37 ? 2.206 : 3.38, paper);
  ctx.restore();
}
