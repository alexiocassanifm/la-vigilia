import { stationery } from './quill.js';
import { approach } from './ginger.js';
import { wayfarer } from './wayfarer.js';
import { bellows } from './bellows.js';
import toolVS from './bellows.vert';
import toolFS from './bellows.frag';
import lampVS from './lamp.vert';
import lampFS from './lamp.frag';
import { dolly } from './moonpath.js';
import { nightFlight } from './midnight.js';
import { geometryReader } from './packet.js';
import latitude from './latitude.frag';
import { Walk } from './trails.js';
import * as T from './vendor/three/three.module.js';
import { unzlibSync } from './vendor/three/fflate.module.js';
import vertex from './land.vert';
import materialFS from './land.frag';
import wrapping from './wrapping.frag';
import { lookingGlass } from './looking.js';
import hallFS from './hall.frag';
import { convection, flicker } from './convection.js';
import furnace from './furnace.frag';
import needlework from './needlework.frag';
import paneFS from './pane.frag';
import skyFS from './sky.frag';
import finish from './finish.frag';
import horizons from './bounce.frag';
import { procession } from './procession.js';
import { shutter } from './shutter.js';
import { haze } from './haze.js';
import { paving } from './paving.js';
import { ornaments, lamplight, mooncast } from './lights.js';
import { makeTracks } from './traces.js';
import { stage } from './stage.js';
import { weathers } from './weather.js';
const vec = T.Vector3;
const U = (value) => ({ value });
const { sin, cos, min, max, hypot, floor, round, sqrt } = Math;
export const clamp = (x, a, b) => max(a, min(x, b));
export const bytes = (str) => {
  if (typeof str !== 'string') return str;
  if (Uint8Array.fromBase64) return Uint8Array.fromBase64(str);
  let s = atob(str),
    result = new Uint8Array(s.length);
  for (let i = 0; i < s.length; ++i) result[i] = s.charCodeAt(i);
  return result;
};
const loadImage = (src, wrap, renderer, size) =>
  new Promise((resolve, reject) => {
    const tex = new T.TextureLoader().load(
      src,
      () => {
        if (size && tex.image.width > size[0]) {
          const surface = document.createElement('canvas');
          [surface.width, surface.height] = size;
          const ctx = surface.getContext('2d');
          if (ctx) {
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';
            ctx.drawImage(tex.image, 0, 0, size[0], size[1]);
            tex.image = surface;
            tex.needsUpdate = true;
          }
        }
        tex.colorSpace = T.NoColorSpace;
        tex.wrapS = tex.wrapT = wrap ? T.RepeatWrapping : T.ClampToEdgeWrapping;
        tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
        resolve(tex);
      },
      undefined,
      reject,
    );
  });
