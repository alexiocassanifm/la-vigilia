import * as T from './vendor/three/three.module.js';
import { keepsake } from './vellum.js';
import { perform } from './santa.js';
import { deformation } from './expressions.js';
import interior from './atelier.frag';
import lens from './spectacles.frag';
export function stage(world, names, shaders, surface, renderer, depthPass, keyMap) {
  const room = new T.Scene(),
    pieces = {};
  const light = new T.PerspectiveCamera(88, 1, 0.28, 12);
  light.position.set(-1.207, -1.207, 2.52);
  light.up.set(0, 0, 1);
  light.lookAt(0, 0.485, 1.27);
  light.updateMatrixWorld();
  shaders.roomSpace = {
    value: new T.Matrix4().multiplyMatrices(light.projectionMatrix, light.matrixWorldInverse),
  };
  shaders.roomDepth = { value: null };
  const [x, y, z, theta] = world.mirror;
  const silver = names['Bottega / Looking glass'];
  const center = new T.Vector3(x, y, z),
    normal = new T.Vector3(Math.sin(theta), -Math.cos(theta), 0);
  const mirror = new T.PerspectiveCamera(),
    visitor = new T.Vector3(),
    eye = new T.Vector3();
  const reflected = new T.WebGLRenderTarget(680, 516, {
    type: renderer.extensions.has('EXT_color_buffer_float') ? T.HalfFloatType : T.UnsignedByteType,
    depthBuffer: true,
    depthTexture: new T.DepthTexture(680, 516, T.UnsignedIntType),
  });
  shaders.glassImage = { value: null };
  shaders.fittings = { value: null };
  const interiorProbe = new T.WebGLCubeRenderTarget(128, {
    type: renderer.extensions.has('EXT_color_buffer_float') ? T.HalfFloatType : T.UnsignedByteType,
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  });
  const brass = new T.CubeCamera(0.064, 55, interiorProbe);
  brass.position.set(0.111, -1.34, 1.378);
  shaders.glassSpace = { value: new T.Matrix4() };
  shaders.glassPlane = { value: new T.Vector4(...normal.toArray(), -normal.dot(center)) };
  shaders.inGlass = { value: false };
  shaders.handA = { value: new T.Vector3() };
  shaders.handB = { value: new T.Vector3() };
  const material = surface(interior);
  for (const [name, [parent, position, rotation]] of Object.entries(world.parts)) {
    const obj = names['Bottega / ' + name];
    pieces[name] = obj;
    (parent ? pieces[parent] : room).add(obj);
    obj.material = material;
    obj.position.fromArray(position);
    obj.rotation.set(...rotation, 'ZYX');
    obj.updateMatrix();
  }
  const lenses = pieces.Lenses;
  if (lenses) {
    const glass = (lenses.material = surface(lens));
    glass.transparent = true;
    glass.depthWrite = false;
    glass.forceSinglePass = true;
    lenses.renderOrder = 3;
  }
  const expression = deformation(pieces, world.features);
  const frustum = new T.Frustum(),
    vp = new T.Matrix4();
  function draw(state, camera, hearth) {
    expression(perform(pieces, state));
    hearth.illuminate(state, camera);
    pieces['Glove L'].localToWorld(shaders.handA.value.set(0, -0.116, 0));
    pieces['Glove R'].localToWorld(shaders.handB.value.set(0, -0.116, 0));
    shaders.roomDepth.value = null;
    if (lenses) lenses.visible = false;
    room.overrideMaterial = depthPass;
    renderer.setRenderTarget(keyMap);
    renderer.render(room, light);
    room.overrideMaterial = null;
    shaders.roomDepth.value = keyMap.depthTexture;
    if (!shaders.fittings.value) {
      silver.visible = false;
      brass.update(renderer, room);
      silver.visible = true;
      shaders.fittings.value = interiorProbe.texture;
    }
    if (lenses) lenses.visible = !state.bare;
    const d = normal.dot(eye.subVectors(camera.position, center));
    frustum.setFromProjectionMatrix(
      vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    );
    if (d > 0.01 && frustum.intersectsObject(silver)) {
      mirror.copy(camera);
      mirror.position.addScaledVector(normal, -2 * d);
      camera.getWorldDirection(visitor);
      mirror.lookAt(visitor.reflect(normal).add(mirror.position));
      mirror.updateMatrixWorld();
      shaders.glassSpace.value.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse);
      shaders.inGlass.value = true;
      shaders.glassImage.value = null;
      silver.visible = false;
      renderer.setRenderTarget(reflected);
      renderer.render(room, mirror);
      silver.visible = true;
      shaders.inGlass.value = false;
      shaders.glassImage.value = hearth.paint(mirror, reflected, true).texture;
    }
  }
  return { room, draw, pieces, note: keepsake(pieces.Drawing, shaders) };
}
