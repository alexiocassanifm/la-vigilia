import { unzlibSync } from './vendor/three/fflate.module.js';

// Each component has its own byte planes. A prefix sum of the signed deltas
// recovers the original bit patterns, including the half-precision UV values.
function readField(src, at, rows, axes, Type) {
  const values = new Type(rows * axes);
  const bytes = Type.BYTES_PER_ELEMENT;
  for (let k = 0; k < axes; k++) {
    let first = at + k * rows * bytes;
    let acc = 0;
    for (let i = 0, p = k; i < rows; i++, p += axes) {
      const offset = first + i;
      let value = src[offset];
      if (bytes > 1) value |= src[offset + rows] << 8;
      if (bytes === 4) value |= (src[offset + 2 * rows] << 16) | (src[offset + 3 * rows] << 24);
      acc = (acc + ((value >>> 1) ^ -(value & 1))) | 0;
      values[p] = acc;
    }
  }
  return values;
}
export function geometryReader(meta, records, decode) {
  let group = 0,
    block = null,
    start = 0,
    end = 0,
    expected = 0;
  function demand(at) {
    if (at !== expected) throw new Error('Mesh sequence');
    if (at < end) return;
    const [offset, length, data] = records[group++];
    if (at !== offset || !(length > 0)) throw new Error('Mesh boundary');
    block = unzlibSync(decode(data), { out: new Uint8Array(length) });
    if (block.byteLength !== length) throw new Error('Incomplete mesh block');
    start = offset;
    end = offset + length;
  }
  demand(0);
  const heights = new Float32Array(block.buffer, block.byteOffset, meta.n ** 2).slice();
  expected = heights.byteLength;
  const align = (length) => (length + 3) & ~3;
  function next(n, indices, at) {
    demand(at);
    let i = at - start;
    function read(Type, axes, count = n) {
      const result = readField(block, i, count, axes, Type);
      i += align(result.byteLength);
      return result;
    }
    const pos = read(Uint16Array, 3);
    const normal = read(Int8Array, 3);
    const ink = block.slice(i, i + 4 * n);
    i += 4 * n;
    const uv = read(Uint16Array, 2);
    const tri = read(n < 65536 ? Uint16Array : Uint32Array, 1, indices);
    expected = i + start;
    if (expected > end) throw new Error('Object crosses mesh boundary');
    if (expected === end) block = null;
    return { pos, normal, ink, uv, tri };
  }
  return { heights, next };
}
