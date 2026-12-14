import { unzlibSync } from './vendor/three/fflate.module.js';
import { BufferAttribute, DynamicDrawUsage } from './vendor/three/three.module.js';

// Each relative pose contains the nonzero part of a displacement field, in local space.
export function targets(archive) {
  const patches = [];
  for (const [role, features] of Object.entries(archive || {})) {
    for (const [key, sets] of Object.entries(features)) {
      for (const [start, count, step, bytes] of sets) {
        const src = Uint8Array.from(atob(bytes), (c) => c.charCodeAt(0));
        const values = unzlibSync(src, { out: new Uint8Array(count * 6) });
        const delta = new Int16Array(values.buffer, values.byteOffset, 3 * count);
        const displacement = new Float32Array(count * 3);
        for (let i = 0; i < count; i++) {
          displacement[3 * i] = step * delta[i];
          displacement[3 * i + 1] = step * delta[count + i];
          displacement[3 * i + 2] = step * delta[2 * count + i];
        }
        patches.push({ role, key, start: 3 * start, displacement });
      }
    }
  }
  return patches;
}

export function deformation(pieces, archive) {
  const patches = targets(archive);
  const items = Object.keys(archive || {}).map((role) => {
    const mesh = pieces[role].geometry;
    mesh.boundingSphere.radius += 0.068;
    const attr = mesh.getAttribute('position');
    const basis = attr.array.slice();
    const local = patches.filter((row) => row.role === role);
    const normals = role !== 'Head';
    if (normals)
      mesh.setAttribute(
        'normal',
        new BufferAttribute(new Float32Array(basis.length), 3).setUsage(DynamicDrawUsage),
      );
    attr.setUsage(DynamicDrawUsage);
    const last = local.map(() => NaN);
    return (weights) => {
      const active = weights[role];
      if (!active) return;
      let changed = false;
      for (let j = 0; j < last.length; j++) {
        const w = active[local[j].key] || 0;
        if (last[j] !== w) {
          changed = true;
          last[j] = w;
        }
      }
      if (!changed) return;
      const out = attr.array;
      out.set(basis);
      for (let j = 0; j < last.length; j++) {
        const factor = last[j];
        if (!factor) continue;
        const { start, displacement } = local[j];
        for (let k = 0; k < displacement.length; k++) out[start + k] += factor * displacement[k];
      }
      attr.needsUpdate = true;
      if (normals) mesh.computeVertexNormals();
    };
  });
  return (weights) => {
    for (const update of items) update(weights);
  };
}
