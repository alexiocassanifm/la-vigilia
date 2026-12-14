import { chart, px, py, marker } from './survey.js';
import { atGlass } from './visits.js';
import { translate as tr } from './words.js';
const { sin, cos, hypot, floor, max, min, abs, atan2, PI } = Math;
export const clamp = (x, a, b) => max(a, min(x, b));
export const opening = { x: 0, y: -17.44, yaw: 0.0, pitch: 0.122 };
export const labels = {
  start: 'Ponte dei Desideri',
  workshop: 'La Bottega',
  bakery: 'Il Forno',
  mail: 'Le Poste',
  bell: 'La Stella',
  deer: 'Le Renne',
  station: 'La Stazione',
  sleigh: 'La slitta',
};
export const nearby = {
  ginger: 'Accarezza Zenzero',
  enterHarbour: 'Entra al Porto',
  enterWeavers: 'Entra nella Tessitura',
  enterTavern: 'Entra in Osteria',
  piano: 'Suona il pianoforte',
  enterPotters: 'Entra nella Ceramica',
  glazePot: 'Smalta il vaso',
  weave: 'Aziona il telaio',
  planetarium: 'Accendi il planetario',
  enterBakery: 'Entra nel Forno',
  enterPost: 'Entra alle Poste',
  enterInn: 'Entra nella Locanda',
  street: 'Torna in strada',
  seeds: 'Offri i semi',
  carrot: 'Offri una carota',
  stoke: 'Ravviva il fuoco',
  clearPane: 'Pulisci il vetro',
  deskBell: 'Suona il campanello',
  write: 'Scrivi a Babbo Natale',
  Nora: 'Saluta Nora',
  Timo: 'Saluta Timo',
  bell: 'Suona la campana',
  workshop: 'Entra in Bottega',
  mirror: 'Guarda nello specchio',
  listen: 'Ascolta Babbo Natale',
  door: 'Esci in piazza',
  deer: 'Saluta la renna',
  mail: 'Spedisci una letterina',
  bakery: 'Avvia il carillon',
  station: 'Sali sul treno',
  sleigh: 'Sali sulla slitta',
};
export class Walk {
  constructor(world, heights) {
    this.world = world;
    this.heights = heights;
    this.boxes = world.boxes.map(([x, y, a, b, r]) => [x, y, a, b, cos(r), sin(r)]);
    this.circles = world.circles;
    this.areas = world.areas;
    this.n = world.meta.n;
    this.ext = world.meta.extent;
    this.walked = 0;
    this.next = 0.42;
    this.last = [0, 0];
    this.stride = 0;
    this.bob = 0;
    this.s = { t: 0, bell: 0, bake: 0, sniff: 0, swing: 0, mail: 0 };
    this.jump('start');
  }
  deck(x, y) {
    for (const [a, w, l] of this.world.meta.spans) {
      const t = y - this.world.meta.river;
      if (abs(x - a) < w + 0.075 && abs(t) <= l + 0.053) return 0.036 + 0.405 * (1 - (t / l) ** 2);
    }
    return null;
  }
  ground(x, y) {
    let deck = this.deck(x, y);
    if (deck != null) return deck;
    let u = clamp(((x + this.ext) * (this.n - 1)) / (2 * this.ext), 0, this.n - 1.0001),
      v = clamp(((y + this.ext) * (this.n - 1)) / (2 * this.ext), 0, this.n - 1.0001);
    let i = floor(u),
      j = floor(v);
    u -= i;
    v -= j;
    let k = i + j * this.n;
    const h = this.heights;
    return (
      (h[k] * (1 - u) + h[k + 1] * u) * (1 - v) + (h[k + this.n] * (1 - u) + h[k + this.n + 1] * u) * v
    );
  }
  resolve(x, y, r = 0.29) {
    for (let it = 0; it < 4; ++it) {
      let changed = false;
      for (const [a, b, w, ht, c, s] of this.boxes) {
        if (abs(x - a) > w + ht + r || abs(y - b) > w + ht + r) continue;
        let u = (x - a) * c + (y - b) * s;
        let v = (y - b) * c - (x - a) * s;
        const dx = u - clamp(u, -w, w),
          dy = v - clamp(v, -ht, ht);
        let z = dx * dx + dy * dy;
        if (z >= r * r - 0.0000001) continue;
        if (z < 1e-10) {
          if (w - abs(u) < ht - abs(v)) u = (w + r) * (u < 0 ? -1 : 1);
          else v = (ht + r) * (v < 0 ? -1 : 1);
        } else {
          let k = r / Math.sqrt(z) - 1;
          u += k * dx;
          v += k * dy;
        }
        x = a + u * c - v * s;
        y = b + u * s + v * c;
        changed = true;
      }
      for (let j = 0; j < this.circles.length; j++) {
        const [a, b, rad] = this.circles[j];
        let u = x - a,
          v = y - b,
          d = u * u + v * v;
        if (d < (rad + r) ** 2 - 0.000001) {
          let f = (rad + r) / max(0.001, Math.sqrt(d));
          x = a + u * f;
          y = b + v * f;
          changed = true;
        }
      }
      if (!changed) break;
    }
    x = clamp(x, -23.2, 23.2);
    y = clamp(y, -23.38, 24.78);
    const mid = this.world.meta.river;
    if (abs(y - mid) < 4.836) {
      let safe = false;
      for (const [a, w, l] of this.world.meta.spans) if (abs(a - x) < w - 0.169) safe = true;
      if (!safe) y = mid + (y >= mid ? 4.959 : -4.959);
    }
    return [x, y];
  }
  walk(dx, dy) {
    const n = max(1, Math.ceil(hypot(dx, dy) / 0.085));
    let x = this.s.x,
      y = this.s.y;
    for (let i = 0; i < n; ++i) {
      const [u, v] = this.resolve(x + dx / n, y + dy / n);
      if (hypot(u - x, v - y) < 0.21) {
        x = u;
        y = v;
      }
    }
    let d = hypot(this.s.x - x, this.s.y - y);
    this.s.x = x;
    this.s.y = y;
    return d;
  }
  jump(id) {
    const s = this.s;
    if (id === 'start') Object.assign(s, opening);
    else {
      let a = this.areas.find((t) => t.id === id);
      if (!a) return;
      let { p, eye } = a;
      const q = min(1, (a.reach - 0.34) / hypot(p[0] - eye[0], p[1] - eye[1]));
      [s.x, s.y] = this.resolve(p[0] + q * (eye[0] - p[0]), p[1] + q * (eye[1] - p[1]));
      s.yaw = atan2(p[0] - s.x, p[1] - s.y);
      s.pitch =
        {
          bell: 0.045,
          workshop: 0.135,
          bakery: -0.207,
          mail: -0.133,
          deer: 0.023,
          sleigh: -0.213,
          station: 0.069,
        }[id] || 0;
    }
    s.z = this.ground(s.x, s.y) + 1.642;
    this.velX = this.velY = 0;
    this.bob = 0;
    this.stride = 0;
    this.base = s.z;
    this.next = this.walked + 0.36;
  }
  tick(dt, forwards, lateral, speed, steady, stepSound) {
    const s = this.s;
    const l = max(1, hypot(forwards, lateral));
    const dx = ((forwards * sin(s.yaw) + lateral * cos(s.yaw)) * speed) / l;
    const dy = ((forwards * cos(s.yaw) - lateral * sin(s.yaw)) * speed) / l;
    let gain = 1 - Math.exp(-14 * dt);
    this.velX += (dx - this.velX) * gain;
    this.velY += (dy - this.velY) * gain;
    let d = this.walk(this.velX * dt, this.velY * dt);
    this.walked += d;
    let pace = clamp(d / max(0.0001, dt) / 2.61, 0, 1.35);
    this.bob += (pace - this.bob) * gain;
    this.base += (this.ground(s.x, s.y) + 1.642 - this.base) * (1 - Math.exp(-13 * dt));
    this.stride += (d * PI * 2) / (speed > 3.32 ? 0.966 : 0.829);
    s.z =
      this.base + (steady ? 0 : Math.min(1, this.bob) * sin(this.stride) * 0.023 + 0.0022 * sin(s.t * 1.6));
    if (this.walked > this.next) {
      this.next += speed > 3.32 ? 0.966 : 0.829;
      let onBridge = this.deck(s.x, s.y) != null;
      stepSound(onBridge, speed > 3.32);
      this.last = [s.x, s.y];
    }
  }
  area() {
    let candidate = null,
      mind = 7;
    const s = this.s;
    for (const a of this.areas) {
      let dx = a.p[0] - s.x,
        dy = a.p[1] - s.y,
        d = hypot(dx, dy);
      const dot = dx * sin(s.yaw) + dy * cos(s.yaw);
      const front = (s.y - a.p[1]) * cos(a.angle) - (s.x - a.p[0]) * sin(a.angle);
      if (d < mind && dot > max(0, d * 0.47) && front < 0.24) {
        candidate = { a, d, active: d < a.reach };
        mind = d;
      }
    }
    return candidate;
  }
  place() {
    const { x, y } = this.s;
    if (y < -4.2 && y > -14.9) return x < 7 ? 'Ponte dei Desideri' : 'Ponte delle Poste';
    if (y < -15.1 && x > 3.32 && x < 7.64 && y > -21.2) return 'La slitta';
    if (y < -14.9) return x > 5 ? 'Il porto d’inverno' : x < -3 ? 'La locanda' : 'Ponte dei Desideri';
    if (x > 6 && y > 5.9 && y < 17.5) return 'Cortile delle renne';
    if (x > 4.77 && y < 5.9 && x < 15.2) return 'Le Poste';
    if (x < -12.98 && y > 1.1 && y < 10.1) return 'La Stazione';
    if (x < -4.4 && x > -14.3 && y < 6.7) return 'Il Forno';
    if (y > 10.23 && y < 19.32 && x < 2.252 && x > -9.54) return 'La Bottega';
    if (x < -10 || x > 16 || y > 18.22) return 'Sentiero dei pini';
    return 'Piazza della Stella';
  }
}
export function cartography(el, w, onjump, people) {
  const angle = (a) => (a * 180) / PI;
  el.innerHTML = chart(w);
  const mark = el.querySelector('#expressMark'),
    focus = el.querySelector('#guideCircle');
  const panel = el.closest('#mapPanel');
  const light = (event) => {
    const control = event.target.closest('button');
    const { place, view, neighbor } = control?.dataset ?? {};
    const person = people.find((p) => p.r.name === neighbor);
    const target = person ? [person.x, person.y] : marker(w.world, place || atGlass[view] || view);
    if (!target) {
      focus.setAttribute('visibility', 'hidden');
      return;
    }
    focus.setAttribute('transform', 'translate(' + px(target[0]) + ' ' + py(target[1]) + ')');
    focus.setAttribute('visibility', 'visible');
  };
  panel.addEventListener('pointerover', light);
  panel.addEventListener('focusin', light);
  panel.addEventListener('pointerleave', () => focus.setAttribute('visibility', 'hidden'));
  const legends = [];
  let marks = [['start', 0, -11], ...w.areas.map((a) => [a.id, ...a.p])];
  for (let [id, x, v] of marks) {
    let b = document.createElement('button');
    b.dataset.place = id;
    legends.push(() => {
      b.textContent = tr(labels[id]);
      b.title = tr('Raggiungi') + ' ' + tr(labels[id]);
    });
    const shift = {
      mail: [64, -1],
      station: [-39, -14],
      bakery: [-22, 16],
      bell: [-1, -12],
      sleigh: [26, 20],
      deer: [20, -3],
      workshop: [-13, -15],
    }[id] || [0, 0];
    b.style.top = 'calc(' + (py(v) + shift[1]) / 5.26 + '% - 23px)';
    b.style.left = (px(x) + shift[0]) / 6 + '%';
    b.style.setProperty('--pin', -shift[0] / 6 + 'cqw');
    b.addEventListener('click', () => onjump(id));
    el.appendChild(b);
  }
  const peopleDots = people.map((p, i) => {
    const el0 = document.createElement('i');
    el0.className = 'neighbor ' + (i ? 'wick' : 'letter');
    el0.title = p.r.name;
    el.appendChild(el0);
    let link = document.createElement('button');
    link.dataset.neighbor = p.r.name;
    link.innerHTML =
      '<i class="' +
      (i ? 'wick' : 'letter') +
      '"></i><b>' +
      p.r.name +
      '</b><span></span><svg><use href="#arrow"/></svg>';
    legends.push(() => {
      link.querySelector('span').textContent = tr(i ? 'Lampionaio' : 'Postina');
      link.setAttribute('aria-label', tr('Raggiungi') + ' ' + p.r.name);
    });
    link.addEventListener('click', () => onjump(p.r.name));
    document.getElementById('people').appendChild(link);
    return () => {
      el0.style.left = px(p.x) / 6 + '%';
      el0.style.top = py(p.y) / 5.26 + '%';
    };
  });
  const player = document.createElement('div');
  player.id = 'pointer';
  player.innerHTML =
    '<svg viewBox="0 0 24 24"><path d="m12 1 9 21-9-5-9 5Z" fill="#a52420" stroke="#fff4d5" stroke-width="1.7"/></svg>';
  el.appendChild(player);
  return () => {
    focus.setAttribute('visibility', 'hidden');
    const t = w.s.express;
    mark.setAttribute('visibility', t ? 'visible' : 'hidden');
    if (t) mark.setAttribute('transform', 'translate(' + px(t.x) + ' ' + py(t.y) + ')');
    legends.forEach((f) => f());
    peopleDots.forEach((f) => f());
    const { x, y, yaw } = w.outside || w.s;
    player.style.left = px(x) / 6 + '%';
    player.style.top = py(y) / 5.26 + '%';
    player.style.transform = 'translate(-50%,-50%) rotate(' + angle(yaw) + 'deg)';
  };
}
