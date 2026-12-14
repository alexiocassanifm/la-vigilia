import * as T from './vendor/three/three.module.js';
import {
  flaps,
  stationaryWidth,
  unit,
  center,
  angle,
  clip,
  choreography,
  smooth,
  blend,
  pointOfPen,
} from './origami.js';
import varnish from './varnish.frag';

const { cos, sin, PI, pow, exp, hypot, sqrt, max, min } = Math;
const V = T.Vector3;
const copper = 0xd68d39,
  gold = 0xf5bd6d;
function tint(s) {
  return new T.Color(s);
}
function addAttributes(g, kind, paint) {
  const n = g.attributes.position.count;
  const shade = new Float32Array(3 * n),
    types = new Float32Array(n);
  const color = tint(paint);
  for (let i = 0; i < n; i++) color.toArray(shade, i * 3);
  types.fill(kind);
  g.setAttribute('shade', new T.BufferAttribute(shade, 3));
  g.setAttribute('substance', new T.BufferAttribute(types, 1));
  return g;
}
function join() {
  const pos = [],
    norm = [],
    hue = [],
    type = [],
    uv = [];
  function add(mesh, k, c) {
    if (mesh.index) mesh = mesh.toNonIndexed();
    const color = tint(c);
    const a = mesh.attributes;
    for (let i = 0; i < a.position.count; i++) {
      pos.push(a.position.getX(i), a.position.getY(i), a.position.getZ(i));
      norm.push(a.normal.getX(i), a.normal.getY(i), a.normal.getZ(i));
      if (a.shade && a.substance) {
        hue.push(a.shade.getX(i), a.shade.getY(i), a.shade.getZ(i));
        type.push(a.substance.getX(i));
      } else {
        hue.push(color.r, color.g, color.b);
        type.push(k);
      }
      uv.push(a.uv?.getX(i) || 0, a.uv?.getY(i) || 0);
    }
    mesh.dispose();
  }
  function stem(z0, z1, radius, end, c, k = 3, sides = 28, rot = 0) {
    add(
      new T.CylinderGeometry(end, radius, z1 - z0, sides, 1, false, rot)
        .rotateX(PI / 2)
        .translate(0, 0, (z1 + z0) / 2),
      k,
      c,
    );
  }
  function bead(r, wire, z, c, kind = 3) {
    add(new T.TorusGeometry(r, wire, 8, 52).translate(0, 0, z), kind, c);
  }
  function finish() {
    const g = new T.BufferGeometry();
    for (const [key, data, n] of [
      ['position', pos, 3],
      ['normal', norm, 3],
      ['shade', hue, 3],
      ['substance', type, 1],
      ['uv', uv, 2],
    ]) {
      g.setAttribute(key, new T.Float32BufferAttribute(data, n));
    }
    return g;
  }
  return { add, stem, bead, finish };
}
function ribbon(nx, ny, pos) {
  const g = new T.PlaneGeometry(1, 1, nx, ny);
  const a = g.attributes;
  for (let i = 0; i < a.position.count; i++) a.position.setXYZ(i, ...pos(a.uv.getX(i), a.uv.getY(i)));
  g.computeVertexNormals();
  return g;
}
function feather() {
  const pen = join();
  pen.stem(0, 0.0021, 0.00023, 0.00037, 0x68411d, 3);
  for (let s of [-1, 1]) {
    pen.add(
      ribbon(13, 25, (u, v) => {
        const z = 0.00049 + v * 0.01687;
        const w = 0.000259 + 0.003163 * pow(v, 0.832) + 0.000803 * sin(v * PI * 1.713) ** 2;
        const slit = (0.00007 + 0.00053 * exp(-((v - 0.576) ** 2) / 0.00252)) * (1 - smooth(0.6, 0.678, v));
        return [s * (slit + w * sin(1.397 * u)), -w * 0.81 * cos(1.397 * u), z];
      }),
      8,
      gold,
    );
  }
  pen.stem(0.0163, 0.025, 0.00312, 0.00397, copper);
  pen.stem(0.025, 0.047, 0.00396, 0.00318, 0x1f5952, 6);
  pen.stem(0.047, 0.063, 0.0034, 0.00254, copper);
  for (const [z, r] of [
    [0.0167, 0.00356],
    [0.0185, 0.00343],
    [0.0243, 0.00405],
    [0.0263, 0.00404],
    [0.0456, 0.00347],
    [0.0475, 0.00363],
    [0.051, 0.00338],
    [0.062, 0.0026],
  ])
    pen.bead(r, 0.00042, z, gold);
  for (let j = 0; j < 7; j++) {
    const a = (j * PI * 2) / 7;
    const gem = new T.SphereGeometry(0.000969, 8, 5)
      .scale(1, 0.572, 2.52)
      .translate(0, 0.00371, 0.035)
      .rotateZ(a);
    pen.add(gem, 3, gold);
  }
  function spine(t) {
    return [0.032 * t * t, -0.014 * t * t + 0.0043 * sin(t * 4.77), 0.057 + 0.167 * t];
  }
  for (let j = 0; j < 33; j++) {
    const a = new V(...spine(j / 33)),
      b = new V(...spine((j + 1) / 33)),
      axis = b.clone().sub(a);
    const rod = new T.CylinderGeometry(
      0.00238 * (1 - (j + 1) / 33) + 0.00023,
      0.00238 * (1 - j / 33) + 0.00023,
      axis.length() + 0.00031,
      9,
    );
    rod.applyQuaternion(new T.Quaternion().setFromUnitVectors(new V(0, 1, 0), axis.normalize()));
    rod.translate(...a.add(b).multiplyScalar(0.5).toArray());
    pen.add(rod, 4, 0xffd597);
  }
  for (let s of [-1, 1]) {
    const vane = (u, v) => {
      const radius = (s === 1 ? 0.0181 : 0.0241) * pow(max(0, sin(v * PI)), 0.623);
      const tooth = 0.013 * sin(259.61 * v) + 0.019 * sin(371.3 * v) + 0.011 * sin(193.47 * v);
      const cut = (
        s > 0
          ? [
              [0.134, 0.381],
              [0.411, 0.16],
              [0.643, 0.469],
              [0.793, 0.114],
            ]
          : [
              [0.184, 0.27],
              [0.28, 0.281],
              [0.467, 0.218],
              [0.549, 0.061],
              [0.763, 0.267],
            ]
      ).reduce((a, [p, d]) => a + d * exp(-((v - p) ** 2) / 0.000029), 0);
      const w = radius * (1 + tooth - cut);
      const step = u * (1 + 0.013 * sin(79 * v));
      const p = spine(v);
      return [
        p[0] + s * w * step,
        p[1] + 0.31 * w * step * step + 0.00148 * sin(v * 21 + u * 1.777) * u,
        p[2] + w * pow(step, 0.69) * 1.233,
      ];
    };
    pen.add(ribbon(11, 222, vane), 5, s > 0 ? 0xc1dbce : 0xf8e4bf);
    for (let i = 0; i < 36; i++) {
      const v = 0.0265 + i * 0.0261;
      pen.add(
        ribbon(4, 1, (u, b) => {
          const p = vane(0.102 + u * 0.932, v + b * 0.0032);
          p[1] -= 0.000133;
          return p;
        }),
        5,
        i % 6 === 0 ? 0xb48353 : 0xfff0cc,
      );
    }
  }
  return pen.finish();
}
function seal() {
  const wax = join();
  const profile = [
    [0, 0.0001],
    [0.01219, 0.0001],
    [0.01642, 0.0004],
    [0.01723, 0.0012],
    [0.01687, 0.0026],
    [0.0155, 0.00369],
    [0.01374, 0.004],
    [0.0122, 0.0027],
    [0.012, 0.0026],
    [0.01128, 0.00325],
    [0.01024, 0.00281],
    [0.0082, 0.00266],
    [0, 0.00274],
  ];
  for (let j = 0; j < profile.length - 1; j++) {
    wax.add(
      ribbon(98, 1, (u, v) => {
        const [r, h] = profile[j + v],
          a = u * 2 * PI;
        const d = smooth(0.0112, 0.017, r);
        const edge =
          d *
          (0.00091 * cos(7 * a + 0.86) +
            0.00047 * sin(11 * a + 0.323) +
            0.00112 * sin(5 * a) +
            0.000172 * cos(29 * a) +
            0.000431 * sin(3 * a));
        return [(r + edge) * cos(a), (r + edge) * sin(a), h + d * 0.000397 * cos(9 * a + 0.281)];
      }),
      6,
      [
        0x8e1613, 0x951a14, 0xa11b11, 0xc62d13, 0xcd2c16, 0xba2410, 0xa21812, 0x671317, 0xb42a14, 0xd73113,
        0x9e1917, 0xbb2013,
      ][j],
    );
  }
  wax.bead(0.0112, 0.000277, 0.003283, 0xdc471e, 6);
  wax.bead(0.01198, 0.000268, 0.003221, 0xff8942, 6);
  for (let k = 0; k < 8; k++) {
    const a = (k * PI) / 4;
    for (let s of [-1, 1]) {
      wax.add(
        ribbon(3, 3, (u, v) => {
          const x = 0.00168 * s * u * (1 - v),
            y = 0.00869 * v;
          return [x * cos(a) - y * sin(a), x * sin(a) + y * cos(a), 0.00253 + 0.00162 * (1 - v) * (1 - u)];
        }),
        3,
        s > 0 ? gold : 0xffd797,
      );
    }
  }
  wax.stem(0.00355, 0.0044, 0.001137, 0.000886, gold, 3, 14);
  return wax.finish();
}
function pencil(tone) {
  const set = join();
  set.stem(0, 0.004, 0.00042, 0.00121, tone, 4, 12);
  set.stem(0.004, 0.016, 0.00121, 0.00461, 0xf7ca88, 4, 12);
  set.stem(0.016, 0.14, 0.00461, 0.00461, tone, 4, 6);
  set.stem(0.14, 0.143, 0.00461, 0.00417, gold, 3, 6);
  set.stem(0.143, 0.148, 0.00422, 0.00411, tone, 4, 6);
  set.stem(0.148, 0.149, 0.00411, 0.00376, tone, 4, 6);
  for (let i = 0; i < 3; i++)
    set.stem(0.077 + i * 0.0022, 0.0778 + i * 0.0022, 0.004627, 0.004627, gold, 3, 6);
  return set.finish();
}

