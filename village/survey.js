// The central streets run to scale. The outer slopes fold into the margin to show
// both viaducts and the full railway while keeping the square legible on a phone.
const { abs, min, max, sign, cos, sin, PI } = Math;
const r = (a) => Number(a.toFixed(2));
const fold = (x, slope, lip) => min(17, abs(x)) * slope + max(0, abs(x) - 17) * lip;
export const px = (x) => r(300 + sign(x) * min(289, fold(x, 10.48, 8.52)));
export const py = (y) => r(267 - sign(y) * min(248, fold(y, 10.27, 4.213)));
const pos = (x, y) => px(x) + ',' + py(y);
const rough = (t) => {
  const x = sin(362.158 * t + 61.262) * 2571.942;
  return x - Math.floor(x);
};

function definitions() {
  return `<defs>
    <linearGradient id="tintWater" x2="0" y2="100%"><stop stop-color="#639893"/><stop offset=".43" stop-color="#9db7ac"/><stop offset="1" stop-color="#729b96"/></linearGradient>
    <radialGradient id="tintPaper"><stop stop-color="#fff5da"/><stop offset="1" stop-color="#ead3a6"/></radialGradient>
    <pattern id="tiles" width="9" height="8" patternUnits="userSpaceOnUse"><path d="M1 0v4h7m-3 0v4" opacity=".27" stroke="#542f23" fill="none" stroke-width=".92"/></pattern>
    <pattern id="shores" width="23" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(-17)"><path d="M0 4h23" stroke="#856037" opacity=".22" fill="none" stroke-width="1"/></pattern>
    <g id="spruce"><path d="M-1 0L-8 3l7 1 11-2-9-3" fill="#806543" opacity=".24"/><path d="M0-9V2" stroke="#784f37" stroke-width="2.66"/><path d="M0-28l-6.5 12 3.2-.8-5.9 9 3.7-1-5.1 7.5L0-4l10.6 2.7-5-7.5 3.9 1-5.7-9 2.9.8Z" stroke="#385e51" stroke-width="1.3" fill="currentColor"/><path d="m0-26 4.7 8-4.9-2.6-4.7 3.3ZM0-15l6.9 5.2-7.2-2-5.1 1.7ZM0-8.6l8.4 5.5L0-6.2l-7.8 2.8Z" fill="#fcf2d6" opacity=".92"/></g>
    <g id="rosePetal"><path d="M0-27L5 0 0 5-5 0Z" fill="#af5632" stroke="#70432d" stroke-width=".98"/><path d="M0-23V3L4 0Z" fill="#f3d9a1"/></g>
    <g id="starlet"><path d="M0-9 2.2-3.1 8.8-2.7 3.5 1.3 5.4 7.5 0 3.7-5.4 7.5-3.5 1.3-8.8-2.7-2.2-3.1Z" fill="#e1a237" stroke="#98552c" stroke-width="1.24"/></g>
    <g id="inkChalet">
      <path d="M-26-12 0-22 31-21 45 4 25 12 39 22 17 26-21 18Z" fill="#bba276" opacity=".42"/>
      <path d="M-27-4v20L0 24l23-7V-6L-1-25Z" fill="#92472d" stroke="#63391f" stroke-width="1.5"/>
      <path d="m0-25 23 19V17L0 24Z" fill="#b26e41"/>
      <path d="M-25 11 0 18l21-6M-25 4 0 12l21-7" fill="none" stroke="#5d3d2c" opacity=".53"/>
      <path d="M0-25 23-26 35-6 28-5 0-2-35-9-30-14Z" fill="#6d4836" stroke="#5a3822"/>
      <path d="M-30-13-5-30l25 1 14 19L-1-7Z" fill="currentColor"/>
      <path d="M-30-13-5-30l25 1 14 19L-1-7Z" fill="url(#tiles)"/>
      <path d="M-5-30 20-29 34-10 15-9 9-17-1-21Z" fill="#5a2c25" opacity=".34"/>
      <path d="M0-29-1-7M-32-12 0-5l34-3" fill="none" stroke="#fdf1d5" stroke-width="3.1"/>
      <path d="M-28-15-7-31l26 .3 2 4-6-1-4 3-11-3-7 5-5-2-5 7-5-.8Z" fill="#fff3db"/>
      <path d="M-17-25v-10h6v10" fill="#a14a2a" stroke="#813826" stroke-width="1.21"/><path d="M-18-35h9" stroke="#fff4dd" stroke-width="3.2"/>
      <path d="M-10 2v13l7 2V4Z" fill="#583523"/><path d="M-9 3v6l5 1V4Z" fill="#d9a65a"/>
      <path d="M-22 0l6 1v7l-6-1ZM6 3l5-1v6L6 10ZM15 0l5-1v6l-5 2Z" fill="#ffe6a1" stroke="#694322" stroke-width=".82"/>
      <path d="M-27 16 1 23l24-7" fill="none" stroke="#ffedc8" stroke-width="2.6"/>
    </g>
    <g id="inkTrain">
      <path d="M-13 3V-1H1V-11H12V6H-13ZM-10-2V-8h5v6" fill="#8a372a" stroke="#fff1d5" stroke-width="2.8" paint-order="stroke"/>
      <path d="M4-8h5v6H4z" fill="#ffe6b7"/><path d="M0-12h14M-12-9h9M-14 6h28" stroke="#342e26" stroke-width="2"/>
      <g fill="#40291c" stroke="#f4d293" stroke-width="1.39"><circle cx="-8" cy="7" r="3.8"/><circle cy="7" r="4.3"/><circle cx="9" cy="7" r="4.3"/></g>
      <path d="M-7-12q-2-5 3-6t8-2" stroke="#fff9e2" fill="none" stroke-width="3.2"/>
    </g>
   </defs>`;
}
const wood = (x, y, s, color = '#436b5b') =>
  `<use href="#spruce" transform="translate(${x} ${y}) scale(${r(s)})" color="${color}"/>`;
