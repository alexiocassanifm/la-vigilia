import * as T from './vendor/three/three.module.js';

// Each row stores the nine nearest individual lamps to a mirrored bauble.
// Pairs of texels keep position, radius and colour in the original world frame.
export function ornaments(rows) {
  const data = new Float32Array(18 * rows.length * 4);
  for (let i = 0; i < rows.length; i++) {
    for (let j = 0; j < rows[i].length; j++) data.set(rows[i][j], (i * 9 + j) * 8);
  }
  const table = new T.DataTexture(data, 18, rows.length, T.RGBAFormat, T.FloatType);
  table.needsUpdate = true;
  return table;
}

// The lantern hangs low against Timo's left leg. Its hood confines the
// strongest emission to the lower hemisphere. Render that cone from the wick.
export function lamplight(renderer, objects, shaders, small) {
  const N = small ? 448 : 896;
  const depth = new T.DepthTexture(2 * N, N, T.UnsignedIntType);
  depth.minFilter = depth.magFilter = T.NearestFilter;
  const target = new T.WebGLRenderTarget(2 * N, N, {
    type: T.UnsignedByteType,
    depthBuffer: true,
    depthTexture: depth,
  });
  target.scissorTest = true;
  const eye = new T.PerspectiveCamera(148, 1, 0.05, 5.43);
  eye.up.set(0, 0, 1);
  const ahead = new T.Vector3(),
    hand = new T.Vector3();
  const lamp = new T.PerspectiveCamera(171, 1, 0.019, 3.8);
  const silhouettes = new T.Scene();
  const pass = new T.MeshBasicMaterial({ side: T.DoubleSide, colorWrite: false });
  const pieces = [];
  const box = new T.Box3(),
    reach = new T.Box3();
  for (const object of objects) {
    if (
      object.isInstancedMesh ||
      object.name.startsWith('Bottega /') ||
      object.name.startsWith('Wayfarer /') ||
      object.name.startsWith('Recess • ') ||
      (!object.userData.cast && !object.name.startsWith('Timo ') && !object.name.startsWith('Nora ')) ||
      [
        'Timo Lantern',
        'Footpaths',
        'Stream',
        'Crown glass',
        'Lantern panes',
        'Sleigh',
        'Wax seal',
      ].includes(object.name)
    )
      continue;
    if (!object.geometry.boundingBox) object.geometry.computeBoundingBox();
    const proxy = new T.Mesh(object.geometry, pass);
    proxy.matrixAutoUpdate = false;
    proxy.matrixWorldAutoUpdate = false;
    silhouettes.add(proxy);
    pieces.push([object, proxy]);
  }
  const matrix = new T.Matrix4();
  shaders.wickSpace = { value: matrix };
  shaders.wickDepth = { value: depth };
  shaders.wickStrength = { value: 0 };
  const walker = new T.Matrix4();
  shaders.walkSpace = { value: walker };
  // Two independently cleared regions share one sampler slot. The lamplighter
  // covers his feet. The visitor's wick scouts the ground and walls ahead.
  function project(sensor, source, radius, region) {
    reach.min.copy(source).addScalar(-radius);
    reach.max.copy(source).addScalar(radius);
    if (!region) reach.max.z = source.z + 0.009;
    for (const [object, proxy] of pieces) {
      if (!object.visible) {
        proxy.visible = false;
        continue;
      }
      object.updateWorldMatrix(true, false);
      if (!object.geometry.boundingBox) object.geometry.computeBoundingBox();
      box.copy(object.geometry.boundingBox).applyMatrix4(object.matrixWorld);
      proxy.visible = reach.intersectsBox(box);
      if (proxy.visible) proxy.matrixWorld.copy(object.matrixWorld);
    }
    target.scissor.set(region * N, 0, N, N);
    target.viewport.copy(target.scissor);
    renderer.setRenderTarget(target);
    renderer.render(silhouettes, sensor);
  }
  return function move(camera, grade) {
    const source = shaders.lantern.value;
    shaders.wickStrength.value = 0;
    if (grade === 0) return;
    const d = camera.position.distanceTo(source);
    if (d <= 15.5 && source.z >= -1.6) {
      shaders.wickStrength.value = 1 - T.MathUtils.smoothstep(d, 10, 15.5);
      lamp.position.copy(source);
      lamp.updateMatrixWorld(true);
      matrix.multiplyMatrices(lamp.projectionMatrix, lamp.matrixWorldInverse);
      project(lamp, source, 3.04, 0);
    }
    const lampPoint = shaders.walkLight.value;
    if (lampPoint.w > 0) {
      hand.set(lampPoint.x, lampPoint.y, lampPoint.z);
      eye.position.copy(hand);
      eye.lookAt(ahead.copy(hand).add(shaders.beam.value));
      eye.updateMatrixWorld(true);
      walker.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse);
      project(eye, hand, 5.43, 1);
    }
  };
}

// The static atlas keeps the slow, soft interreflection. A second light
// camera handles objects that can change their pose during the visit.
export function mooncast(renderer, objects, shaders) {
  const width = 39.1;
  const group = new T.Scene(),
    pairs = [];
  const camera = new T.OrthographicCamera(-width * 0.5, width * 0.5, width * 0.5, -width * 0.5, 0.1, 114);
  const depth = new T.DepthTexture(2, 2, T.UnsignedIntType);
  depth.minFilter = depth.magFilter = T.NearestFilter;
  const buffer = new T.WebGLRenderTarget(2, 2, {
    type: T.UnsignedByteType,
    depthBuffer: true,
    depthTexture: depth,
  });
  const clay = new T.MeshBasicMaterial({ side: T.DoubleSide, colorWrite: false });
  for (const o of objects) {
    if (
      !o.userData.moving ||
      o.name.startsWith('Wayfarer /') ||
      o.name.startsWith('Bottega /') ||
      o.isInstancedMesh ||
      o.name === 'Wax seal'
    )
      continue;
    const instance = new T.Mesh(o.geometry, clay);
    instance.matrixAutoUpdate = false;
    instance.matrixWorldAutoUpdate = false;
    group.add(instance);
    pairs.push([instance, o]);
  }
  const centre = new T.Vector3(0, 1.3, 1.1);
  camera.position.copy(shaders.sunlight.value).multiplyScalar(57).add(centre);
  camera.up.set(0, 0, 1);
  camera.lookAt(centre);
  camera.updateMatrixWorld(true);
  shaders.moonSpace = {
    value: new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
  };
  shaders.travellers = { value: null };
  shaders.moonRadius = { value: 0 };
  return function move(grade) {
    shaders.moonRadius.value = 0;
    if (grade === 0) return;
    const pixels = grade === 2 ? 2048 : 1440;
    buffer.setSize(pixels, pixels);
    for (const [proxy, source] of pairs) {
      proxy.visible = source.visible && (!source.parent || source.parent.visible);
      if (!proxy.visible) continue;
      source.updateWorldMatrix(true, false);
      proxy.matrixWorld.copy(source.matrixWorld);
    }
    renderer.setRenderTarget(buffer);
    renderer.render(group, camera);
    shaders.travellers.value = buffer.depthTexture;
    shaders.moonRadius.value = 1 / pixels;
  };
}
