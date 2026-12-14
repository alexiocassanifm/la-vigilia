import * as T from './vendor/three/three.module.js';

// A glass light is a bounded plane, with the walkable side in front of its normal.
export function windows(rows) {
  return rows.map(([x, y, z, theta, width, height, panes, light, style, deep], id) => {
    const normal = new T.Vector3(Math.sin(theta), -Math.cos(theta), 0);
    const center = new T.Vector3(x, y, z).addScaledVector(normal, 0.015);
    return {
      id,
      center,
      normal,
      right: new T.Vector3(Math.cos(theta), Math.sin(theta), 0),
      theta,
      width,
      height,
      panes,
      light,
      style,
      deep,
    };
  });
}
const diff = new T.Vector3(),
  eye = new T.Vector3(),
  look = new T.Vector3(),
  point = new T.Vector3();
export function targetGlass(lights, s, max = 2.19, ray = null) {
  const pitch = s.pitch + (s.tilt || 0),
    heading = s.yaw + (s.glance || 0);
  const c = Math.cos(pitch);
  eye.set(s.x, s.y, s.z);
  look.set(Math.sin(heading) * c, Math.cos(heading) * c, Math.sin(pitch));
  if (ray) look.copy(ray);
  let nearest = null;
  for (const item of lights) {
    const { normal, center, width, height, right } = item;
    diff.subVectors(eye, center);
    if (diff.lengthSq() > max * max + 2.01) continue;
    const facing = look.dot(normal),
      d = diff.dot(normal);
    if (Math.abs(facing) < 0.245 || (!s.hall && d < 0)) continue;
    const range = -d / facing;
    if (range < 0.05 || range > max) continue;
    point.copy(eye).addScaledVector(look, range);
    diff.subVectors(point, center);
    const u = diff.dot(right) / width,
      v = diff.z / height;
    if (Math.abs(u) > 0.487 || Math.abs(v) > 0.484) continue;
    nearest = { a: { id: 'clearPane', p: point.toArray() }, item, u, v, d: range, active: true };
    max = range;
  }
  return nearest;
}
export function lookingGlass(renderer, scene, field, glass, shaders, world, type, instancesAt) {
  const lights = windows(world.windows);
  const camera = new T.PerspectiveCamera(),
    clip = new T.Frustum();
  const mat = new T.Matrix4(),
    local = new T.Vector3(),
    left = new T.Vector3();
  const target = new T.WebGLRenderTarget(384, 384, {
    type,
    depthBuffer: true,
    minFilter: T.LinearMipmapLinearFilter,
    generateMipmaps: true,
  });
  const U = (value) => ({ value });
  const strokes = Array.from({ length: 24 }, () => new T.Vector4(0, 0, -300, -300));
  Object.assign(shaders, {
    silver: U(null),
    silverSpace: U(new T.Matrix4()),
    silverPane: U(new T.Vector4()),
    glassFoot: U(new T.Vector2()),
    fogCloth: U(strokes),
    recent: U(0),
    roomColour: U(null),
    captureGlass: U(false),
  });
  const cache = { at: -999, id: -1, eye: new T.Vector3(), grade: -1 };
  let copy = null,
    active = false,
    last = -999;
  glass.material.forceSinglePass = true;
  glass.onBeforeRender = (renderer, scene, cam) => {
    const usable = active && renderer.getRenderTarget() === field && !field.samples;
    shaders.captureGlass.value = usable;
    if (!usable) return;
    if (!copy || copy.image.width !== field.width || copy.image.height !== field.height) {
      copy?.dispose();
      copy = new T.FramebufferTexture(field.width, field.height);
      copy.type = type;
      copy.minFilter = copy.magFilter = T.LinearFilter;
      copy.generateMipmaps = false;
      copy.needsUpdate = true;
    }
    // Read the room exactly once, after opaque geometry and before the glass is drawn.
    renderer.copyFramebufferToTexture(copy);
    shaders.roomColour.value = copy;
    shaders.glassFoot.value.set(1 / field.width, 1 / field.height);
  };
  function wipe(zone, t, quick = false) {
    if (!zone || zone.a.id !== 'clearPane') return;
    if (quick && t - last < 0.03) return;
    const pt = zone.a.p;
    const k = strokes.pop();
    k.set(pt[0], pt[1], pt[2], t);
    strokes.unshift(k);
    last = t;
  }
  function before() {
    active = false;
    shaders.silverPane.value.set(0, 0, 0, 0);
    shaders.silver.value = null;
    shaders.captureGlass.value = false;
  }
  function update(s, current, dir, frustum) {
    const level = shaders.grade.value;
    const time = s.t;
    let match = null,
      best = 0.0,
      dist = 100,
      side = 1;
    shaders.recent.value = time - last < 32 ? 1 : 0;
    for (const light of lights) {
      const { normal, center } = light;
      diff.subVectors(current.position, center);
      const d2 = diff.lengthSq();
      if (d2 > 53) continue;
      const front = normal.dot(diff);
      if (Math.abs(front) < 0.102 || (!s.hall && front < 0)) continue;
      const dot = -diff.dot(dir) / Math.max(0.05, Math.sqrt(d2));
      if (dot < 0.175) continue;
      const scale = Math.abs(front) / Math.sqrt(d2);
      const score = ((0.17 + 0.83 * dot * dot) * (0.34 + 0.66 * scale)) / (0.613 + d2);
      if (score > best) {
        best = score;
        match = light;
        dist = front;
        side = front < 0 ? -1 : 1;
      }
    }
    if (!match || level === 0) return;
    active = best > 0.027;
    if (!active) return;
    const { center, normal, id } = match;
    const amplitude =
      1 -
      T.MathUtils.smoothstep(Math.sqrt(diff.subVectors(current.position, center).lengthSq()), 3.45, 5.691);
    if (amplitude <= 0.001 || Math.abs(dist) < 0.15) return;
    if (
      cache.id !== id ||
      cache.grade !== level ||
      time < cache.at ||
      time - cache.at > (level === 2 ? 0.069 : 0.124) ||
      cache.eye.distanceToSquared(current.position) > 0.00028
    ) {
      camera.position.copy(current.position).addScaledVector(normal, -2 * dist);
      camera.up.set(0, 0, 1);
      camera.lookAt(left.copy(camera.position).addScaledVector(normal, side));
      camera.updateMatrixWorld();
      local.copy(center).applyMatrix4(camera.matrixWorldInverse);
      const near = Math.max(0.083, Math.abs(dist) + 0.004);
      const a = near / Math.abs(dist);
      const rad = Math.max(match.width, match.height) * 0.557;
      camera.near = near;
      camera.far = 216;
      camera.projectionMatrix.makePerspective(
        a * (local.x - rad),
        a * (local.x + rad),
        a * (local.y + rad),
        a * (local.y - rad),
        near,
        camera.far,
      );
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      mat.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      shaders.silverSpace.value.copy(mat);
      clip.setFromProjectionMatrix(mat);
      const size = level === 1 ? 396 : 704;
      if (target.width !== size) target.setSize(size, size);
      // A reflected eye can fall in the building. Occluder tests start at the pane.
      left.copy(center).addScaledVector(normal, 0.071 * side);
      instancesAt(left, clip);
      glass.visible = false;
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
      glass.visible = true;
      instancesAt(current.position, frustum);
      cache.eye.copy(current.position);
      cache.at = time;
      cache.id = id;
      cache.grade = level;
    }
    shaders.silverPane.value.set(center.x, center.y, center.z, amplitude);
    shaders.silver.value = target.texture;
  }
  function pointAt(s, x, y, camera) {
    const v = new T.Vector3(x, y, 0.41).unproject(camera).sub(camera.position).normalize();
    return targetGlass(lights, s, 2.38, v);
  }
  function preserve() {
    const at = last,
      left = strokes.map((p) => p.clone());
    return () => {
      strokes.forEach((v, i) => v.copy(left[i]));
      last = at;
    };
  }
  return { lights, update, before, wipe, pointAt, preserve, focus: (s) => targetGlass(lights, s), strokes };
}
