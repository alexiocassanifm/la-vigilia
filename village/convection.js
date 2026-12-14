import * as T from './vendor/three/three.module.js';
import { unzlibSync } from './vendor/three/fflate.module.js';
import combustion from './combustion.frag';
const U = (value) => ({ value });
const { sin, cos, min, max, floor } = Math;

// Two slices of time are resident on the GPU. Empty rows never enter the archive.
export function candlepower(data, decode) {
  const {
    size: [w, h, d],
    frames,
    length,
    rate,
  } = data;
  const n = frames.length;
  const compressed = unzlibSync(decode(data.data), { out: new Uint8Array(length) });
  if (compressed.length !== length) throw new Error('Invalid volume length');
  function block() {
    const pixels = new Uint8Array(w * h * d);
    const tex = new T.Data3DTexture(pixels, w, h, d);
    tex.format = T.RedFormat;
    tex.minFilter = tex.magFilter = T.LinearFilter;
    tex.generateMipmaps = false;
    tex.unpackAlignment = 1;
    return { tex, pixels, index: -1 };
  }
  let a = block(),
    b = block();
  function supply(slot, i) {
    if (slot.index === i) return;
    const dest = slot.pixels,
      src = compressed;
    dest.fill(0);
    const end = i === n - 1 ? length : frames[i + 1][0];
    let j = frames[i][0];
    while (j < end) {
      const offset = (src[j] + 256 * src[j + 1]) * w + src[j + 2],
        run = src[j + 3];
      j += 4;
      for (let k = 0; k < run; k++) dest[offset + k] = src[j + k];
      j += run;
    }
    slot.index = i;
    slot.tex.needsUpdate = true;
  }
  const lamp = { heat: 1, dx: 0, dz: 0 };
  function track(t) {
    const phase = (((t * rate) % n) + n) % n;
    const i = floor(phase),
      j = (i + 1) % n,
      frac = phase - i;
    const mix = (k) => frames[i][k] + (frames[j][k] - frames[i][k]) * frac;
    lamp.heat = mix(1);
    lamp.dx = mix(2);
    lamp.dz = mix(3);
    return { i, j, frac, lamp };
  }
  function at({ i, j, frac }) {
    if (b.index === i) [a, b] = [b, a];
    supply(a, i);
    supply(b, j);
    return [a.tex, b.tex, frac];
  }
  return { at, track };
}

export const flicker = () => ({
  warming: U(new T.Vector4(0, 0, 0, 1)),
  draftOrigin: U(new T.Vector3()),
  throwLight: U(new T.Matrix4()),
  fireMap: U(null),
  shadowGlow: U(false),
});

// A periodic curl field carried upwards by the hot gas. Differencing a vector
// potential keeps small curls from swelling and contracting the flame.
function eddyField() {
  const n = 48,
    size = n * n * n;
  const matter = new Float32Array(size * 3);
  const hash = new Uint8Array(size * 4);
  let seed = 501273398;
  function random() {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    return (seed >>> 0) / 2147483648 - 1;
  }
  for (let i = 0; i < 3 * size; i++) matter[i] = random();
  const blur = new Float32Array(matter.length);
  for (const step of [1, n, n * n, 1, n, n * n]) {
    for (let i = 0; i < size; i++) {
      const index = floor(i / step) % n;
      const left = (i + (index === 0 ? n - 1 : -1) * step) * 3,
        right = (i + (index === n - 1 ? 1 - n : 1) * step) * 3;
      for (let k = 0; k < 3; k++)
        blur[3 * i + k] = 0.247 * (matter[left + k] + matter[right + k]) + 0.506 * matter[3 * i + k];
    }
    matter.set(blur);
  }
  function delta(i, step, channel) {
    const j = floor(i / step) % n;
    return (
      matter[3 * (i + (j === n - 1 ? 1 - n : 1) * step) + channel] -
      matter[3 * (i + (j ? -1 : n - 1) * step) + channel]
    );
  }
  for (let i = 0; i < size; i++) {
    const v = [
      delta(i, n, 2) - delta(i, n * n, 1),
      delta(i, n * n, 0) - delta(i, 1, 2),
      delta(i, 1, 1) - delta(i, n, 0),
      matter[i * 3] * 1.376,
    ];
    for (let j = 0; j < 4; j++) hash[i * 4 + j] = max(0, min(255, roundEddy(v[j])));
  }
  function roundEddy(v) {
    return Math.round(127.5 + v * 288);
  }
  const noise = new T.Data3DTexture(hash, n, n, n);
  noise.magFilter = noise.minFilter = T.LinearFilter;
  noise.wrapS = noise.wrapT = noise.wrapR = T.RepeatWrapping;
  noise.needsUpdate = true;
  return noise;
}