const spots = [
  '#9e4032',
  '#795342',
  '#2c655a',
  '#a66038',
  '#355e52',
  '#953e30',
  '#936746',
  '#596737',
  '#6f4a35',
  '#6b4640',
];
function cabin([key, [x, y], angle, width, depth], index) {
  const u = (angle * PI) / 180;
  const cx = px(x - sin(u) * depth * 0.446);
  const cy = py(y + cos(u) * depth * 0.44);
  const size = r(0.142 * width * (abs(y) > 18 ? 0.71 : 1));
  const spin = r(-0.18 * (angle > 100 ? angle - 180 : angle < -100 ? angle + 180 : angle));
  let g = `<g id="map-${key}" transform="translate(${cx} ${cy}) rotate(${spin}) scale(${size})">`;
  if (key === 'Workshop')
    g +=
      '<path d="M12-21v-21l8-6 7 6v21Z" fill="#754630" stroke="#4e2c22"/><circle cx="20" cy="-37" r="4.9" fill="#f7db9a" stroke="#40251a"/><path d="M20-41v4l3 2" fill="none" stroke="#764924"/><path d="M10-44l10-17 10 17Z" fill="#457463"/>';
  g += `<use href="#inkChalet" color="${spots[index % spots.length]}"/>`;
  return g + '</g>';
}
function compass() {
  let g =
    '<g transform="translate(41 366) scale(.884)"><circle r="27" stroke="#fff1d2" fill="#eedaae" stroke-width="2.777"/><circle r="23" fill="#edd6a6" stroke="#90613c" stroke-width="1.36"/><circle r="19.8" stroke="#996c40" stroke-dasharray="1 3" stroke-width="1.94" fill="none"/>';
  for (let k = 0; k < 8; k++)
    g += `<use href="#rosePetal" transform="rotate(${k * 45}) scale(${k % 2 ? 0.54 : 1})"/>`;
  return (
    g +
    '<circle r="2.85" fill="#734126"/><text y="-31" text-anchor="middle" fill="#613720" stroke="#fff1d2" stroke-width="3.1" paint-order="stroke" font-family="Georgia,serif" font-size="16" font-weight="bold">N</text></g>'
  );
}
function bridge(x, w, y) {
  const h = r(w * 7.61);
  let g = `<g transform="translate(${px(x)} ${y})">
 <rect x="${-h - 5}" y="-37" width="${2 * h + 11}" height="80" fill="#425b59" opacity=".47"/>
 <rect x="-${h}" y="-41" width="${2 * h}" height="82" fill="#b78854" stroke="#673926" stroke-width="2"/>`;
  for (let j = -38; j <= 40; j += 6)
    g += `<path d="M${-h},${j}h${h * 2}" stroke="#75553a" stroke-width="1.3"/>`;
  for (const u of [-h, h]) g += `<path d="M${u},-42v84" stroke="#fff2d6" stroke-width="3.24"/>`;
  return g + '</g>';
}

