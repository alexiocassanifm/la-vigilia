import * as T from './vendor/three/three.module.js';

// A grid of 4.8 m tiles shares every edge with the survey mesh. Only the
// walking surface near the eye has a sample spacing of four centimetres.
export function paving(original, scene, meta) {
  const cells = 20,
    subdivision = 6,
    n = meta.n,
    edge = meta.extent;
  const count = (n - 1) / cells,
    length = (2 * edge) / count;
  const source = original.geometry,
    surfaces = [];
  const attributes = ['position', 'normal', 'paint', 'uv', 'sunUV'].filter((name) =>
    source.hasAttribute(name),
  );
  const vec = new T.Vector3(),
    keep = original.material;
  const indexed = new Map();
  function index(div) {
    if (indexed.has(div)) return indexed.get(div);
    const a = cells * div,
      b = a + 1,
      tri = new Uint16Array(a * a * 6);
    for (let i = 0, k = 0; i < a; ++i)
      for (let j = 0; j < a; ++j) {
        const f = i * b + j;
        tri[k++] = f;
        tri[k++] = f + 1;
        tri[k++] = f + b;
        tri[k++] = f + 1;
        tri[k++] = f + 1 + b;
        tri[k++] = f + b;
      }
    const id = new T.BufferAttribute(tri, 1);
    indexed.set(div, id);
    return id;
  }
  function subdivide(t, div) {
    const grid = new T.BufferGeometry();
    const a = div * cells + 1;
    for (const name of attributes) {
      const data = source.getAttribute(name);
      const size = data.itemSize;
      const buf = new Float32Array(a * a * size),
        raw = data.array;
      const factor = !data.normalized
        ? 1
        : raw instanceof Int8Array
          ? 1 / 127
          : raw instanceof Uint8Array
            ? 1 / 255
            : 1 / 65535;
      for (let y = 0, p = 0; y < a; y++) {
        const j = Math.min(cells - 1, Math.floor(y / div)),
          v = y / div - j;
        for (let x = 0; x < a; x++) {
          const i = Math.min(cells - 1, Math.floor(x / div)),
            u = x / div - i;
          const upper = u + v > 1;
          const k = size * ((t.j + j) * n + t.i + i);
          const corner = k + (upper ? size * (n + 1) : 0),
            b = k + size,
            c = k + n * size;
          const w0 = upper ? u + v - 1 : 1 - u - v,
            w1 = upper ? 1 - v : u,
            w2 = upper ? 1 - u : v;
          for (let q = 0; q < size; q++)
            buf[p++] = (raw[corner + q] * w0 + raw[b + q] * w1 + raw[c + q] * w2) * factor;
        }
      }
      grid.setAttribute(name, new T.BufferAttribute(buf, size));
    }
    grid.setIndex(div === 1 ? index(div) : index(div).clone());
    grid.computeBoundingSphere();
    grid.boundingSphere.radius += 0.041;
    return grid;
  }
  const layout = new T.Group();
  layout.name = 'Porphyry';
  for (let j = 0; j < n - 1; j += cells)
    for (let i = 0; i < n - 1; i += cells) {
      const x = -edge + (i / cells + 0.5) * length,
        y = -edge + (j / cells + 0.5) * length;
      const t = { i, j, x, y };
      t.lo = subdivide(t, 1);
      t.o = new T.Mesh(t.lo, keep);
      t.o.matrixAutoUpdate = false;
      layout.add(t.o);
      surfaces.push(t);
    }
  original.visible = false;
  scene.add(layout);
  function step(camera, quality) {
    for (const t of surfaces) {
      const dx = Math.max(0, Math.abs(camera.x - t.x) - 0.5 * length);
      const dy = Math.max(0, Math.abs(camera.y - t.y) - 0.5 * length);
      const d2 = dx * dx + dy * dy + camera.z * camera.z;
      if (quality >= 1 && d2 < 55) {
        if (!t.hi) t.hi = subdivide(t, subdivision);
        t.o.geometry = t.hi;
      } else {
        t.o.geometry = t.lo;
        if (t.hi && (quality < 1 || d2 > 324)) {
          t.hi.dispose();
          t.hi = null;
        }
      }
    }
  }
  return { step, layout };
}
