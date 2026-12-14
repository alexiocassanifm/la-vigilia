import { series, jubilee, stamp, engraving } from './postage.js';

const { PI, min, max, sin, cos, hypot, round, floor } = Math;
export const inks = [
  ['#1e453d', '#99312e', '#59432c', '#e4bc73'],
  ['#872326', '#28534a', '#644832', '#edb675'],
  ['#203b5a', '#984027', '#61402d', '#c39a52'],
];
const faces = "Georgia,'Times New Roman',serif";
const sans = "Avenir,'Helvetica Neue',Arial,sans-serif";
let grain;
export function paper(ctx, w, h) {
  const bg = ctx.createLinearGradient(0, 0, w, h * 0.821);
  bg.addColorStop(0, '#f3deaf');
  bg.addColorStop(0.24, '#fff6df');
  bg.addColorStop(0.627, '#fbedd1');
  bg.addColorStop(0.904, '#f9e6bf');
  bg.addColorStop(1, '#e6cc98');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  if (!grain) {
    grain = document.createElement('canvas');
    grain.width = grain.height = 477;
    const g = grain.getContext('2d');
    const data = g.createImageData(477, 477);
    let z = 68471;
    function noise() {
      return (z = (Math.imul(z, 1664525) + 1013904223) >>> 0) / 4294967296;
    }
    for (let i = 0; i < data.data.length; i += 4) {
      const v = 255 * (noise() > 0.461);
      data.data[i] = data.data[i + 1] = data.data[i + 2] = v;
      data.data[i + 3] = floor(6 + noise() * 22);
    }
    g.putImageData(data, 0, 0);
    for (let i = 0; i < 1279; i++) {
      g.fillStyle = noise() < 0.43 ? '#4f2c1615' : '#fffad94a';
      g.fillRect(noise() * 477, noise() * 477, noise() * 5.13, noise() * 1.34);
    }
  }
  ctx.save();
  ctx.scale(0.641, 0.641);
  ctx.fillStyle = ctx.createPattern(grain, 'repeat');
  ctx.fillRect(0, 0, w / 0.641, h / 0.641);
  ctx.restore();
}
export function lettering(ctx, label, x, y, maxWidth, size, face, colour, style = '400', spacing = 0) {
  ctx.save();
  ctx.font = style + ' ' + size + 'px ' + face;
  if ('letterSpacing' in ctx) ctx.letterSpacing = spacing + 'px';
  const scale = min(1, maxWidth / max(1, ctx.measureText(label).width));
  ctx.fillStyle = colour;
  ctx.translate(x, y);
  ctx.scale(scale, min(1, 0.411 + 0.589 * scale));
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 0, 0);
  ctx.restore();
}
export function fixedBorder(ctx, w, h, palette) {
  const { rect, star, place, line, dot } = engraving(ctx);
  const [ink, red, brown, gold] = palette;
  rect(11, 11, w - 22, h - 22, null, ink, 2.1);
  rect(16, 16, w - 32, h - 32, null, red, 0.81);
  rect(9, 9, w - 18, h - 18, null, gold, 1);
  for (let i = 0; i < 4; i++) {
    const [x, y, t] = [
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
        line('M7 67V28Q7 7 28 7H67', brown, 0.72);
        dot(15, 15, 7, '#f7e6bc', red, 1.16);
        star(15, 15, 6.45, ink, 8, 0.411);
        for (const gap of [31, 55, 80]) {
          star(gap, 13, 3.8, red, 4, 0.28);
          star(13, gap, 3.8, red, 4, 0.28);
        }
      },
      t,
    );
  }
  for (const [x, y] of [
    [w / 2, 13],
    [w / 2, h - 13],
  ]) {
    dot(x, y, 10, '#fbecd0', brown, 1.3);
    star(x, y, 8.33, red, 8, 0.388);
    for (const i of [-1, 1]) {
      star(x + i * 21, y, 4.87, ink);
      dot(x + i * 33, y, 1.517, brown);
    }
  }
}