function lane(points) {
  const pts = points.map(([x, v]) => [px(x), py(v)]);
  let d = 'M' + pts[0].join();
  for (let j = 1; j < pts.length - 1; j++) {
    const [u, v] = pts[j],
      [s, t] = pts[j + 1];
    d += ' Q' + u + ',' + v + ' ' + r((s + u) / 2) + ',' + r((v + t) / 2);
  }
  return d + ' L' + pts.at(-1).join();
}
export function chart(w) {
  const river = py(w.world.meta.river);
  const course = `M-26 ${river}q83 12 154 -2t154 6t154 -6t191 3`;
  let g =
    '<svg viewBox="0 0 600 526" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round">' +
    definitions() +
    '<rect width="600" height="526" fill="url(#tintPaper)"/>';
  g += '<g stroke="#967651" opacity=".19" stroke-width="1.3">';
  for (let k = 0; k < 11; k++) {
    const a = 7.51 * k;
    g += `<path d="M-9,${110 + a} Q${k * 9},68 ${77 + a},-21 M${616 - a},-7Q605 26 624,${85 + a} M-33,${453 - 3 * k} Q43 ${544 - a} ${61 + a},553"/>`;
  }
  g += '</g>';
  // A low ridge at the head of the valley.
  for (const [x, y, k] of [
    [11, 72, 1.4],
    [62, 84, 0.813],
    [548, 91, 1.21],
    [591, 116, 1.42],
    [472, 52, 0.916],
    [268, 69, 0.972],
  ]) {
    g += `<g transform="translate(${x} ${y}) scale(${k})" opacity=".68"><path fill="#d2b88a" stroke="#99683d" stroke-width="1.2" d="M-53 0l17-19 6 1 11-27 4 5 10-18 17 26 5-2 19 25 6 3"/><path fill="url(#shores)" d="m-4-55 12 23 10 2 22 25-32-12 3 6-14-10Z"/><path d="m-28-25 9-17 4 5 10-19 14 25-6-2-2 6-7-11-8 12-4-6Z" fill="#fff3d4"/></g>`;
  }
  // Ink river with narrow white banks and broken engraved ripples.
  for (const [stroke, size, alpha] of [
    ['#bc9961', 78, 0.38],
    ['#fff2d6', 73, 1],
    ['#55776e', 67, 0.91],
    ['url(#tintWater)', 63, 1],
  ])
    g += `<path d="${course}" stroke="${stroke}" opacity="${alpha}" stroke-width="${size}"/>`;
  for (let j = 0; j < 64; j++) {
    const x = r(rough(j + 343) * 585),
      y = r(river - 20 + 41 * rough(j + 476));
    g += `<path d="M${x} ${y}q5 -2 9 0t9 .1" stroke="${j % 5 ? '#ffedcd' : '#245957'}" stroke-width="${j % 3 ? 1.637 : 1.021}" opacity="${j % 4 ? 0.62 : 0.87}"/>`;
  }
  let points = [];
  for (const a of w.circles) {
    const [x, y, rad] = a;
    if (rad < 0.575 || rad > 1.82 || Math.abs(x) > 28 || Math.abs(y) > 31.1 || Math.abs(y + 9.2) < 3.64)
      continue;
    points.push([px(x), py(y), r(0.63 * rad + 0.247)]);
  }
  for (let i = 0; i < 101; i++) {
    const x = (i % 2 ? 1 : -1) * (20 + 10 * rough(i + 56));
    const y = rough(i + 84) * 61 - 29.7;
    if (Math.abs(y + 9.2) < 3.28) continue;
    points.push([px(x), py(y), r(0.53 + 0.81 * rough(i + 379))]);
  }
  for (let j = 0; j < 60; j++) {
    const y = j % 2 ? 24 + 9.98 * rough(j + 72) : -23.8 - 10.23 * rough(j + 391);
    const x = (rough(j + 253) - 0.5) * 47;
    points.push([px(x), py(y), r(0.57 + 0.36 * rough(j + 451))]);
  }
  points.sort((a, b) => a[1] - b[1]);
  for (const [i, [x, y, s]] of points.entries())
    g += wood(x, y, s, ['#527461', '#3a6157', '#658468', '#345b54'][i % 4]);
  const paths = [
    [
      [0, -24],
      [0, -9],
      [-0.3, 1],
      [-3.61, 7],
      [-4, 15],
    ],
    [
      [-8.5, 2],
      [-2.8, 1],
      [1.6, 1.48],
      [7.3, 0.28],
      [8, -2],
      [17, -3],
      [17, -9],
      [17, -16],
      [11, -17],
      [-2.5, -17],
      [-14, -15],
    ],
    [
      [-15, 6.1],
      [-12.6, 10.1],
      [-11, 12],
      [-3, 9.2],
      [3, 10],
      [11, 8],
      [17, 5],
      [17, -3],
    ],
    [
      [1, 2.1],
      [5, 4.4],
      [6, 8.5],
      [1, 11],
      [3.6, 17],
      [3, 22],
    ],
    [
      [-3.1, 10.6],
      [-5.7, 7.1],
      [-7.6, 5.7],
      [-7.7, 3.8],
    ],
    [
      [11, -16],
      [17, -16],
      [19.1, -19.2],
    ],
  ];
  for (const p of paths) {
    const d = lane(p);
    g += `<path d="${d}" stroke="#fff4d8" stroke-width="13" opacity=".961"/><path d="${d}" stroke="#ac7945" stroke-dasharray=".1 8.3" stroke-width="4.3" opacity=".83"/>`;
  }
  for (let [x, W] of w.world.meta.spans) g += bridge(x, W, river);
  const area = w.world.meta.parcels;
  for (let j = area.length - 1; j >= 0; j--) g += cabin(area[j], j);
  if (w.world.line) {
    const d =
      'M' +
      w.world.line.points
        .filter((_, i) => !(i % 8))
        .map(([x, y]) => pos(x, y))
        .join(' ') +
      'Z';
    g += `<g opacity=".95" stroke="#604735"><path d="${d}" stroke="#ffeabe" stroke-width="10"/><path d="${d}" stroke-width="9.4" stroke-linecap="butt" stroke-dasharray="2.1 3.9"/><path d="${d}" stroke-width="5.74"/><path d="${d}" stroke-width="1.98" stroke="#edcd99"/></g>`;
  }
  g += `<g transform="translate(${px(-15.8)} ${py(6.26)}) rotate(-39)">
 <rect x="-21" y="-25" width="36" height="52" rx="1.3" fill="#ba824c" stroke="#754129" stroke-width="1.76"/>
 <rect x="-17" y="-23" width="29" height="48" rx="2.1" fill="#426456" stroke="#fee9c0" stroke-width="2.4"/>
 <path d="M-3-24v48" stroke="#f4deb2" stroke-width="2"/></g>`;
  const [x, y] = w.world.meta.fir;
  g += `<g transform="translate(${px(x)} ${py(y)})"><circle r="30" fill="#e2bb74" stroke="#eac685"/><circle r="28" fill="#f3ce89" stroke="#956032" stroke-dasharray="2.3 4.7" stroke-width="1.82"/>${wood(1, 13, 1.47)}<use href="#starlet" x="1" y="-27"/></g>`;
  g += compass();
  g +=
    '<rect x="4" y="4" width="592" height="518" stroke="#fdebc9" stroke-width="7" rx="9"/><rect x="7" y="7" width="586" height="512" stroke="#9d6834" stroke-width="1.375" rx="7"/>';
  g +=
    '<use href="#inkTrain" id="expressMark"/><g id="guideCircle" visibility="hidden"><circle r="24" fill="#edbb55" fill-opacity=".29" stroke="#fff6dc" stroke-width="7"/><circle r="24" stroke="#a13122" stroke-width="4" stroke-dasharray="4.4 6.37"/></g></svg>';
  return g;
}

export function marker(world, command) {
  const area = world.areas.find((a) => a.id === command);
  if (area) return area.p;
  if (command === 'start') return [0, -9.2];
  const sights = {
    crossing: [17, -9.3],
    robin: world.birds?.tray,
    train: [1.68, 6.38],
    hare: [-4.39, 7.85],
    squirrel: [3.92, -0.471],
  };
  if (sights[command]) return sights[command];
  const entry = world.meta.parcels.find((row) => row[0] === command);
  if (entry) return entry[1];
  return null;
}
