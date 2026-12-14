import * as T from './vendor/three/three.module.js';
const { sin, cos, hypot, floor, max, min, exp, abs } = Math;

// The depth of each boot is measured against a single snowfall integral.
// Rebuild the sparse patches only when a new step lands or enough powder falls.
export function makeTracks() {
  const size = 2048,
    scale = size / 52;
  const field = new Uint8Array(size * size * 2);
  const map = new T.DataTexture(field, size, size, T.RGFormat, T.UnsignedByteType);
  map.magFilter = map.minFilter = T.LinearFilter;
  map.needsUpdate = true;
  let opposite = 1,
    dirty = false,
    snow = 0,
    last = 0,
    cover = 0.42;
  let patches = [];
  const windowSize = 10;
  function stamp(x, y, ax, ay, factor, cloven = false) {
    let u = (x + 26) * scale,
      v = (y + 26) * scale;
    if (u < 11 || v < 11 || u > size - 11 || v > size - 11) return;
    const cells = [];
    for (let j = floor(v) - windowSize; j <= floor(v) + windowSize; j++) {
      for (let i = floor(u) - windowSize; i <= floor(u) + windowSize; i++) {
        let a = (i + 0.5 - u) / (scale * factor),
          b = (j + 0.5 - v) / (scale * factor);
        let r = ay * a - ax * b,
          fw = ax * a + ay * b;
        if (cloven) {
          // Two splayed halves and the small dewclaws behind the heel.
          const lateral = abs(r);
          const toe = ((lateral - 0.034 - 0.128 * fw) / 0.031) ** 2 + abs((fw - 0.003) / 0.067) ** 2.44;
          const nub = ((lateral - 0.04) / 0.018) ** 2 + ((fw + 0.086) / 0.024) ** 2;
          const d = min(toe, 0.425 + nub);
          if (d > 1.3) continue;
          const pressure = max(0, min(1, 1.31 - 0.98 * d));
          cells.push([2 * (size * j + i), Math.round(255 * pressure), 0]);
          continue;
        }
        // The local heel and toe share an arch, with a rounder outside edge.
        const tip = fw - 0.066;
        let toe = (r / (0.067 + 0.008 * cos(37 * tip))) ** 2 + abs(tip / 0.092) ** 2.41;
        let heel = abs(r / 0.061) ** 2.8 + abs((fw + 0.094) / 0.058) ** 3.29;
        let arch = (r / 0.042) ** 2 + ((fw + 0.022) / 0.09) ** 2;
        let d = min(toe, heel, arch + 0.456);
        if (d > 1.41) continue;
        const pressure = min(1, max(0.0, 1.18 - 0.859 * d)) * (0.916 + 0.084 * cos(fw * 37));
        // Premultiply the distance along the sole by pressure. Filtering then
        // preserves the tread coordinate regardless of the snow's depth.
        cells.push([2 * (size * j + i), Math.round(255 * pressure), min(1, max(0, fw * 2.6 + 0.5))]);
      }
    }
    patches.push({ born: snow, cells });
    dirty = true;
  }
  function step(w) {
    let speed = hypot(w.velX, w.velY);
    if (speed < 0.45) return;
    let fx = w.velX / speed,
      fy = w.velY / speed;
    const h = (opposite *= -1) * 0.111;
    stamp(w.s.x + fy * h, w.s.y - fx * h, fx, fy, 1.05);
  }
  function people(actors) {
    for (const p of actors) {
      if (p.move < 0.7) continue;
      const n = floor((p.cycle - 0.13) * 2);
      if (p.lastTrack === n || n < 0) continue;
      p.lastTrack = n;
      const mark = p.feet[n % 2];
      stamp(mark.x + 0.05 * sin(p.a), mark.y - 0.05 * cos(p.a), sin(p.a), -cos(p.a), p.elf ? 0.956 : 0.924);
    }
  }
  const strikes = new Float64Array(8).fill(-Infinity);
  function trail(s, dt) {
    if (!s.grazers || s.welcome || s.hall || s.room || s.ride || s.correspondence || dt <= 0) return;
    for (const [index, animal] of s.grazers.entries()) {
      if (animal.speed < 0.124) continue;
      for (const [limb, hoof] of animal.prints.entries()) {
        const key = 4 * index + limb;
        if (!hoof.planted || hoof.age > dt + 0.022 || abs(hoof.at - strikes[key]) < 0.001) continue;
        strikes[key] = hoof.at;
        if ((hoof.x - s.x) ** 2 + (hoof.y - s.y) ** 2 > 14 * 14) continue;
        stamp(hoof.x, hoof.y, sin(hoof.yaw), -cos(hoof.yaw), hoof.size, true);
      }
    }
  }
  function advance(dt, rate) {
    snow += rate * dt;
    // Traffic keeps the path open. Snow retreats slowly from the wettest boards.
    cover = 1 - (1 - cover) * exp(-dt * 0.122 * rate);
    cover *= exp(-dt * (0.008 + 0.017 * (1 - rate)));
    if (snow - last > 0.263 && patches.length) dirty = true;
    if (dirty) {
      for (const a of patches)
        for (let k = 0; k < a.cells.length; k++) field[a.cells[k][0]] = field[a.cells[k][0] + 1] = 0;
      patches = patches.slice(-384).filter((a) => snow - a.born < 18);
      for (const a of patches) {
        let fill = (snow - a.born) / 18;
        for (let k = 0; k < a.cells.length; k++) {
          const [index, d, sole] = a.cells[k];
          const strength = Math.round(d * (1 - fill * 0.526) - 121 * fill);
          if (strength > field[index]) {
            field[index] = strength;
            field[index + 1] = Math.round(sole * strength);
          }
        }
      }
      last = snow;
      dirty = false;
      map.needsUpdate = true;
    }
    return cover;
  }
  return {
    map,
    step,
    people,
    trail,
    advance,
    get cover() {
      return cover;
    },
    get count() {
      return patches.length;
    },
  };
}