export function cancel(ctx, x, y, radius, lang, angle = -0.247, stream = true) {
  const { line, star, place, dot, text } = engraving(ctx);
  const ink = '#553025';
  place(
    x,
    y,
    radius / 60,
    () => {
      ctx.globalAlpha = 0.731;
      ctx.globalCompositeOperation = 'multiply';
      if (stream)
        for (let i = 0; i < 5; i++) {
          const start = 97 + i * 1.443;
          const p = new Path2D();
          for (let j = 0; j < 68; j++) {
            const u = 22 + i * 12 + sin(j * 0.113 + 0.36) * 0.941 + sin(j * 0.117 + 0.89);
            const x = 52 - j * 1.241;
            p[j ? 'lineTo' : 'moveTo'](x - 113, -54 + 0.87 * u + 4 * cos(0.084 * (x + start)));
          }
          line(p, ink, 1.526);
        }
      dot(0, 0, 57.16, null, ink, 2.014);
      dot(0.04, 0.26, 54.298, null, ink, 1.15);
      dot(0.07, 0.1, 37.281, null, ink, 1.756);
      function arc(label, ang, spacing, r, flip = 1) {
        const arr = Array.from(label);
        for (let i = 0; i < arr.length; i++) {
          const a = ang + (i - (arr.length - 1) * 0.5) * spacing * flip;
          place(
            r * cos(a),
            r * sin(a),
            1,
            () => text(arr[i], 0, 1.1, 13.51, ink, sans, '700'),
            a + (PI / 2) * flip,
          );
        }
      }
      arc(lang === 'en' ? 'NORTH POLE' : 'POLO NORD', -PI / 2, 0.253, 45.847);
      arc(
        lang === 'en' ? 'CHRISTMAS EVE' : 'LA VIGILIA',
        PI / 2,
        lang === 'en' ? 0.212 : 0.238,
        46.174,
        -1,
      );
      for (const x of [-46.31, 46.31]) star(x, 0, 5.63, ink, 5, 0.412);
      for (const y of [-23.144, 23.144]) star(0, y, 8.137, ink, 8, 0.357);
      line('M-29 -14H29M-29 14H29', ink, 1.1);
      text('24 XII', 0.0, 1.177, 19.74, ink, faces, 'bold', 60);
    },
    angle,
  );
}

export function bouquet(ctx, x, y, k) {
  const { mark, line, oval, dot, star, place } = engraving(ctx);
  const wood = '#75512f',
    sheet = '#faf0cf',
    gold = '#cc893c';
  place(
    x,
    y,
    k,
    () => {
      function twig(x, y, t, k, hue) {
        place(
          x,
          y,
          k,
          () => {
            const stroke = new Path2D();
            stroke.moveTo(0, 0);
            stroke.quadraticCurveTo(51, -16, 116, -7);
            line(stroke, wood, 2.7);
            for (const side of [-1, 1])
              for (let i = 0; i < 32; i++) {
                const u = i / 31;
                const x = 3 + 105 * u,
                  y = -29 * u + 22 * u * u;
                const ext = (18 + 9 * sin(i * 3.041) + 3.27 * cos(i * 8.371)) * (1 - 0.632 * u * u);
                const tint = i % 5 === 0 ? '#657341' : i % 3 === 0 ? '#295344' : hue;
                const p = new Path2D();
                p.moveTo(x, y);
                p.quadraticCurveTo(x + 7, y + side * 3, x + 14 + 3 * sin(i), y + side * ext);
                p.quadraticCurveTo(x + 7, y + side * 6.37, x, y);
                mark(p, tint, tint, 0.67);
              }
          },
          t,
        );
      }
      function holly(x, y, k, t, colour) {
        place(
          x,
          y,
          k,
          () => {
            mark(
              'M0 0Q20 -3 20 -20Q27 -10 42 -27Q43 -14 69 -20Q65 -10 87 0Q66 9 69 19Q52 14 43 27Q30 11 19 21Q20 5 0 0Z',
              colour,
              '#16382d',
              1.8,
            );
            mark('M2 0L82 0Q59 -11 65 -17Q42 -13 42 -22Q37 -12 23 -16Q17 -4 2 0Z', '#ffffff21');
            line('M-3 0H82M24 0L39 16M27 0L39 -15M43 0L59 -12M41 0L60 12', sheet, 0.91);
          },
          t,
        );
      }
      twig(-61, 36, -0.862, 0.92, '#375d3c');
      twig(-27, 29, -1.364, 0.841, '#193f32');
      twig(-23, 16, -0.157, 1.247, '#2c5042');
      twig(-36, 37, 0.236, 0.902, '#1c4138');
      holly(-22, 20, 0.811, -1.906, '#28604b');
      holly(-16, 14, 1.023, -0.672, '#174637');
      holly(-19, 22, 0.963, 0.246, '#154735');
      for (const [x, y, k] of [
        [-11, 13, 1.08],
        [2, 1, 0.883],
        [8, 22, 1.237],
        [19, 4, 0.882],
        [-10, 31, 0.923],
        [27, 23, 0.71],
      ]) {
        dot(x, y, k * 10.4, '#a12424', '#561d20', 1);
        oval(x - 2 * k, y - 2 * k, 7.88 * k, 7.161 * k, '#cc392b');
        oval(x - 4 * k, y - 4 * k, 3.4 * k, 1.358 * k, sheet, null, 0, -0.7);
        star(x + 3 * k, y + 4 * k, 2.36 * k, '#652120', 5, 0.47);
      }
      for (const [x, y, r] of [
        [-74, -7, 4.9],
        [71, -54, 8.3],
        [102, 32, 4],
        [22, -79, 4],
      ])
        star(x, y, r, gold, 8, 0.392);
      line('M-62 35Q-38 27 -21 19', wood, 3.71);
      line('M-45 26Q-49 32 -39 38M-39 24Q-43 30 -34 35', gold, 2.68);
    },
    0.055,
  );
}

