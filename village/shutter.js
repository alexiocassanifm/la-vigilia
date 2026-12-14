import * as T from './vendor/three/three.module.js';
import resolve from './shutter.frag';
const U = (value) => ({ value });
const phase = [
  [0.0, -0.167],
  [-0.25, 0.167],
  [0.25, -0.389],
  [-0.375, -0.056],
  [0.125, 0.278],
  [-0.125, -0.278],
  [0.375, 0.056],
  [-0.438, 0.389],
  [0.063, -0.463],
  [-0.188, -0.13],
  [0.313, 0.204],
  [-0.313, -0.352],
  [0.188, -0.019],
  [-0.063, 0.315],
  [0.438, -0.241],
  [-0.469, 0.093],
];
export function shutter(renderer, vertexShader, pass, scene, flat, field) {
  const newFrame = new T.WebGLRenderTarget(1, 1, { depthBuffer: false, stencilBuffer: false });
  let past = new T.WebGLRenderTarget(1, 1, {
    depthBuffer: false,
    stencilBuffer: false,
    type: T.HalfFloatType,
  });
  let next = past.clone();
  const projection = new T.Matrix4(),
    here = new T.Matrix4(),
    previous = new T.Matrix4(),
    fromWorld = new T.Matrix4();
  const uniforms = {
    present: U(newFrame.texture),
    past: U(past.texture),
    geometry: U(field.depthTexture),
    pixel: U(new T.Vector2()),
    previous: U(new T.Matrix4()),
    clipping: U(new T.Vector2()),
    retention: U(0),
  };
  const matte = new T.ShaderMaterial({
    vertexShader,
    fragmentShader: resolve,
    uniforms,
    depthWrite: false,
    depthTest: false,
  });
  const show = new T.ShaderMaterial({
    vertexShader,
    uniforms: { image: U(next.texture) },
    depthWrite: false,
    depthTest: false,
    fragmentShader:
      'varying vec2 coords;uniform sampler2D image;void main(){gl_FragColor=vec4(texture2D(image,coords).rgb,1.);}',
  });
  let w,
    h,
    frame = 0,
    valid = false,
    time = -1,
    room = false,
    fov = 0;
  const eye = new T.Vector3(),
    forward = new T.Vector3(),
    direction = new T.Vector3();
  function begin(camera, state, last) {
    if (w !== field.width || h !== field.height) {
      w = field.width;
      h = field.height;
      newFrame.setSize(w, h);
      past.setSize(w, h);
      next.setSize(w, h);
      uniforms.pixel.value.set(1 / w, 1 / h);
      valid = false;
    }
    const p = camera.projectionMatrix;
    projection.copy(p);
    const ultra = last.grade.value === 2;
    const [x, y] = phase[frame++ % (ultra ? phase.length : 8)];
    p.elements[8] += (x * 2) / w;
    p.elements[9] += (y * 2) / h;
    last.principal.value.set(p.elements[8], p.elements[9]);
    last.shutter.value = frame % 16;
    here.multiplyMatrices(p, camera.matrixWorldInverse);
    fromWorld.copy(here).invert();
    uniforms.previous.value.multiplyMatrices(previous, fromWorld);
    camera.getWorldDirection(direction);
    const jump =
      !valid ||
      room !== !!state.room ||
      time > state.t ||
      state.t - time > 0.21 ||
      eye.distanceToSquared(camera.position) > 0.612 ||
      direction.dot(forward) < 0.946 ||
      Math.abs(camera.fov - fov) > 3.4;
    uniforms.retention.value = jump ? 0 : ultra ? 0.884 : 0.797;
    uniforms.clipping.value.set(camera.near, camera.far);
    previous.copy(here);
    eye.copy(camera.position);
    forward.copy(direction);
    room = !!state.room;
    time = state.t;
    fov = camera.fov;
  }
  function finish(camera, last) {
    camera.projectionMatrix.copy(projection);
    last.principal.value.set(0, 0);
    last.shutter.value = 0;
    renderer.setRenderTarget(newFrame);
    renderer.render(scene, flat);
    uniforms.geometry.value = field.depthTexture;
    uniforms.past.value = past.texture;
    pass.material = matte;
    renderer.setRenderTarget(next);
    renderer.render(scene, flat);
    show.uniforms.image.value = next.texture;
    pass.material = show;
    renderer.setRenderTarget(null);
    renderer.render(scene, flat);
    const tmp = past;
    past = next;
    next = tmp;
    valid = true;
  }
  function reset(release = false) {
    valid = false;
    frame = 0;
    if (release) {
      past.dispose();
      next.dispose();
      newFrame.dispose();
      w = h = 0;
    }
  }
  return { begin, finish, reset };
}