// Work in the same right-handed local metres as the hearth logs.
export function convection(
  renderer,
  assets,
  decode,
  shaders,
  halls,
  inside,
  type,
  mobile,
  screenVS,
  scene,
) {
  const publicFire = fireflies(scene),
    privateFire = fireflies(inside.room);
  const film = candlepower(assets.hearth, decode);
  const items = [];
  const solid = new T.MeshDepthMaterial({ side: T.DoubleSide });
  solid.colorWrite = false;
  for (const [name, rec] of Object.entries(assets.world.rooms)) {
    if (!rec.fire) continue;
    const model = halls[name];
    const room = new T.Scene();
    room.add(new T.Mesh(model.geometry, solid));
    const u = model.material.uniforms;
    const origin = new T.Vector3().fromArray(rec.fire).add(new T.Vector3(0, 0.312, -0.228));
    u.draftOrigin.value.copy(origin);
    const center = origin.clone().applyAxisAngle(new T.Vector3(0, 0, 1), rec.theta);
    center.x += rec.center[0];
    center.y += rec.center[1];
    items.push({
      name,
      room,
      u,
      origin,
      center,
      angle: rec.theta,
      rot: u.toRoom.value,
      scale: name === 'Inn' ? 1 : 0.899,
      phase: name === 'Inn' ? 1.5 : name === 'Potters' ? 2.31 : 3.64,
    });
  }
  const cabin = new T.Vector3(-2.56, 1.692, 0.419);
  shaders.draftOrigin.value.copy(cabin);
  const desk = {
    name: 'Atelier',
    room: inside.room,
    origin: cabin,
    u: shaders,
    center: cabin,
    rot: new T.Matrix3(),
    scale: 1.04,
    phase: 0,
  };
  const source = new T.PerspectiveCamera(139, 1.31, 0.043, 9.71);
  source.up.set(0, 0, 1);
  const size = mobile ? 448 : 1024;
  const screen = new T.WebGLRenderTarget(size, size, {
    depthBuffer: true,
    depthTexture: new T.DepthTexture(size, size, T.UnsignedIntType),
  });
  screen.depthTexture.minFilter = screen.depthTexture.magFilter = T.NearestFilter;
  const target = new T.WebGLRenderTarget(1, 1, { depthBuffer: false, type });
  const reflection = target.clone();
  const view = new T.Scene(),
    flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2);
  const uniforms = {
    back: U(null),
    solids: U(null),
    t0: U(null),
    t1: U(null),
    vortices: U(eddyField()),
    frost: shaders.frost,
    grade: shaders.grade,
    nearFar: U(new T.Vector2()),
    optics: U(new T.Vector4()),
    rayBasis: U(new T.Matrix3()),
    eye: U(new T.Vector3()),
    amount: U(0),
    phase: U(0),
    shimmer: U(1),
    height: U(1),
    pulse: U(0),
  };
  const shader = new T.ShaderMaterial({
    vertexShader: screenVS,
    fragmentShader: combustion,
    uniforms,
    depthTest: false,
    depthWrite: false,
  });
  const plane = new T.Mesh(new T.PlaneGeometry(2, 2), shader);
  plane.frustumCulled = false;
  view.add(plane);
  const frustum = new T.Frustum(),
    vp = new T.Matrix4(),
    sphere = new T.Sphere(new T.Vector3(), 0.887);
  let current = null,
    frame = null,
    phase = 0,
    stoked = 0,
    lastTime = -1,
    lastItem = null;
  function illuminate(state, camera) {
    camera.layers.enable(3);
    if (current) current.u.shadowGlow.value = false;
    current = state.room ? desk : items.find((it) => it.name === state.hall);
    if (!current && !state.hall) {
      let distance = 132;
      for (const it of items) {
        const d = it.center.distanceToSquared(camera.position);
        if (d < distance) {
          current = it;
          distance = d;
        }
      }
    }
    publicFire(null);
    privateFire(null);
    if (!current) return;
    const { name, u, room, origin } = current;
    const t = state.t;
    phase = t + current.phase + 0.087 * sin(t * 1.094 + current.phase) + 0.039 * sin(t * 2.39);
    frame = film.track(phase);
    const { heat, dx, dz } = frame.lamp;
    stoked = state.tending === name ? state.stoke || 0 : 0;
    const x = origin.x + dx * 1.126 + 0.021 * sin(13.71 * phase);
    const y = origin.y - 0.113 + 0.011 * sin(phase * 9.43);
    const z = origin.z + 0.337 + dz * 0.914 + 0.017 * cos(11.13 * phase) + 0.042 * stoked;
    const power = max(0.64, min(1.47, 0.56 + 0.42 * heat + 0.031 * sin(18.14 * phase) + 0.457 * stoked));
    u.warming.value.set(x, y, z, power);
    uniforms.shimmer.value = power;
    (current === desk ? privateFire : publicFire)(current, phase, stoked);
    if (shaders.grade.value === 0) return;
    if (t !== lastTime || current !== lastItem) {
      source.position.set(x, y, z);
      source.lookAt(x, y - 2.0, z + 0.399);
      source.updateMatrixWorld();
      u.throwLight.value.multiplyMatrices(source.projectionMatrix, source.matrixWorldInverse);
      const keep = room.overrideMaterial;
      room.overrideMaterial = solid;
      renderer.setRenderTarget(screen);
      renderer.render(room, source);
      room.overrideMaterial = keep;
      lastTime = t;
      lastItem = current;
    }
    u.fireMap.value = screen.depthTexture;
    u.shadowGlow.value = true;
  }
  function paint(camera, field, mirror = false) {
    if (!current) return field;
    sphere.center.copy(current.center);
    sphere.center.z += 0.48;
    frustum.setFromProjectionMatrix(
      vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    );
    if (!frustum.intersectsSphere(sphere)) return field;
    const [a, b, f] = film.at(frame);
    const out = mirror ? reflection : target;
    out.setSize(field.width, field.height);
    const m = camera.projectionMatrix.elements;
    uniforms.optics.value.set(m[0], m[5], m[8], m[9]);
    uniforms.nearFar.value.set(camera.near, camera.far);
    uniforms.rayBasis.value.setFromMatrix4(camera.matrixWorld).premultiply(current.rot);
    uniforms.eye.value.subVectors(camera.position, current.center).applyMatrix3(current.rot);
    uniforms.back.value = field.texture;
    uniforms.solids.value = field.depthTexture;
    uniforms.t0.value = a;
    uniforms.t1.value = b;
    uniforms.amount.value = f;
    uniforms.phase.value = phase;
    uniforms.height.value = current.scale;
    uniforms.pulse.value = stoked;
    renderer.setRenderTarget(out);
    renderer.render(view, flat);
    return out;
  }
  return { illuminate, paint };
}