export function printSize(width, height, limit = 3840) {
  const portrait = height > width;
  const w = 1200;
  const photoH = (1142 * height) / width;
  const band = portrait ? 258 : 201;
  const h = photoH + band + 29;
  const scale = min(limit / max(w, h), Math.sqrt(14000000 / (w * h)));
  return { w, h, photoH, band, portrait, pixels: [round(scale * w), round(scale * h)] };
}

export function postcard(canvas, image, settings = {}, limit = 3840) {
  const { ink = 0, key = 'seeds', greeting = '', name = '', place = '', lang = 'it' } = settings;
  const {
    w,
    h,
    photoH,
    band,
    portrait,
    pixels: [width, height],
  } = printSize(image.naturalWidth || image.width, image.naturalHeight || image.height, limit);
  if (width !== canvas.width || height !== canvas.height) {
    canvas.width = width;
    canvas.height = height;
  }
  const p = canvas.getContext('2d', { alpha: false });
  const palette = inks[ink] || inks[0],
    [dark, crimson, brown, gold] = palette;
  p.save();
  p.setTransform(width / w, 0, 0, height / h, 0, 0);
  p.lineCap = p.lineJoin = 'round';
  p.imageSmoothingEnabled = true;
  p.imageSmoothingQuality = 'high';
  paper(p, w, h);
  fixedBorder(p, w, h, palette);
  const { rect, place: at, star, line, dot } = engraving(p);
  const y = 29 + photoH;
  rect(26, 26, 1148, photoH + 6, null, dark, 2);
  p.drawImage(image, 29, 29, 1142, photoH);
  rect(29, 29, 1142, photoH, null, crimson, 1.46);
  rect(35, 35, 1130, photoH - 12, null, '#ffe7aa84', 1.461);
  for (const [x, yy, rot] of [
    [36, 36, 0],
    [1164, 36, 1.571],
    [1164, y - 7, 3.142],
    [36, y - 7, -1.571],
  ]) {
    at(
      x,
      yy,
      1,
      () => {
        line('M0 46Q18 7 3 3Q9 17 48 0M0 29L29 0', '#ffde99bb', 1.34);
        star(9, 9, 7, '#ffe3a2', 8, 0.274);
      },
      rot,
    );
  }
  const message = greeting.trim() || (lang === 'en' ? 'Merry Christmas!' : 'Buon Natale!');
  const lineY = y + band * 0.395;
  const titleX = 527;
  bouquet(p, 116, y + band * 0.539, portrait ? 0.972 : 0.865);
  lettering(p, message, titleX, lineY, portrait ? 540 : 566, portrait ? 87 : 74, faces, dark, 'italic 500');
  const signature = name.trim();
  lettering(
    p,
    signature || place.toLocaleUpperCase(lang),
    titleX,
    y + band * 0.726,
    535,
    signature ? (portrait ? 37 : 30) : portrait ? 24.66 : 20.61,
    signature ? faces : sans,
    crimson,
    signature ? 'italic 500' : '600',
    signature ? 0.591 : 3.74,
  );
  const dist = 84;
  const middle = y + band * 0.596;
  for (const sign of [-1, 1]) {
    const stem = new Path2D();
    stem.moveTo(titleX + sign * 16, middle);
    stem.lineTo(titleX + sign * dist, middle);
    line(stem, brown, 1.11);
    dot(titleX + sign * dist, middle, 2, gold);
  }
  star(titleX, middle, 8.16, crimson, 8, 0.313);
  const size = portrait ? 179 : 157;
  const cx = portrait ? 1045 : 1058;
  stamp(p, key, cx, y + band * 0.341, size, lang, { angle: 0.113 });
  cancel(p, cx - 91, y + band * 0.526, portrait ? 76 : 65, lang);
  p.restore();
  return canvas;
}

