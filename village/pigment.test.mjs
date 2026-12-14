import assert from 'node:assert/strict';
import world from './world.json';

// The fourth byte is the material identifier. All corners must agree so
// that interpolation recovers the same identifier at every sample.
const bytes = await Bun.file('world.raw').arrayBuffer();
const align = (n) => (n + 3) & ~3;
let count = 0;
const used = new Set();
for (const [name, n, k, , , , , , offset] of world.assets) {
  const first = offset + align(6 * n) + align(3 * n);
  const colors = new Uint8Array(bytes, first, n * 4);
  const Index = n < 65536 ? Uint16Array : Uint32Array;
  const index = new Index(bytes, first + n * 8, k);
  for (let i = 0; i < k; i += 3) {
    const material = colors[index[i] * 4 + 3];
    if (material !== colors[index[i + 1] * 4 + 3] || material !== colors[index[i + 2] * 4 + 3]) {
      assert.fail(name + ' face ' + i / 3 + ' contains multiple materials');
    }
    used.add(material);
    count++;
  }
}
assert.ok(count > 0 && used.size > 16);
console.log('Palette', used.size, 'materials across', count, 'triangles');
