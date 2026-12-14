import assert from 'node:assert/strict';
import data from './world.json';
import { Group } from './vendor/three/three.module.js';
import { Walk } from './trails.js';
import { Visits, local } from './visits.js';
import { duration, engage, mechanical, station } from './machinery.js';

const w = new Walk(data, new Float32Array(await Bun.file('world.raw').arrayBuffer())),
  visits = new Visits(w),
  s = w.s;
const parts = Object.fromEntries(data.assets.map(([n]) => [n, new Group()]));
const driven = new Set(),
  uniforms = {};
const motion = mechanical(data, parts, uniforms, driven);
for (const shop of ['Harbour', 'Weavers', 'Potters']) {
  const rec = data.rooms[shop];
  visits.inside(shop);
  const a = station(s, rec);
  assert.equal(a.a.id, rec.use[0]);
  s.yaw += Math.PI;
  assert.ok(!station(s, rec));
  const [id] = rec.use;
  assert.ok(duration(id) > 3.5);
  for (let i = 0; i < 3; i++) {
    s.t += 1.273;
    motion(s);
    const before = rec.devices.map(([name]) => parts[name].quaternion.clone());
    engage(s, id);
    motion(s);
    rec.devices.forEach(([name], j) => assert.ok(before[j].angleTo(parts[name].quaternion) < 0.00001));
    assert.equal(s.devices[id].n, i + 1);
    const progress = uniforms.exhibit.value.clone();
    for (let n = 0; n < Math.ceil((duration(id) + 0.32) * 24); n++) {
      s.t += 1 / 24;
      motion(s);
      for (const [name] of rec.devices) {
        assert.ok(driven.has(name));
        const ob = parts[name],
          p = ob.position;
        const [u, v] = local(rec, p.x, p.y);
        assert.ok(Math.abs(u) < rec.bounds[0] && v > 0 && v < rec.bounds[1]);
        assert.ok(p.z > rec.floor && p.z < rec.bounds[2]);
        assert.ok(Math.abs(ob.quaternion.length() - 1) < 1e-5);
      }
      const q = uniforms.exhibit.value;
      assert.ok(q.x >= 0 && q.x <= 1 && q.y >= progress.y && q.z >= 0 && q.z < 5);
      progress.copy(q);
    }
    assert.ok(uniforms.exhibit.value.x === 0);
  }
  console.log(shop, rec.devices.length, id);
}