// Luminous flecks stretch along their instantaneous screen-space velocity.
function fireflies(scene) {
  const geo = new T.InstancedBufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  const seed = new T.InstancedBufferAttribute(new Float32Array(4 * 72), 4);
  geo.setAttribute('seed', seed);
  geo.instanceCount = 72;
  const rand = (i) => (((Math.sin(i * 41.51 + 47.571) * 18619.774) % 1) + 1) % 1;
  for (let i = 0; i < 72; i++) seed.setXYZW(i, rand(i), rand(i + 111), rand(i + 321), rand(i + 731));
  const uni = { phase: U(0), glow: U(0), rise: U(1) };
  const mat = new T.ShaderMaterial({
    uniforms: uni,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
    uniform float phase,glow,rise;
    attribute vec4 seed;
    varying vec3 uvPower;
    void main(){
       float j=float(gl_InstanceID);
       float a=fract(phase*(.786+.641*seed.w)+seed.z);
       float ramp=sin(3.141593*a);
       float burst=clamp(1.0+glow*43.-max(.0,j-23.),0.,1.);
       float speed=7.73*a+seed.z*51.+phase*.91;
       float push=.052+.044*seed.x;
       float width=.0021+.00282*seed.z;
       vec3 pos=vec3((seed.x-.5)*.81+push*a*sin(speed)+a*.027*sin(17.*a+j),
                     seed.y*.224-.151+cos(j+6.1*a)*.029,
                     .115+.171*seed.z+(.378+.336*seed.y+.072*glow)*a*rise);
       vec4 v=modelViewMatrix*vec4(pos,1.);
       vec3 motion=mat3(modelViewMatrix)*vec3(push*(sin(speed)+7.73*a*cos(speed)),.0,.442+.313*seed.y);
       vec2 axis=normalize(motion.xy+vec2(.0001));
       vec2 across=vec2(axis.y,-axis.x);
       float size=max(width,-.00129*v.z);
       v.xy+=size*(position.x*across+position.y*axis*(1.81+seed.w*1.804));
       gl_Position=projectionMatrix*v;
       uvPower=vec3(position.xy,burst*ramp*(.336+1.15*seed.y)*(.74+.26*sin(phase*21.+57.*seed.z)));
    }`,
    fragmentShader: `
    varying vec3 uvPower;
    void main(){
       vec2 q=uvPower.xy;
       float fall=max(.0,1.-dot(q,q));
       float intensity=uvPower.z*fall*fall;
       gl_FragColor=vec4(mix(vec3(2.694,.346,.019),vec3(6.11,2.38,.214),intensity),intensity);
    }`,
  });
  const mesh = new T.Mesh(geo, mat);
  mesh.name = 'Flying embers';
  mesh.visible = false;
  mesh.layers.set(3);
  mesh.frustumCulled = false;
  mesh.renderOrder = 12;
  scene.add(mesh);
  return function (item, t, glow) {
    mesh.visible = !!item;
    if (!item) return;
    mesh.position.copy(item.center);
    mesh.rotation.z = item.angle || 0;
    uni.phase.value = t;
    uni.glow.value = glow;
    uni.rise.value = item.scale;
  };
}