function flap(spec, j) {
  const [rotation, width, length, outer, start, end, z] = spec;
  const pieces = 27,
    steps = 9;
  const corners = new T.PlaneGeometry(1, 1, steps, pieces);
  const { position, uv } = corners.attributes;
  addAttributes(corners, 1, j === 3 ? 0xffefd1 : j === 2 ? 0xf9dfaf : j === 1 ? 0xf5dcae : 0xf9e4ba);
  let previous = -1;
  function turn(u) {
    if (u === previous) return;
    previous = u;
    for (let i = 0; i <= steps; i++) {
      let y = 0,
        d = 0.000215 + z * u;
      const x = i / steps - 0.5;
      const t = clip(u + 0.047 * sin(u * PI) * x);
      for (let k = 0; k <= pieces; k++) {
        if (k > 0) {
          const v = (k - 0.5) / pieces;
          const a = PI * t - sin(PI * t) * (0.12 + 0.46 * v * v);
          y += (length * cos(a)) / pieces;
          d += (length * sin(a)) / pieces;
        }
        const amount = k / pieces;
        const n = (pieces - k) * (steps + 1) + i;
        const w = blend(width, outer, amount);
        position.setXYZ(n, w * x, y, d);
        uv.setXY(n, x + 0.5, amount);
      }
    }
    position.needsUpdate = true;
    corners.computeVertexNormals();
    corners.boundingSphere = new T.Sphere(new V(0, 0, 0), 0.19);
  }
  turn(0);
  return { g: corners, turn, rotation, hinge: j < 2 ? 0.1115 : 0.0715 };
}