// The depth profile is measured from the arch of the boards. A signed
// crosswind field moves the soft edge as snow arrives or melts.
function banks(scene, surface) {
  const paper = surface(materialFS);
  paper.defines = { WOODWORK: 1, DRIFT: 1 };
  paper.name = 'Windrows';
  const beds = new T.Group();
  beds.name = 'Drifting snow';
  for (const [x, w, len] of [
    [0, 2.15, 5.25],
    [17, 1.47, 5.4],
  ]) {
    for (const sign of [-1, 1]) {
      const g = new T.PlaneGeometry(1, 1, 39, 194);
      const p = g.attributes.position;
      const data = new Float32Array(p.count * 4);
      const seed = sign * 5.3 + x * 11.37;
      function depth(a, b) {
        const wind =
          0.062 * sin(b * 2.675 + seed + 0.57 * sin(a * 7 + b * 1.1)) +
          0.091 * cos(b * 1.135 + a * 2.7 + seed * 3.1) +
          0.032 * sin(b * 7.774 - a * 5.8 + seed * 1.211) +
          0.022 * cos(b * 11.23 + a * 11.441 + seed) +
          0.017 * sin(b * 13.47 - a * 16.873 + seed * 0.41);
        return a / w + wind;
      }
      for (let i = 0; i < p.count; i++) {
        const a = (0.56 + 0.702 * p.getX(i)) * w;
        const b = p.getY(i) * 2 * len;
        p.setXYZ(i, x + sign * a, b - 9.2, 0.441 - 0.405 * (b / len) ** 2);
        data[4 * i] = depth(a, b);
        data[4 * i + 1] = (sign * (depth(a + 0.006, b) - depth(a - 0.006, b))) / 0.012;
        data[4 * i + 2] = (depth(a, b + 0.006) - depth(a, b - 0.006)) / 0.012;
        data[4 * i + 3] = (0.81 * b) / len ** 2;
      }
      g.setAttribute('paint', new T.BufferAttribute(data, 4));
      if (sign < 0) {
        const q = g.index.array;
        for (let i = 0; i < q.length; i += 3) {
          const v = q[i];
          q[i] = q[i + 1];
          q[i + 1] = v;
        }
      }
      g.computeBoundingSphere();
      g.boundingSphere.radius += 0.125;
      const bank = new T.Mesh(g, paper);
      bank.name = x === 0 ? 'Star bridge / Snow' : 'Post bridge / Snow';
      beds.add(bank);
    }
  }
  scene.add(beds);
  return beds;
}
function loadPools(data) {
  const table = new Float32Array(32 * 32 * 28 * 4);
  for (let i = 0; i < 32; ++i)
    for (let j = 0; j < 32; ++j) {
      const x = i * 2 - 31,
        y = j * 2 - 31;
      let candidates = [];
      for (const light of data.lights) {
        const [px, py, pz, str, rad] = light;
        let d = hypot(px - x, py - y);
        if (d < rad + 1.414) candidates.push([light, str / (1 + d * d)]);
      }
      candidates.sort((a, b) => b[1] - a[1]);
      candidates.slice(0, 14).forEach(([[px, py, pz, str, r, cr, cg, cb]], k) => {
        table.set(
          [
            px,
            py,
            pz,
            1 / r / r,
            1.65 * str * cr ** 2.21,
            1.65 * str * cg ** 2.21,
            1.65 * str * cb ** 2.21,
            px + py * 3 + pz * 0.609,
          ],
          ((j * 32 + i) * 14 + k) * 8,
        );
      });
    }
  const tex = new T.DataTexture(table, 32 * 28, 32, T.RGBAFormat, T.FloatType);
  tex.needsUpdate = true;
  return tex;
}
function half(v) {
  const k = (v >> 10) & 31,
    r = v & 1023;
  return (v & 32768 ? -1 : 1) * (k ? (1024 + r) * 2 ** (k - 25) : r * 2 ** -24);
}
// Group like surfaces before uploading the index buffer. Opaque siding, lettered signs
// and needles use different programs, so solid walls keep early depth testing.
const family = new Uint8Array(256);
for (const k of [6, 7, 13, 22, 56, 57, 60, 61, 62, 63, 4, 12, 16, 26]) family[k] = 1;
for (const k of [9, 10, 18, 21, 27]) family[k] = 2;
for (const k of [30, 31, 32, 33, 34, 35, 77, 80, 81, 82]) family[k] = 3;
function arrange(name, g, indices, ink, materials) {
  const one = (material) => {
    g.setIndex(new T.BufferAttribute(indices, 1));
    return material;
  };
  if (name.startsWith('Wayfarer / ')) return one(materials[0]);
  if (name.startsWith('Hall / ')) return one(materials[0]);
  if (name.startsWith('Bottega /')) return one(materials[0]);
  if (name === 'Granite divide' || name === 'The far north') return one(materials[7]);
  if (name === 'Footpaths') return one(materials[4]);
  if (name === 'Stream') return one(materials[5]);
  if (name.startsWith('Recess • ')) return one(materials[6]);
  const count = new Uint32Array(4),
    cursor = new Uint32Array(4);
  for (let i = 0; i < indices.length; i += 3) count[family[ink[4 * indices[i] + 3]]] += 3;
  for (let i = 0; i < count.length; i++) if (count[i] === indices.length) return one(materials[i]);
  let n = 0;
  for (let i = 0; i < count.length; i++) {
    if (count[i]) g.addGroup(n, count[i], i);
    cursor[i] = n;
    n += count[i];
  }
  const sorted = new indices.constructor(indices.length);
  for (let i = 0; i < n; i += 3) {
    const f = family[ink[4 * indices[i] + 3]];
    const at = cursor[f];
    sorted[at] = indices[i];
    sorted[at + 1] = indices[i + 1];
    sorted[at + 2] = indices[i + 2];
    cursor[f] += 3;
  }
  g.setIndex(new T.BufferAttribute(sorted, 1));
  return materials;
}
// Recover distances to each cut edge on the unshared faces made by the timber mill.
// Storing the four distances in metres keeps wear continuous on mitres and long boards.
function edgeDistances(vertices, indices, ink) {
  const n = vertices.length / 3;
  let result = null;
  function length(a, b) {
    const x = vertices[a] - vertices[b],
      y = vertices[a + 1] - vertices[b + 1],
      z = vertices[a + 2] - vertices[b + 2];
    return min(65535, Math.round(2048 * Math.sqrt(x * x + y * y + z * z)));
  }
  for (let i = 0; i < indices.length - 5; i += 3) {
    const a = indices[i];
    if (
      indices[i + 1] !== a + 1 ||
      indices[i + 2] !== a + 2 ||
      indices[i + 3] !== a ||
      indices[i + 4] !== a + 2 ||
      indices[i + 5] !== a + 3
    )
      continue;
    i += 3;
    const k = ink[a * 4 + 3];
    if (
      k !== 1 &&
      k !== 6 &&
      k !== 7 &&
      k !== 14 &&
      k !== 28 &&
      k !== 29 &&
      k !== 50 &&
      k !== 54 &&
      k !== 55 &&
      k !== 59
    )
      continue;
    const u = length(3 * a, 3 * a + 3),
      v = length(3 * a, 3 * a + 9);
    if (min(u, v) < 32) continue;
    if (!result) result = new Uint16Array(n * 4).fill(65535);
    const j = 4 * a;
    result[j] =
      result[j + 2] =
      result[j + 5] =
      result[j + 6] =
      result[j + 9] =
      result[j + 11] =
      result[j + 12] =
      result[j + 15] =
        0;
    result[j + 1] = result[j + 4] = result[j + 8] = result[j + 13] = u;
    result[j + 3] = result[j + 7] = result[j + 10] = result[j + 14] = v;
  }
  if (result) return new T.BufferAttribute(result, 4, true);
}
function loadWorld(data, packed, scene, materials, light) {
  const coords = light ? unzlibSync(bytes(light.uv)) : null;
  const { heights, next } = geometryReader(data.meta, packed, bytes);
  let names = {};
  const objects = [];
  let total = 0;
  const assign = (obj, s) => {
    obj.position.fromArray(s);
    obj.rotation.set(s[7], s[8], s[3], 'ZYX');
    obj.scale.fromArray(s, 4);
    obj.updateMatrix();
  };
  for (let [key, n, idx, origin, scale, instances, moves, casts, start] of data.assets) {
    const { pos, normal, ink, uv, tri } = next(n, idx, start);
    const v = new Float32Array(3 * n);
    for (let k = 0; k < 3 * n; k++) v[k] = origin[k % 3] + (scale[k % 3] * pos[k]) / 65535;
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(v, 3));
    g.setAttribute('normal', new T.BufferAttribute(normal, 3, true));
    g.setAttribute('paint', new T.BufferAttribute(ink, 4, true));
    if (key === 'Footpaths') {
      // CPU tessellation of the path also interpolates its texture coordinates.
      const t = Float32Array.from(uv, half);
      g.setAttribute('uv', new T.BufferAttribute(t, 2));
    } else {
      g.setAttribute('uv', new T.Float16BufferAttribute(uv, 2, false));
    }
    const edges = edgeDistances(v, tri, ink);
    if (edges) g.setAttribute('edgeMetric', edges);
    if (coords && light.records[key] !== undefined) {
      const address = coords.byteOffset + light.records[key];
      g.setAttribute(
        'sunUV',
        new T.BufferAttribute(new Uint16Array(coords.buffer, address, 2 * n).slice(), 2, true),
      );
    }
    const baseMat = arrange(key, g, tri, ink, materials);
    g.computeBoundingSphere();
    let obj;
    if (instances.length > 1) {
      obj = new T.InstancedMesh(g, baseMat, instances.length);
      const item = new T.Object3D();
      instances.forEach((s, j) => {
        assign(item, s);
        obj.setMatrixAt(j, item.matrix);
      });
      obj.instanceMatrix.needsUpdate = true;
      obj.computeBoundingSphere();
    } else {
      obj = new T.Mesh(g, baseMat);
      assign(obj, instances[0]);
      obj.userData.rest = instances[0].slice();
    }
    obj.name = key;
    obj.matrixAutoUpdate = !!moves;
    obj.userData.cast = casts;
    obj.userData.moving = moves;
    total += (idx / 3) * instances.length;
    scene.add(obj);
    objects.push(obj);
    names[key] = obj;
  }
  return { names, heights, objects, total };
}
const screenVS = `varying vec2 coords; void main(){coords=uv; gl_Position=vec4(position.xy,0.,1.);}`;
const downsamp = `varying vec2 coords; uniform sampler2D image;uniform vec2 size;uniform float k;
void main(){
 vec2 d=size*1.14;
 vec3 c=texture2D(image,coords).rgb*4.;
 c+=texture2D(image,coords+vec2(-d.x,d.y)).rgb+texture2D(image,coords+vec2(d.x,-d.y)).rgb;
 c+=texture2D(image,coords+d).rgb+texture2D(image,coords-d).rgb;
 c*=.125;
 if(any(isnan(c))||any(isinf(c)))c=vec3(.0);
 if(k>.5){
   float b=max(c.r,max(c.g,c.b));c*=.92*smoothstep(.71,1.52,b);
 }
 gl_FragColor=vec4(c,1.);
}`;
const shadowFS = `varying vec2 vUV;varying float materialId;uniform sampler2D sprays;
void main(){int kind=int(floor(materialId+.5));if(kind==9||kind==21){if(texture2D(sprays,vUV).a<.45)discard;}
 if(kind==18||kind==4||kind==12)discard;
 gl_FragColor=vec4(1.);
}`;
function rect(w, h, opts = {}) {
  return new T.WebGLRenderTarget(w, h, {
    depthBuffer: false,
    stencilBuffer: false,
    type: T.HalfFloatType,
    ...opts,
  });
}
function depth(w, h) {
  const q = new T.DepthTexture(w, h, T.UnsignedIntType);
  q.minFilter = q.magFilter = T.NearestFilter;
  return q;
}
export async function makeView(canvas, assets) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: false,
    powerPreference: 'high-performance',
    alpha: false,
    preserveDrawingBuffer: false,
  });
  let error = null;
  renderer.debug.onShaderError = (gl, program, vs, fs) => {
    error =
      gl.getProgramInfoLog(program) + ' / ' + gl.getShaderInfoLog(vs) + ' / ' + gl.getShaderInfoLog(fs);
    console.error(error);
  };
  const mobile = !!assets.smallScreen || matchMedia('(pointer:coarse)').matches;
  const sizes = (assets.smallScreen && assets.sizes) || {};
  let maxD = mobile ? 1.37 : 1.65;
  let quality = mobile ? 0.79 : 1;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(61, 1, 0.041, 285);
  camera.up.set(0, 0, 1);
  const stream = new T.PerspectiveCamera(),
    sun = new T.OrthographicCamera(-39, 39, 39, -39, 0.5, 177);
  const sunlight = new vec(0.493, 0.949, 0.461).normalize(),
    sunSpace = new T.Matrix4();
  sun.position.copy(sunlight).multiplyScalar(73);
  sun.up.set(0, 0, 1);
  sun.lookAt(0, 0, 0);
  sun.updateMatrixWorld();
  sunSpace.multiplyMatrices(sun.projectionMatrix, sun.matrixWorldInverse);
  const shadowSize = mobile ? 2048 : 3072;
  const shadow = rect(shadowSize, shadowSize, {
    type: T.UnsignedByteType,
    depthBuffer: true,
    depthTexture: depth(shadowSize, shadowSize),
  });
  const creek = rect(512, 320, { depthBuffer: true });
  let hdr = renderer.extensions.has('EXT_color_buffer_float');
  const type = hdr ? T.HalfFloatType : T.UnsignedByteType;
  creek.texture.type = type;
  const field = rect(16, 16, {
    type,
    depthBuffer: true,
    depthTexture: depth(16, 16),
    samples: hdr || mobile ? 0 : 2,
  });
  const pyramid = Array.from({ length: 5 }, () => rect(8, 8, { type }));
  const traces = makeTracks();
  const wetFilm = rect(672, 384, { type, depthBuffer: true });
  wetFilm.texture.minFilter = T.LinearMipmapLinearFilter;
  wetFilm.texture.generateMipmaps = true;
  const bounce = new T.PerspectiveCamera(),
    memory = { origin: new vec(), gaze: new vec(), valid: false };
  const shaders = {
    ...flicker(),
    grade: U(mobile ? 0 : 1),
    pageant: U(0),
    dawn: U(0),
    polar: U(new T.Vector4(0, 1, 0.61, 0.0)),
    bulbs: U(ornaments(assets.world.baubles)),
    sleet: U(new T.Vector2()),
    meltMap: U(null),
    meltSpace: U(new T.Matrix4()),
    weatherField: U(new T.Vector4()),
    current: U(new T.Vector4()),
    cover: U(null),
    sourceCount: U(mobile ? 8 : 14),
    radiance: U(null),
    imprints: U(traces.map),
    time: U(0),
    sunlight: U(sunlight),
    sunSpace: U(sunSpace),
    flip: U(false),
    shade: U(shadow.depthTexture),
    pools: U(loadPools(assets.world)),
    creekSpace: U(new T.Matrix4()),
    creek: U(null),
    celebrating: U(0),
    bakery: U(0),
    postPulse: U(0),
    penAge: U(-1),
  };
  const maps = [
    'sprays',
    'larch',
    'frost',
    'leaves',
    'porphyry',
    'heartwood',
    'aging',
    'rime',
    'clearice',
    'escarpment',
    'embers',
    'twill',
    'glaze',
    'alloy',
    'shale',
    'pastry',
    'alpenglow',
  ];
  const batch = mobile ? 3 : maps.length;
  for (let i = 0; i < maps.length; i += batch) {
    await Promise.all(
      maps.slice(i, i + batch).map(async (name) => {
        const wrap = !['sprays', 'leaves', 'alpenglow'].includes(name);
        const src = assets.maps[name];
        shaders[name] = U(await loadImage(src, wrap, renderer, sizes[name]));
        delete assets.maps[name];
      }),
    );
  }
  const boards = {
    it: shaders.leaves.value,
    en: await loadImage(assets.maps['leaves.en'], false, renderer, sizes['leaves.en']),
  };
  function lettering(language) {
    if (shaders.leaves.value === boards[language]) return;
    shaders.leaves.value = boards[language];
    memory.valid = false;
    accumulation.reset();
  }
  if (assets.light) {
    const tex = await loadImage(assets.light.field, false, renderer, sizes['light-field']);
    tex.minFilter = tex.magFilter = T.LinearFilter;
    tex.generateMipmaps = false;
    tex.anisotropy = 1;
    shaders.penumbra = U(tex);
  } else shaders.penumbra = U(shaders.frost.value);
  function surface(fs) {
    const m = new T.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: fs
        .replace('/*PAPER*/', wrapping)
        .replace('/*HEARTH*/', furnace)
        .replace('/*TEXTILES*/', needlework),
      uniforms: shaders,
      side: T.DoubleSide,
    });
    m.defaultAttributeValues.sunUV = [0, 0];
    m.defaultAttributeValues.edgeMetric = [1, 1, 1, 1];
    return m;
  }
  for (let name of ['lantern', 'elfCenter', 'gnomeCenter', 'bootA', 'bootB', 'bootC', 'bootD'])
    shaders[name] = U(new vec(0, 0, -87));
  function neighbors(actors, dt) {
    weather.exhale(actors, dt);
    traces.people(actors);
    const [a, b] = actors;
    shaders.lantern.value.copy(b.lamp);
    shaders.elfCenter.value.set(a.x, a.y, a.z);
    shaders.gnomeCenter.value.set(b.x, b.y, b.z);
    shaders.bootA.value.copy(a.feet[0]);
    shaders.bootB.value.copy(a.feet[1]);
    shaders.bootC.value.copy(b.feet[0]);
    shaders.bootD.value.copy(b.feet[1]);
  }
  const materials = [
    'WOODWORK',
    'ORNAMENT',
    'CUTOUT',
    'RESIDENT',
    'FLAGSTONE',
    'CREEK',
    'CABINET',
    'ALPINE',
  ].map((familyName) => {
    let m = surface(materialFS);
    m.defines = { [familyName]: 1 };
    m.name = familyName;
    return m;
  });
  let { names, heights, objects, total } = loadWorld(
    assets.world,
    assets.mesh,
    scene,
    materials,
    assets.light,
  );
  for (const [tag, x, y, z, yaw, size] of assets.world.herd.slice(1)) {
    for (const word of ['nose', 'chest', 'eyes', 'earA', 'earB']) {
      const mesh = names[word].clone();
      mesh.name = tag + word;
      mesh.matrixAutoUpdate = true;
      mesh.position.set(x, y, z);
      mesh.rotation.z = yaw;
      mesh.scale.setScalar(size);
      scene.add(mesh);
      names[mesh.name] = mesh;
      objects.push(mesh);
    }
  }
  const survey = new Walk(assets.world, heights);
  const clockwork = procession(assets.world, names, shaders, survey.ground.bind(survey));
  clockwork.step({ ...survey.s, welcome: true });
  const carryLight = wayfarer(names, shaders, lampVS, lampFS);
  const tend = bellows(renderer, shaders, toolVS, toolFS);
  const shadowFromMoon = mooncast(renderer, objects, shaders);
  const shadowFromLamp = lamplight(renderer, objects, shaders, mobile);
  for (const [name, lights] of Object.entries(assets.world.showrooms)) {
    const fill = lights[1] || [0, 0, -12];
    const shader = surface(materialFS);
    shader.defines = { CABINET: 1 };
    shader.uniforms = {
      ...shaders,
      lampPosition: U(new vec().fromArray(lights[0])),
      taper: U(new vec().fromArray(fill)),
    };
    names[name].material = shader;
  }
  const halls = {};
  const ceiling = assets.ceiling;
  const attic = ceiling
    ? await loadImage(ceiling.field, false, renderer, sizes['ceiling-field'])
    : shaders.frost.value;
  if (ceiling) {
    attic.minFilter = attic.magFilter = T.LinearFilter;
    attic.generateMipmaps = false;
    attic.anisotropy = 1;
  }
  const lampBytes = ceiling ? unzlibSync(bytes(ceiling.uv)) : null;
  for (const [key, room] of Object.entries(assets.world.rooms)) {
    const o = names['Hall / ' + key];
    const g = o.geometry;
    if (lampBytes) {
      const offset = lampBytes.byteOffset + ceiling.records[o.name];
      const values = new Uint16Array(lampBytes.buffer, offset, g.attributes.position.count * 4);
      g.setAttribute('hearthUV', new T.BufferAttribute(values, 4, true));
    }
    const sconces = [],
      bulbTint = [];
    for (const [x, y, z, lum, r, cr, cg, cb, sz, pulse] of room.lights) {
      sconces.push(new T.Vector4(x, y, z, 1 / (r * r)));
      bulbTint.push(
        new T.Vector4(1.48 * lum * cr ** 1.93, 1.48 * lum * cg ** 1.79, 1.48 * lum * cb ** 1.58, pulse),
      );
    }
    while (sconces.length < 14) {
      sconces.push(new T.Vector4(0, 0, 0, 0));
      bulbTint.push(new T.Vector4(0, 0, 0, 0));
    }
    const c = cos(room.theta),
      s = sin(room.theta);
    const shader = surface(hallFS.replace('/*LATITUDE*/', latitude));
    shader.name = key;
    shader.defines = { HALL: 1 };
    shader.defaultAttributeValues.hearthUV = [0, 0, 1, 1];
    shader.uniforms = {
      ...shaders,
      ...flicker(),
      lampAtlas: U(attic),
      hasLamp: U(!!lampBytes),
      sconces: U(sconces),
      bulbTint: U(bulbTint),
      toRoom: U(new T.Matrix3().set(c, s, 0, -s, c, 0, 0, 0, 1)),
      extent: U(new T.Vector3().fromArray(room.bounds)),
      liveGleam: U(false),
      gleam: U(null),
      projectionPoint: U(new vec(0, room.bounds[1] * 0.408, 1.699)),
    };
    shader.uniforms.roomNumber = U(room.id);
    o.material = shader;
    if (room.devices?.length) {
      const device = surface(hallFS.replace('/*LATITUDE*/', latitude));
      device.name = key + ' instruments';
      device.defines = { HALL: 1, INSTRUMENT: 1 };
      device.defaultAttributeValues.hearthUV = [0, 0, 1, 1];
      device.uniforms = {
        ...shader.uniforms,
        hasLamp: U(false),
        workbench: U(new T.Vector3(...room.center, 0)),
      };
      for (const [id] of room.devices) {
        const part = names[id];
        part.material = device;
        part.geometry.clearGroups();
      }
    }
    halls[key] = o;
  }
  const glazing = surface(paneFS);
  glazing.side = T.DoubleSide;
  glazing.transparent = true;
  glazing.depthWrite = false;
  names['Crown glass'].material = glazing;
  names['Crown glass'].renderOrder = 2;
  names['Lantern panes'].material = glazing;
  names['Lantern panes'].renderOrder = 3;
  const depthMaterial = surface(shadowFS);
  const kd = mobile ? 768 : 1536;
  const keyMap = rect(kd, kd, { type: T.UnsignedByteType, depthBuffer: true, depthTexture: depth(kd, kd) });
  const inside = stage(assets.world.cabin, names, shaders, surface, renderer, depthMaterial, keyMap);
  const postCounter = stationery(scene, assets.world.rooms.Post, names);
  const holdPaper = inside.note;
  inside.note = (page) => postCounter.register(holdPaper(page));
  const hearth = convection(renderer, assets, bytes, shaders, halls, inside, type, mobile, screenVS, scene);
  scene.overrideMaterial = depthMaterial;
  objects.forEach((o) => {
    o.visible = o.userData.cast && !o.userData.moving;
  });
  shaders.shade.value = null;
  renderer.setRenderTarget(shadow);
  renderer.render(scene, sun);
  shaders.shade.value = shadow.depthTexture;
  // A view from the zenith gives the first surface hit by a flake. Static roofs,
  // pine canopies, the decks and the banks share this single depth image.
  const roofSize = mobile ? 768 : 1536;
  const shelter = rect(roofSize, roofSize, {
    type: T.UnsignedByteType,
    depthBuffer: true,
    depthTexture: depth(roofSize, roofSize),
  });
  const top = new T.OrthographicCamera(-50, 50, 50, -50, 0, 90);
  top.position.set(0, 0, 72);
  top.updateMatrixWorld();
  for (const o of objects) if (o.userData.moving) o.visible = false;
  renderer.setRenderTarget(shelter);
  renderer.render(scene, top);
  shaders.cover.value = shelter.depthTexture;
  objects.forEach((o) => {
    o.visible = true;
  });
  scene.overrideMaterial = null;
  const sky = new T.Mesh(
    new T.SphereGeometry(218, 42, 18),
    new T.ShaderMaterial({
      uniforms: shaders,
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 dir;void main(){dir=position;vec4 p=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);gl_Position=p.xyww;}`,
      fragmentShader: skyFS,
    }),
  );
  sky.renderOrder = -10;
  sky.frustumCulled = false;
  scene.add(sky);
  // Capture a complete six-face view of the static square for the metalwork and glass.
  // A closed section of each house can only hide a window when all four
  // corners of the visible opening lie inside the same shadow volume.
  const houses = assets.world.meta.parcels.map(([name, [x, y], deg, w, d]) => {
    const a = (deg * Math.PI) / 180;
    return { x, y, c: cos(a), s: sin(a), rx: 0.5 * w - 0.41, y0: 1.04, y1: d - 0.493, h: 3.05 };
  });
  function blocked(eye, corners) {
    for (const house of houses) {
      const { x, y, c, s, rx, y0, y1, h } = house;
      const a = c * (eye.x - x) + s * (eye.y - y);
      const b = c * (eye.y - y) - s * (eye.x - x);
      const z = eye.z;
      let hits = 0;
      for (const q of corners) {
        let dx = c * (q.x - eye.x) + s * (q.y - eye.y);
        let dy = c * (q.y - eye.y) - s * (q.x - eye.x);
        let dz = q.z - z;
        const u = Math.abs(dx) < 1e-7 ? 1e7 : 1 / dx,
          v = Math.abs(dy) < 1e-7 ? 1e7 : 1 / dy;
        const t = Math.abs(dz) < 1e-7 ? 1e7 : 1 / dz;
        const lo = max(
          0.0001,
          (u > 0 ? -rx - a : rx - a) * u,
          (v > 0 ? y0 - b : y1 - b) * v,
          (t > 0 ? 0.152 - z : h - z) * t,
        );
        const hi = min(
          0.997,
          (u < 0 ? -rx - a : rx - a) * u,
          (v < 0 ? y0 - b : y1 - b) * v,
          (t < 0 ? 0.152 - z : h - z) * t,
        );
        if (!(hi > lo)) break;
        ++hits;
      }
      if (hits === 4) return true;
    }
    return false;
  }
  const cases = objects
    .filter((o) => (o.isInstancedMesh || o.name.startsWith('Recess • ')) && o.parent === scene)
    .map((o) => {
      const records = assets.world.assets.find((a) => a[0] === o.name)[5];
      const matrices = o.isInstancedMesh ? o.instanceMatrix.array.slice() : null;
      const window = o.name.startsWith('Recess • ');
      const item = new T.Matrix4();
      const list = records.map(([x, y, z, theta, w, depth, h], id) => {
        if (matrices) item.fromArray(matrices, id * 16);
        else item.copy(o.matrixWorld);
        const bound = o.geometry.boundingSphere.clone().applyMatrix4(item);
        bound.radius += 0.041;
        const center = new vec(x, y, z);
        const corners = window
          ? [-1, 1].flatMap((a) =>
              [-1, 1].map(
                (b) =>
                  new vec(
                    x + a * cos(theta) * w * 0.531,
                    y + a * sin(theta) * w * 0.531,
                    z + b * h * 0.531,
                  ),
              ),
            )
          : null;
        return { center, front: window ? new vec(sin(theta), -cos(theta), 0) : null, bound, corners };
      });
      return { o, list, matrices, previous: [] };
    });
  function instancesAt(eye, frustum) {
    for (const set of cases) {
      const { o, list, matrices, previous } = set;
      let count = 0,
        dirty = false;
      for (let i = 0; i < list.length; i++) {
        const { front, center, bound, corners } = list[i];
        if (front && front.x * (eye.x - center.x) + front.y * (eye.y - center.y) < -0.208) continue;
        if (frustum && !frustum.intersectsSphere(bound)) continue;
        if (corners && blocked(eye, corners)) continue;
        if (matrices && previous[count] !== i) {
          o.instanceMatrix.array.set(matrices.subarray(i * 16, i * 16 + 16), count * 16);
          previous[count] = i;
          dirty = true;
        }
        count++;
      }
      o.visible = count > 0;
      if (matrices) {
        o.count = count;
        if (dirty) o.instanceMatrix.needsUpdate = true;
      }
    }
  }
  const panes = lookingGlass(
    renderer,
    scene,
    field,
    names['Crown glass'],
    shaders,
    assets.world,
    type,
    instancesAt,
  );
  const probe = new T.WebGLCubeRenderTarget(mobile ? 128 : 256, {
    type,
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  });
  const probeEye = new T.CubeCamera(0.083, 255, probe);
  probeEye.position.set(-1.73, 2.93, 2.04);
  const hidden = objects.filter(
    (o) =>
      o.visible &&
      (o.userData.moving || o.name === 'Crown glass' || o.name === 'Lantern panes' || o.name === 'Stream'),
  );
  instancesAt(probeEye.position, null);
  for (const o of hidden) o.visible = false;
  probeEye.update(renderer, scene);
  for (const o of hidden) o.visible = true;
  shaders.radiance.value = probe.texture;
  // Photograph the visible walls in lamp coordinates for the brass and glaze.
  for (const hall of Object.values(halls)) {
    const texture = new T.WebGLCubeRenderTarget(mobile ? 88 : 176, {
      type,
      generateMipmaps: true,
      minFilter: T.LinearMipmapLinearFilter,
    });
    const box = new T.Scene(),
      desk = hall.clone();
    desk.matrixAutoUpdate = true;
    desk.position.set(0, 0, 0);
    desk.quaternion.identity();
    const uni = desk.material.uniforms;
    const turn = uni.toRoom.value.clone();
    uni.toRoom.value.identity();
    const sensor = new T.CubeCamera(0.08, 28, texture);
    sensor.position.copy(uni.projectionPoint.value);
    box.add(desk);
    sensor.update(renderer, box);
    uni.toRoom.value.copy(turn);
    uni.liveGleam.value = true;
    uni.gleam.value = texture.texture;
  }
  // The workshop looks north through the real spruce belt behind the building.
  const valleyImage = rect(mobile ? 528 : 936, mobile ? 396 : 702, { type, depthBuffer: true });
  const garden = new T.PerspectiveCamera(104, 4 / 3, 0.071, 265);
  garden.position.set(-3.24, 23.97, 1.923);
  garden.up.set(0, 0, 1);
  garden.lookAt(-2.542, 33.947, 2.117);
  garden.updateMatrixWorld();
  instancesAt(garden.position, null);
  renderer.setRenderTarget(valleyImage);
  renderer.render(scene, garden);
  shaders.outside = U(valleyImage.texture);
  const pageant = nightFlight(scene, names, shaders);
  const weather = weathers(scene, assets.world, shaders, mobile);
  const beds = banks(scene, surface);
  const path = paving(names.Footpaths, scene, assets.world.meta);
  const imageMap = new T.Scene(),
    flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const levels = { image: U(null), size: U(new T.Vector2()), k: U(0) };
  const reduce = new T.ShaderMaterial({
    vertexShader: screenVS,
    fragmentShader: downsamp,
    uniforms: levels,
    depthTest: false,
    depthWrite: false,
  });
  const fog = haze(renderer, assets.world, shaders, field, type);
  const returnLight = rect(1, 1, { type, minFilter: T.NearestFilter, magFilter: T.NearestFilter });
  const last = {
    indirect: U(false),
    horizons: U(returnLight.texture),
    grade: shaders.grade,
    scattering: U(fog.map),
    principal: U(new T.Vector2()),
    shutter: U(0),
    focalPoint: U(new T.Vector2(-1, -1)),
    workshop: U(false),
    focusMix: U(0),
    focusDistance: U(0),
    frame: U(field.texture),
    depths: U(field.depthTexture),
    haloA: U(pyramid[1].texture),
    haloB: U(pyramid[2].texture),
    haloC: U(pyramid[3].texture),
    haloD: U(pyramid[4].texture),
    lens: U(new T.Vector2()),
    nearPlane: U(camera.near),
    farPlane: U(camera.far),
    pixel: U(new T.Vector2()),
    time: shaders.time,
    samples: U(mobile ? 6 : 14),
  };
  const gatherLight = new T.ShaderMaterial({
    vertexShader: screenVS,
    fragmentShader: horizons,
    uniforms: last,
    depthTest: false,
    depthWrite: false,
  });
  const film = new T.ShaderMaterial({
    vertexShader: screenVS,
    fragmentShader: finish,
    uniforms: last,
    depthTest: false,
    depthWrite: false,
  });
  const pass = new T.Mesh(new T.PlaneGeometry(2, 2), film);
  pass.frustumCulled = false;
  imageMap.add(pass);
  const accumulation = shutter(renderer, screenVS, pass, imageMap, flat, field);
  let w = 1,
    h = 1,
    shooting = false;
  function resize(frame) {
    let dx = frame?.still ? frame.width : window.innerWidth,
      dy = frame?.still ? frame.height : window.innerHeight;
    const still = !!frame?.still;
    const level = shaders.grade.value;
    const maxArea = mobile ? [1572864, 2516582, 4150000][level] : [2100000, 4150000, 8420000][level];
    const longest = mobile ? [1600, 2000, 2560][level] : [1920, 2560, 3840][level];
    const cap = mobile ? [865000, 1470000, 2180000][level] : [1230000, 2280000, 3920000][level];
    const factor = frame?.exact
      ? 1
      : still
        ? Math.min(
            longest / Math.max(dx, dy),
            Math.sqrt(maxArea / (dx * dy)),
            renderer.capabilities.maxTextureSize / Math.max(dx, dy),
          )
        : Math.min(
            level === 2 ? 2 : maxD,
            (devicePixelRatio || 1) * Math.min(1, quality),
            Math.sqrt(cap / (dx * dy)),
          );
    accumulation.reset();
    w = Math.max(2, round(dx * factor));
    h = Math.max(2, round(dy * factor));
    camera.aspect = dx / dy;
    camera.fov = dx < dy ? 77 : 61;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    field.setSize(w, h);
    fog.resize(w, h);
    creek.setSize(Math.ceil(w * 0.46), Math.ceil(h * 0.46));
    last.depths.value = field.depthTexture;
    pyramid.forEach((q, i) => q.setSize(max(1, round(w / 2 ** (i + 1))), max(1, round(h / 2 ** (i + 1)))));
    last.pixel.value.set(1 / w, 1 / h);
    last.lens.value.set(1 / camera.projectionMatrix.elements[0], 1 / camera.projectionMatrix.elements[5]);
    weather.resize(h, camera);
  }
  resize();
  addEventListener('resize', () => {
    if (!shooting) resize();
  });
  let ticker = 0;
  const look = new vec();
  const frustum = new T.Frustum(),
    vp = new T.Matrix4();
  const waterLine = new T.Plane(),
    clip = new T.Vector4(),
    qCorner = new T.Vector4();
  function obliqueRiver(camera, level = -0.571) {
    // Move the reflected camera's near plane to the water surface.
    waterLine.setComponents(0, 0, 1, -level).applyMatrix4(camera.matrixWorldInverse);
    clip.set(waterLine.normal.x, waterLine.normal.y, waterLine.normal.z, waterLine.constant);
    const p = camera.projectionMatrix.elements;
    qCorner.set(
      (Math.sign(clip.x) + p[8]) / p[0],
      (Math.sign(clip.y) + p[9]) / p[5],
      -1,
      (1 + p[10]) / p[14],
    );
    const span = clip.dot(qCorner);
    if (span < 0.001) return;
    clip.multiplyScalar(2 / span);
    p[2] = clip.x;
    p[6] = clip.y;
    p[10] = clip.z + 1;
    p[14] = clip.w;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  }
  const waterBounds = new T.Box3(new vec(-58, -14.12, -0.612), new vec(58, -4.413, -0.558));
  function seesRiver() {
    if (!frustum.intersectsBox(waterBounds)) return false;
    // Intersect the actual water rectangle with the six frustum planes.
    let polygon = [
      [-58, -14.12],
      [58, -14.12],
      [58, -4.413],
      [-58, -4.413],
    ];
    for (const { normal: n, constant } of frustum.planes) {
      let out = [];
      const d = constant - 0.588 * n.z;
      let [x, y] = polygon[polygon.length - 1],
        prev = n.x * x + n.y * y + d;
      for (const point of polygon) {
        const u = point[0],
          v = point[1],
          side = u * n.x + v * n.y + d;
        if (side >= 0 !== prev >= 0) {
          const t = prev / (prev - side);
          out.push([x + (u - x) * t, y + (v - y) * t]);
        }
        if (side >= 0) out.push(point);
        x = u;
        y = v;
        prev = side;
      }
      if (!out.length) return false;
      polygon = out;
    }
    return true;
  }
  function render(state, dt) {
    if (state.petting?.track && state.hall === 'Inn') {
      const pose = approach(state, assets.world.rooms.Inn, camera.aspect);
      if (shooting) {
        pose.focalLength = 0;
        pose.focus = state.aimX == null ? 0 : 1;
      }
      state = { ...state, ...pose };
    }
    let { t, x, y, z, yaw, pitch, bell, mail, bake, sniff } = state;
    const dollyAmount = dolly(state);
    if (dollyAmount > 0) {
      const [a, b, c] = state.midnight.home;
      x += (a - x) * dollyAmount;
      y += (b - y) * dollyAmount;
      z += (c - z) * dollyAmount;
    }
    yaw += state.glance || 0;
    pitch += state.tilt || 0;
    panes.before();
    shaders.time.value = t;
    weather.observe(state, quality);
    const settled = traces.advance(dt, weather.now.snow);
    shaders.sleet.value.set(state.powder ?? settled, 0);
    shaders.meltMap.value = null;
    last.workshop.value = !!state.room;
    last.focusMix.value = state.robinFocus ? 1 : (state.focus ?? 1);
    last.focusDistance.value =
      state.focalLength ??
      state.robinFocus ??
      (state.room && state.audition ? Math.hypot(x, 0.233 - y) : 0);
    last.focalPoint.value.set(state.aimX ?? -1, state.aimY ?? -1);
    shaders.celebrating.value = bell;
    shaders.postPulse.value = mail;
    shaders.penAge.value =
      state.wishAt == null || state.hall || state.room || state.forecast?.mode !== 'clear'
        ? -1
        : state.steady
          ? 4.491 + max(0, state.t - state.wishAt - 3)
          : state.t - state.wishAt;
    shaders.bakery.value = bake;
    const fov = state.fov || (camera.aspect < 1 ? 77 : 61);
    if (camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
      last.lens.value.set(1 / camera.projectionMatrix.elements[0], 1 / camera.projectionMatrix.elements[5]);
    }
    weather.resize(h, camera);
    camera.position.set(x, y, z);
    look.set(sin(yaw) * cos(pitch), cos(yaw) * cos(pitch), sin(pitch));
    camera.lookAt(x + look.x, y + look.y, z + look.z);
    camera.updateMatrixWorld();
    carryLight(state, camera, yaw, pitch);
    if (state.room) {
      postCounter.show(state, h);
      inside.draw(state, camera, hearth);
    } else {
      hearth.illuminate(state, camera);
      if (names.Sleigh) {
        const sled = names.Sleigh;
        if (state.ride && !state.ride.line) {
          let { x, y, z, a, bank, pitch } = state.ride;
          sled.position.set(x, y, z);
          sled.rotation.set(bank, -pitch, a, 'ZYX');
        } else {
          const p = sled.userData.rest;
          sled.position.fromArray(p);
          sled.rotation.set(0, 0, p[3], 'ZYX');
        }
      }
      if (names['Calling bell']) names['Calling bell'].rotation.x = state.swing;
      clockwork.step(state);
      if (!shooting) traces.trail(state, dt);
      pageant(state);
      weather.step(state, camera, dt, names);
      postCounter.show(state, h);
      path.step(camera.position, shaders.grade.value);
      shadowFromLamp(camera, shaders.grade.value);
      shadowFromMoon(shaders.grade.value);
      ticker++;
      vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      frustum.setFromProjectionMatrix(vp);
      instancesAt(camera.position, frustum);
      const visible = Math.abs(y + 9.2) < 20 && seesRiver();
      beds.visible = false;
      names.Stream.visible = false;
      if (visible) {
        stream.copy(camera);
        stream.position.set(x, y, -1.176 - z);
        stream.up.set(0, 0, 1);
        stream.lookAt(x + look.x, y + look.y, stream.position.z - look.z);
        stream.updateMatrixWorld();
        if (camera.view?.enabled) stream.projectionMatrix.elements[9] *= -1;
        obliqueRiver(stream);
        const reflectionView = vp.multiplyMatrices(stream.projectionMatrix, stream.matrixWorldInverse);
        frustum.setFromProjectionMatrix(reflectionView);
        instancesAt(stream.position, frustum);
        shaders.flip.value = true;
        shaders.creek.value = null;
        weather.mirror(true);
        renderer.setRenderTarget(creek);
        renderer.render(scene, stream);
        shaders.creekSpace.value.multiplyMatrices(stream.projectionMatrix, stream.matrixWorldInverse);
        shaders.flip.value = false;
        weather.mirror(false);
        frustum.setFromProjectionMatrix(
          vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
        );
        instancesAt(camera.position, frustum);
      }
      // A low-resolution oblique view captures the real lamps, shopfronts and
      // silhouettes above the walking surface. Reproject it until the eye moves.
      const enabled = state.frost !== false;
      const overDeck = (Math.abs(x) < 4.5 || Math.abs(x - 17) < 3.41) && Math.abs(y + 9.2) < 6.31;
      const watch = enabled && quality >= 1 && (!mobile || quality > 1) && z < 5.9 && pitch < 0.57;
      if (watch) {
        const h = overDeck ? 0.224 : 0.061;
        if (
          !memory.valid ||
          Math.abs(memory.z - h) > 0.08 ||
          memory.origin.distanceToSquared(camera.position) > 0.023 ||
          memory.gaze.dot(look) < 0.9977 ||
          t - memory.time > 0.181 ||
          t < memory.time ||
          memory.lens !== fov ||
          memory.ratio !== camera.aspect
        ) {
          memory.origin.copy(camera.position);
          memory.gaze.copy(look);
          Object.assign(memory, { t, time: t, z: h, valid: true, lens: fov, ratio: camera.aspect });
          bounce.copy(camera);
          bounce.position.set(x, y, 2 * h - z);
          bounce.up.set(0, 0, 1);
          bounce.lookAt(x + look.x, y + look.y, bounce.position.z - look.z);
          bounce.clearViewOffset();
          bounce.aspect = camera.aspect;
          bounce.fov = Math.min(fov + 13, 114);
          bounce.updateProjectionMatrix();
          bounce.updateMatrixWorld();
          obliqueRiver(bounce, h + 0.017);
          shaders.meltSpace.value.multiplyMatrices(bounce.projectionMatrix, bounce.matrixWorldInverse);
          frustum.setFromProjectionMatrix(shaders.meltSpace.value);
          instancesAt(bounce.position, frustum);
          path.layout.visible = false;
          shaders.flip.value = true;
          shaders.meltMap.value = null;
          weather.mirror(true);
          renderer.setRenderTarget(wetFilm);
          renderer.render(scene, bounce);
          path.layout.visible = true;
          weather.mirror(false);
          shaders.flip.value = false;
          frustum.setFromProjectionMatrix(
            vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
          );
          instancesAt(camera.position, frustum);
        }
      }
      shaders.meltMap.value = watch ? wetFilm.texture : null;
      shaders.sleet.value.y = enabled ? (watch ? 2 : 1) : 0;
      beds.visible = enabled;
      names.Stream.visible = visible;
      shaders.creek.value = creek.texture;
      panes.update(state, camera, look, frustum);
    }
    const temporal = shaders.grade.value > 0 && hdr && !shooting;
    if (temporal) accumulation.begin(camera, state, last);
    renderer.setRenderTarget(field);
    renderer.render(state.room ? inside.room : scene, camera);
    if (state.breathing) tend(state, camera);
    if (!state.room) fog.render(camera);
    let src = hearth.paint(camera, field);
    last.frame.value = src.texture;
    last.indirect.value = hdr && shaders.grade.value > 0;
    if (last.indirect.value) {
      const size = shaders.grade.value > 1 ? 0.819 : 0.584;
      returnLight.setSize(Math.ceil(w * size), Math.ceil(h * size));
      pass.material = gatherLight;
      renderer.setRenderTarget(returnLight);
      renderer.render(imageMap, flat);
    }
    pass.material = reduce;
    for (let i = 0; i < pyramid.length; i++) {
      levels.image.value = src.texture;
      levels.size.value.set(1 / src.width, 1 / src.height);
      levels.k.value = i === 0 ? 1 : 0;
      renderer.setRenderTarget(pyramid[i]);
      renderer.render(imageMap, flat);
      src = pyramid[i];
    }
    pass.material = film;
    if (temporal) accumulation.finish(camera, last);
    else {
      renderer.setRenderTarget(null);
      renderer.render(imageMap, flat);
    }
    if (error) throw new Error(error);
  }
  function mode(preference) {
    const level = ['mobile', 'high', 'ultra'].indexOf(preference);
    if (level < 0) return;
    shaders.grade.value = level;
    shaders.sourceCount.value = [6, mobile ? 10 : 14, 14][level];
    quality = [0.79, 1, 1.1][level];
    field.dispose();
    field.samples = level > 0 && !hdr && !mobile ? 2 : 0;
    last.samples.value = [6, mobile ? 10 : 13, 22][level];
    memory.valid = false;
    accumulation.reset(true);
    const target = level === 2 ? 1152 : level === 1 ? 768 : 384;
    wetFilm.setSize(target, Math.round(target * 0.5625));
    resize();
  }
  const subpixels = [
    [0.0625, -0.1875],
    [-0.1875, 0.3125],
    [0.3125, 0.1875],
    [-0.4375, -0.0625],
    [0.1875, -0.4375],
    [-0.0625, 0.4375],
    [0.4375, -0.3125],
    [-0.3125, -0.0625],
  ];
  async function exposeMovie({ width, height, count }, draw) {
    const samples = last.samples.value;
    const gl = renderer.getContext();
    const checkpoint = new Uint8Array(4);
    if (shooting || gl.isContextLost()) throw Error('Camera unavailable');
    try {
      shooting = true;
      resize({ width, height, still: true, exact: true });
      if (gl.drawingBufferWidth !== width || gl.drawingBufferHeight !== height)
        throw Error('Camera size unavailable');
      last.samples.value = count > 1 ? max(samples, 14) : samples;
      const pair = [
        [-0.225, 0.25],
        [0.225, -0.25],
      ];
      const quad = [
        [-0.125, -0.375],
        [0.375, -0.125],
        [-0.375, 0.125],
        [0.125, 0.375],
      ];
      const jitter = count === 4 ? quad : count === 2 ? pair : [[0, 0]];
      await draw((scene, part, dt, image) => {
        const [x, y] = jitter[part];
        camera.setViewOffset(w, h, x, y, w, h);
        const p = camera.projectionMatrix.elements;
        last.lens.value.set(1 / p[0], 1 / p[5]);
        last.principal.value.set(p[8], p[9]);
        last.shutter.value = part;
        render(scene, dt);
        image.globalAlpha = 1 / (part + 1);
        image.drawImage(canvas, 0, 0, width, height);
        // Release the previous exposure before sending another one to the GPU.
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, checkpoint);
        if (gl.isContextLost() || gl.getError() !== gl.NO_ERROR) throw Error('Camera lost');
      });
    } finally {
      camera.clearViewOffset();
      last.samples.value = samples;
      last.principal.value.set(0, 0);
      last.shutter.value = 0;
      shooting = false;
      resize();
    }
  }
  function picture(state, frame, at) {
    const snapshot = { ...state };
    const maxSamples = last.samples.value;
    if (at) {
      snapshot.aimX = at.x;
      snapshot.aimY = 1 - at.y;
      snapshot.focus = 1;
    } else snapshot.focalLength = 0;
    let sheet;
    try {
      shooting = true;
      resize(frame);
      const zoom = frame.zoom || 1;
      const dx = (frame.left || 0) * zoom * w,
        dy = (frame.top || 0) * zoom * h;
      last.samples.value = mobile ? 10 : quality < 1 ? 9 : 22;
      const count = mobile || quality < 1 ? 1 : subpixels.length;
      if (count > 1) {
        sheet = document.createElement('canvas');
        sheet.width = w;
        sheet.height = h;
      }
      const ink = sheet?.getContext('2d', { alpha: false });
      // Shift the lens in the full camera gate, preserving the selected point
      // and rasterising fresh geometry even for a close crop.
      const gl = renderer.getContext();
      const checkpoint = new Uint8Array(4);
      for (let i = 0; i < count; i++) {
        const [x, y] = count > 1 ? subpixels[i] : [0, 0];
        camera.setViewOffset(zoom * w, zoom * h, dx + x, dy + y, w, h);
        const p = camera.projectionMatrix.elements;
        last.lens.value.set(1 / p[0], 1 / p[5]);
        last.principal.value.set(p[8], p[9]);
        last.shutter.value = i;
        render(snapshot, 0);
        if (ink) {
          ink.globalAlpha = 1 / (i + 1);
          ink.drawImage(canvas, 0, 0);
          // Drain the GPU queue before allocating another full set of reflection
          // and film buffers during a high resolution still exposure.
          gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, checkpoint);
        }
      }
      return (ink ? sheet : canvas).toDataURL('image/png');
    } finally {
      if (sheet) sheet.width = sheet.height = 1;
      last.samples.value = maxSamples;
      last.principal.value.set(0, 0);
      last.shutter.value = 0;
      camera.clearViewOffset();
      shooting = false;
      resize();
      render(state, 0);
    }
  }
  return {
    camera,
    renderer,
    render,
    clockwork,
    panes,
    get profile() {
      return ['mobile', 'high', 'ultra'][shaders.grade.value];
    },
    lettering,
    picture,
    exposeMovie,
    get small() {
      return mobile;
    },
    inside,
    heights,
    names,
    halls,
    total,
    mode,
    weather,
    sky,
    scene,
    neighbors,
    traces,
  };
}
