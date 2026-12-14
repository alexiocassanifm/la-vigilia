import assert from 'node:assert/strict';
import world from './world.json';
import { PerspectiveCamera, Vector3 } from './vendor/three/three.module.js';
import {
  prelude,
  flaps,
  stationaryWidth,
  unit,
  center,
  angle,
  clip,
  choreography,
  pointOfPen,
  counterCamera,
  approachCounter,
} from './origami.js';
import { street } from './visits.js';

const { sin, cos, hypot } = Math;
const post = world.rooms.Post;
const alpha = post.theta + angle;
const e = center(post);
const camera = new PerspectiveCamera(35, 1, 0.041, 285);
camera.up.set(0, 0, 1);
let frames = 0,
  widest = 0;
assert.deepEqual(
  pointOfPen(0).map((v) => Math.round(v * 1e8)),
  pointOfPen(1).map((v) => Math.round(v * 1e8)),
);
for (let i = 0; i < flaps.length; i++) {
  const h = flaps[i][1],
    w = flaps[i][2];
  assert.ok(h > 0 && w > 0);
  if (i) assert.ok(flaps[i][4] > flaps[i - 1][4] && flaps[i][6] > flaps[i - 1][6]);
}
for (const aspect of [320 / 768, 9 / 16, 1, 16 / 9, 2.4]) {
  let last = null;
  for (let i = 0; i < prelude * 120; i++) {
    const t = i / 120;
    const c = counterCamera(post, t, aspect);
    const m = choreography(t);
    assert.ok(c.z > 1.174 && c.fov > 14 && c.fov <= 104 && c.focalLength > 0.121);
    if (last) {
      assert.ok(m.trace >= last.trace);
      for (let j = 0; j < 4; j++) assert.ok(m.folds[j] >= last.folds[j]);
    }
    last = m;
    camera.position.set(c.x, c.y, c.z);
    const target = new Vector3(sin(c.yaw) * cos(c.pitch), cos(c.yaw) * cos(c.pitch), sin(c.pitch)).add(
      camera.position,
    );
    camera.aspect = aspect;
    camera.fov = c.fov;
    camera.lookAt(target);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
    function projection(x, y, z) {
      const p = new Vector3(
        e[0] + x * cos(alpha) - y * sin(alpha),
        e[1] + x * sin(alpha) + y * cos(alpha),
        e[2] + z,
      );
      const q = p.project(camera);
      assert.ok(q.z < 1 && q.z > 0);
      return Math.max(Math.abs(q.x), Math.abs(q.y));
    }
    if (t > 0.222 && t < 1.957) assert.ok(projection(...m.q) < 0.846);
    if (t > 2.917 && t < 3.51) {
      for (const y of [-0.5, 0.5])
        for (const x of [-0.5, 0.5]) {
          const q = projection(stationaryWidth * x, 639 * unit * y, 0.000842);
          widest = Math.max(widest, q);
          assert.ok(q < 0.962, 'whole note ' + [aspect, t, q]);
        }
    }
    if (t > 5.13) assert.equal(m.drop, 1);
    frames++;
  }
}
const [x, y] = street(post, -0.06, 3.151);
const seen = approachCounter({ hall: 'Post', x, y, z: 1.591, yaw: -post.theta, pitch: -0.39 }, post);
assert.equal(seen.a.id, 'write');
assert.ok(seen.d < 1.07);
assert.equal(approachCounter({ hall: 'Inn' }, post), null);
console.log('Envelope', frames, 'poses. Farthest corner', widest.toFixed(3));