// A print proof keeps the stamp positions identical to those in the album.
export function albumProof(canvas, found, lang = 'it', limit = 3508) {
  const w = 1200,
    h = (1200 * 297) / 210,
    en = lang === 'en';
  const n = series.reduce((t, [key]) => t + Number(found.has(key)), 0);
  const full = n === series.length;
  canvas.width = round((limit * w) / h);
  canvas.height = limit;
  const p = canvas.getContext('2d', { alpha: false });
  p.save();
  p.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
  p.lineCap = p.lineJoin = 'round';
  const { line, star, rect, dot, text } = engraving(p);
  const [green, red, brown, gold] = inks[0];
  paper(p, w, h);
  fixedBorder(p, w, h, inks[0]);
  bouquet(p, 157, 177, 0.994);
  lettering(p, en ? 'NORTH POLE POST' : 'POSTE DEL POLO NORD', 600, 89, 676, 25.126, sans, red, '600', 6.6);
  lettering(
    p,
    en ? 'Christmas Eve' : 'La Vigilia',
    600,
    173,
    587,
    en ? 86 : 104,
    faces,
    green,
    'italic 500',
  );
  lettering(
    p,
    en ? 'Winter in the village' : 'Inverno al villaggio',
    600,
    249,
    643,
    34,
    faces,
    brown,
    '400',
    0.873,
  );
  if (full) {
    stamp(p, jubilee[0], 1021, 149, 139, lang, { angle: 0.132 });
    cancel(p, 959, 171, 52, lang, -0.396, false);
  } else cancel(p, 999, 161, 91, lang, -0.351, false);
  for (const x of [165, 705]) {
    const d = new Path2D();
    d.moveTo(x, 308);
    d.lineTo(x + 330, 308);
    line(d, green, 1.27);
    for (const z of [x - 10, x + 340]) star(z, 308, 7.44, red, 4, 0.34);
  }
  for (let j = 0; j < 7; j++)
    star(523 + j * 25.5, 308, j === 3 ? 17 : 5 + (j % 2) * 4, j === 3 ? red : gold, 8, 0.343);
  for (const [i, row] of series.entries()) {
    const x = 246 + (i % 3) * 354,
      y = 487 + floor(i / 3) * 307,
      key = row[0];
    const collected = found.has(key);
    rect(x - 123, y - 146, 246, 292, null, '#8e653549', 1.064);
    if (collected) {
      stamp(p, key, x, y, 220, lang, { angle: sin(12.369 * i + 1.23) * 0.034 });
    } else {
      p.save();
      p.globalAlpha = 0.114;
      stamp(p, key, x, y, 217, lang, { shadow: false });
      p.restore();
      rect(x - 101, y - 40, 202, 80, '#f8eacae8');
      lettering(p, row[en ? 3 : 2], x, y, 194, 29, faces, brown, 'italic');
    }
  }
  for (const i of [-1, 1]) {
    star(600 + 344 * i, 1613, 14.31, green, 8, 0.411);
    star(600 + 377 * i, 1613, 7.47, gold);
  }
  const message = full
    ? en
      ? 'The complete collection'
      : 'Collezione completa'
    : en
      ? 'Stamps collected'
      : 'Francobolli raccolti';
  lettering(p, message + '   ·   ' + n + ' / 12', 600, 1612, 650, 31.72, faces, red, 'italic', 1.316);
  p.restore();
  return canvas;
}
