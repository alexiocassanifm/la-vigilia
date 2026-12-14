import * as T from './vendor/three/three.module.js';
import vapor from './volume.frag';
const vertex = `
attribute vec4 centre;
attribute vec4 gate;
attribute vec4 extent;
varying vec3 worldPoint;
flat varying vec4 source,windowData,bounds;
void main(){
 source=centre;windowData=gate;bounds=extent;
 worldPoint=centre.xyz+extent.xyz*position;
 gl_Position=projectionMatrix*viewMatrix*vec4(worldPoint,1.);
}`;

// Integrate only the intervals occupied by light or smoke. The solid depth
// buffer terminates a ray on the visible surface, even inside a volume.
export function haze(renderer, world, shaders, field, type) {
  const scene = new T.Scene();
  const layer = new T.WebGLRenderTarget(1, 1, { depthBuffer: false, stencilBuffer: false, type });
  const res = new T.Vector2(),
    planes = new T.Vector2();
  const uniform = {
    ...shaders,
    invSize: { value: res },
    nearFar: { value: planes },
    solids: { value: field.depthTexture },
  };
  function clusters(name, rows, kind) {
    const geo = new T.InstancedBufferGeometry();
    const box = new T.BoxGeometry(2, 2, 2);
    geo.setAttribute('position', box.attributes.position);
    geo.setIndex(box.index);
    for (const [i, label] of ['centre', 'gate', 'extent'].entries()) {
      const data = new T.InstancedBufferAttribute(new Float32Array(rows.length * 4), 4);
      rows.forEach((s, j) => data.setXYZW(j, ...s.slice(4 * i, 4 * i + 4)));
      geo.setAttribute(label, data);
    }
    geo.instanceCount = rows.length;
    const material = new T.ShaderMaterial({
      defines: { [kind]: 1 },
      uniforms: uniform,
      vertexShader: vertex,
      fragmentShader: vapor,
      side: T.BackSide,
      depthWrite: false,
      depthTest: false,
      transparent: true,
      blending: T.AdditiveBlending,
      premultipliedAlpha: true,
    });
    const mesh = new T.Mesh(geo, material);
    mesh.name = name;
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
  }
  const sunshine = clusters('First light', [[0, 0, 6.45, 1, 0, 0, 0, 0, 40, 40, 9.23, 1]], 'SUNSHAFTS');
  const chimney = clusters(
    'Chimney smoke',
    world.smoke.map(([x, y, z, s]) => [
      x + 1.12,
      y + 0.37,
      z + 2.682,
      s,
      x,
      y,
      z,
      1,
      5.72,
      4.32,
      2.822,
      0.0,
    ]),
    'SMOKE',
  );
  const lamp = clusters(
    'Lamplight',
    world.lights
      .filter((o) => o[4] >= 5.4 && o[3] > 1.4)
      .map(([x, y, z, g]) => [x, y, z - 1.11, g, x, y, z, 1, 1.61, 1.61, 1.43, 0.0]),
    'LAMPLIGHT',
  );
  const pane = clusters(
    'Window light',
    world.windows
      .filter((o) => o[9] && o[2] < 3 && o[7] > 0.42)
      .map(([x, y, z, a, w, h, n, g]) => [
        x + 1.747 * Math.sin(a),
        y - 1.747 * Math.cos(a),
        z - 0.62,
        g,
        Math.cos(a),
        Math.sin(a),
        w,
        h,
        3.257,
        3.257,
        1.662,
        n,
      ]),
    'SHAFT',
  );
  function resize(w, h) {
    const factor = shaders.grade.value === 2 ? 0.598 : shaders.grade.value === 1 ? 0.423 : 0.25;
    const nx = Math.max(2, Math.round(w * factor)),
      ny = Math.max(2, Math.round(h * factor));
    layer.setSize(nx, ny);
    res.set(1 / nx, 1 / ny);
  }
  function render(camera) {
    planes.set(camera.near, camera.far);
    uniform.solids.value = field.depthTexture;
    const alpha = renderer.getClearAlpha();
    renderer.setClearAlpha(0);
    renderer.setRenderTarget(layer);
    lamp.visible = pane.visible = shaders.grade.value > 0;
    sunshine.visible = shaders.grade.value > 0 && shaders.dawn.value > 0.001;
    renderer.render(scene, camera);
    renderer.setClearAlpha(alpha);
  }
  return { resize, render, map: layer.texture };
}