function luminousDust(parent, u) {
  const g = new T.BufferGeometry();
  const count = 232;
  const points = new T.Float32BufferAttribute(new Float32Array(count * 3), 3);
  const sparkle = new T.Float32BufferAttribute(new Float32Array(count * 3), 3);
  g.setAttribute('position', points);
  g.setAttribute('splinter', sparkle);
  const material = new T.ShaderMaterial({
    uniforms: { exposure: u.aperture },
    depthWrite: false,
    transparent: true,
    blending: T.AdditiveBlending,
    vertexShader: `
     attribute vec3 splinter;
     uniform float exposure;
     varying vec3 v;
     void main(){
       v=splinter;
       vec4 eye=modelViewMatrix*vec4(position,1.);
       gl_PointSize=clamp(splinter.y*exposure*projectionMatrix[1][1]/max(.062,-eye.z),1.,104.);
       gl_Position=projectionMatrix*eye;
     }`,
    fragmentShader: `
     varying vec3 v;
     void main(){
       vec2 p=gl_PointCoord*2.-1.;
       float d=dot(p,p);
       float a=exp(-d*43.)+.146*exp(-d*6.);
       float h=length(p);
       float glint=exp(-43.*min(abs(p.x),abs(p.y)))*pow(1.-min(1.,h),2.2);
       gl_FragColor=vec4(mix(vec3(1.,.345,.049),vec3(1.,.943,.614),v.z)*v.x, a+glint);
     }`,
  });
  const stars = new T.Points(g, material);
  parent.add(stars);
  stars.frustumCulled = false;
  stars.renderOrder = 3;
  const rand = (n) => {
    const s = sin(n * 123.641 + 0.534) * 4571.983;
    return s - Math.floor(s);
  };
  const cache = [];
  for (let i = 0; i < count; i++) {
    const isSeal = i >= 189,
      first = i < 150;
    const t = isSeal
      ? 5.093 + 0.101 * rand(i)
      : first
        ? 0.228 + (i * 1.704) / 150
        : 1.923 + rand(i) * 0.143;
    const [x, y] = first ? pointOfPen(choreography(t).trace) : isSeal ? [0, -0.006] : [0.0607, 0.03917];
    const radius = (first ? 0.011 : 0.059) * rand(i + 144);
    const a = rand(i * 59 + 3) * 2 * PI;
    cache.push({
      x,
      y,
      t,
      life: 0.373 + 0.742 * rand(i * 4 + 321),
      distance: 0.174 + 0.761 * rand(i + 2469),
      height: (first ? 0.041 : 0.076) * rand(i * 77 + 473),
      dx: radius * cos(a),
      dy: radius * sin(a),
      bright: rand(i * 811 + 41),
      white: rand(i * 717 + 179),
    });
  }
  return (t, shade) => {
    stars.visible = !shade && t > 0.201 && t < 6;
    if (!stars.visible) return;
    for (let i = 0; i < count; i++) {
      const p = cache[i];
      const v = clip((t - p.t) / p.life);
      const q = 1 - (1 - v) ** 1.39;
      const shine = sin(v * PI) * (0.6 + 0.42 * cos(31 * v + 29 * p.white));
      points.setXYZ(i, p.x + q * p.dx, p.y + q * p.dy, 0.00161 + q * p.height + 0.00215 * p.distance);
      sparkle.setXYZ(
        i,
        (1.347 + 3.46 * p.bright) * shine,
        0.00075 + 0.00191 * p.distance + 0.00165 * shine,
        p.white,
      );
    }
    sparkle.needsUpdate = points.needsUpdate = true;
  };
}
const surface = `
  uniform mat4 plateBasis;
  attribute vec3 shade;
  attribute float substance;
  varying vec2 mark;
  varying vec3 dye,table,normalW,eyeDir;
  varying float tag;
  void main(){
    vec4 p=modelMatrix*vec4(position,1.);
    table=(plateBasis*p).xyz;
    eyeDir=cameraPosition-p.xyz;
    normalW=normalize(mat3(modelMatrix)*normal);
    dye=shade;
    tag=substance;
    mark=uv;
    gl_Position=projectionMatrix*viewMatrix*p;
  }
`;
function construct(scene, room, names) {
  const base = new T.Group();
  base.name = 'North Pole post';
  base.position.set(...center(room));
  base.rotation.z = room.theta + angle;
  const folio = new T.Group();
  base.add(folio);
  const u = {
    dial: { value: 0 },
    ink: { value: null },
    plateBasis: { value: new T.Matrix4() },
    plume: { value: new V() },
    axis: { value: new V() },
    outside: { value: 0 },
    deskLamp: { value: new V(...center(room)) },
    aperture: { value: 430 },
    creases: { value: new T.Vector4() },
    glint: { value: 0 },
    inkLine: { value: 0 },
    postage: { value: 0 },
    swell: { value: 0 },
  };
  const a = room.theta,
    dx = 0.673 + 0.034,
    dy = 3.994 - 0.349 - 4.163;
  u.deskLamp.value.add(new V(dx * cos(a) - dy * sin(a), dx * sin(a) + dy * cos(a), 2.053 - 1.13569));
  const paper = new T.ShaderMaterial({
    name: 'Stationery',
    uniforms: u,
    vertexShader: surface,
    fragmentShader: varnish,
    side: T.DoubleSide,
  });
  const imprint = new T.ShaderMaterial({
    name: 'Counter shadows',
    uniforms: u,
    vertexShader: surface,
    fragmentShader: varnish,
    side: T.DoubleSide,
    depthWrite: false,
    transparent: true,
    forceSinglePass: true,
  });
  function part(parent, g, name, m = paper) {
    const object = new T.Mesh(g, m);
    object.name = name;
    parent.add(object);
    return object;
  }
  const quill = part(base, feather(), 'Gilded quill');
  const stamp = part(folio, seal(), 'Seal');
  const slab = addAttributes(new T.BoxGeometry(0.22297, 0.14292, 0.000411), 0, 0xdec597);
  part(folio, slab, 'Wove paper').position.z = 0.000218;
  const image = part(
    folio,
    addAttributes(
      ribbon(54, 24, (x, y) => [
        (x - 0.5) * stationaryWidth,
        (y - 0.5) * 639 * unit,
        0.00077 + 0.000077 * cos(7 * y + 7 * x),
      ]),
      2,
      0xffefd7,
    ),
    'Illustrated greeting',
  );
  const faces = flaps.map((spec, i) => {
    const turn = flap(spec, i);
    const obj = part(folio, turn.g, ['Left fold', 'Right fold', 'Lower fold', 'Top fold'][i]);
    obj.position.set(-sin(turn.rotation) * turn.hinge, cos(turn.rotation) * turn.hinge, 0);
    obj.rotation.z = turn.rotation;
    return turn;
  });
  for (const [i, tone] of [0xa62e1e, 0x175349, 0x194979].entries()) {
    const pen = part(base, pencil(tone), 'Pencil');
    const a = 0.39 - 0.12 * i;
    pen.rotation.set(0, PI / 2, -PI / 2 + a, 'ZYX');
    pen.position.set(-0.271 + 0.014 * i, 0.023 + 0.008 * i, 0.00441);
    const spot = part(
      base,
      addAttributes(new T.PlaneGeometry(0.033, 0.175), 9, 0x26130d),
      'Pencil shadow',
      imprint,
    );
    spot.position.copy(pen.position).add(new V(0.0721 * sin(a), -0.0721 * cos(a), -0.00416));
    spot.rotation.z = a;
  }
  const pad = part(base, addAttributes(new T.PlaneGeometry(0.6, 0.498), 7, 0x462812), 'Contact', imprint);
  pad.position.z = 0.000049;
  const dust = luminousDust(folio, u);
  scene.add(base);
  function update(t, ink, height, idle) {
    const { q, trace, tilt, phase, folds, gleam, seal, drop, turn } = choreography(idle ? 5.18 : t);
    folio.position.set(...turn.slice(0, 3));
    folio.rotation.set(turn[3], turn[4], turn[5], 'ZYX');
    folio.updateWorldMatrix(true, false);
    u.plateBasis.value.copy(folio.matrixWorld).invert();
    u.ink.value = ink;
    u.glint.value = gleam;
    u.inkLine.value = trace;
    u.dial.value = t;
    u.aperture.value = height;
    u.creases.value.fromArray(folds);
    u.postage.value = drop;
    u.swell.value = turn[2];
    quill.visible = !idle && t < 2.604;
    quill.position.set(...q);
    quill.rotation.set(0, tilt, phase, 'ZYX');
    u.plume.value.copy(quill.position);
    u.axis.value.set(0, 0, 1).applyQuaternion(quill.quaternion);
    image.visible = !idle && t < 4.923;
    for (let j = 0; j < 4; j++) faces[j].turn(folds[j]);
    stamp.visible = seal > 0.006;
    const beat = smooth(5.09, 5.134, t) * (1 - smooth(5.134, 5.195, t));
    stamp.position.set(0, -0.0052, 0.00233 + 0.053 * (1 - drop));
    stamp.rotation.z = 0.094 + 0.338 * (1 - seal);
    stamp.scale.set(seal * (1 + 0.068 * beat), seal * (1 + 0.068 * beat), seal * (1 - 0.29 * beat));
    dust(t, idle);
  }
  const active = [];
  function prop(key, x, y, z, offset) {
    const piece = names[key];
    const record = { piece, material: piece.material, geometry: piece.geometry };
    const printed = join();
    const transform = new T.Matrix4().makeRotationX(PI / 2).setPosition(x, y, z);
    for (const obj of folio.children) {
      if (!obj.isMesh || obj === image) continue;
      obj.updateMatrix();
      const geometry = obj.geometry.clone().applyMatrix4(obj.matrix).applyMatrix4(transform);
      printed.add(geometry, 0, 0xfff0ce);
    }
    const surface = printed.finish();
    surface.computeBoundingBox();
    surface.computeBoundingSphere();
    const uniforms = {
      ...u,
      plateBasis: { value: new T.Matrix4() },
      outside: { value: 1 },
      deskLamp: { value: new V() },
      ink: { value: null },
      dial: { value: 5.18 },
      postage: { value: 1 },
      creases: { value: new T.Vector4(1, 1, 1, 1) },
    };
    const material = new T.ShaderMaterial({
      name: 'Sealed letter',
      uniforms,
      vertexShader: paper.vertexShader,
      fragmentShader: varnish,
      side: T.DoubleSide,
    });
    const inverse = transform.clone().invert();
    function select(flag) {
      if (flag) {
        piece.material = material;
        piece.geometry = surface;
        if (!piece.visible) return;
        piece.updateWorldMatrix(true, false);
        uniforms.plateBasis.value.copy(piece.matrixWorld).invert().premultiply(inverse);
        uniforms.deskLamp.value.setFromMatrixPosition(piece.matrixWorld).add(offset);
      } else if (piece.material === material) {
        piece.geometry = record.geometry;
        piece.material = record.material;
      }
    }
    active.push(select);
  }
  let inUse = false;
  function route(on) {
    if (on && !active.length) {
      update(5.18, null, 482, true);
      prop('Wax seal', 0, 0, 0, new V(-0.623, -0.732, 1.119));
      prop('Nora Letter', -0.031, 0, 0.046, new V(-0.417, -0.632, 1.31));
    }
    if (inUse || on) for (const select of active) select(on);
    inUse = on;
  }
  return {
    base,
    update,
    route,
    setSource(texture) {
      u.ink.value = texture;
    },
  };
}
export function stationery(scene, room, names) {
  let kit = null,
    ink = null;
  return {
    register(texture) {
      ink = texture ?? null;
      if (kit) kit.setSource(ink);
    },
    show(state, height) {
      const postal = !!state.correspondence && !state.hall && !state.room;
      if (postal && !kit) kit = construct(scene, room, names);
      if (kit) kit.route(postal);
      const on = state.hall === 'Post' && !state.room;
      if (!on) {
        if (kit) kit.base.visible = false;
        return;
      }
      if (!kit) kit = construct(scene, room, names);
      kit.base.visible = true;
      const idle = state.quillAt == null || !ink;
      kit.update(idle ? 5.18 : state.quillAt, ink, height, idle);
    },
  };
}
