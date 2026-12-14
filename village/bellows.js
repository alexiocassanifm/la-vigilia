import * as T from './vendor/three/three.module.js';

// A matched pair of walnut cheeks, a pleated bag and a turned brass nozzle.
// The joint at the nozzle is the origin. Local +Y points into the hearth.
const { sin, cos, min, max, exp, PI, tan } = Math;
const tau = 2 * PI;
const unit = (v) => max(0, min(1, v));
const ease = (t) => unit(t) ** 2 * (3 - 2 * unit(t));
const walnut = 1,
  leather = 2,
  brass = 3,
  vent = 4,
  folds = 5,
  handle = 6,
  iron = 7;
const glow = [0.936, 0.712, 0.321],
  stain = [0.451, 0.234, 0.106],
  edge = [0.412, 0.097, 0.06],
  steel = [0.191, 0.125, 0.088];
export const downbeats = [0.631, 1.638, 2.677];
export function breathe(at) {
  let squeeze = 0,
    heat = 0;
  for (const [j, mark] of downbeats.entries()) {
    const t = at - mark;
    squeeze += ease((t + 0.132) / 0.289) * ease((0.751 - t) / 0.442);
    const blast = max(0, t + 0.061);
    heat += ease(blast / 0.233) * exp(-1.841 * blast) * (j === 2 ? 1.13 : 1);
  }
  const raise = ease(at / 0.662) * ease((4.196 - at) / 0.939);
  const angle = 0.057 + 0.177 * (1 - squeeze);
  const power = (ease(at / 0.252) * exp(-2.187 * max(0, at)) + 0.962 * heat) * ease((4.7 - at) / 0.593);
  return { raise, angle, squeeze, power };
}
function outline(a, r = 1) {
  const c = cos(a);
  return [0.0918 * r * sin(a) * (1 - 0.454 * c), -0.1445 + 0.144 * r * c];
}
function tooling() {
  const xyz = [],
    uv = [],
    rgba = [],
    index = [];
  function strip(rings, n, kind, paint) {
    const offset = xyz.length / 3;
    for (let j = 0; j < rings.length; j++) {
      const row = rings[j];
      for (let i = 0; i < n; i++) {
        const a = (tau * i) / n;
        const p = row(a, i);
        xyz.push(p[0], p[1], p[2]);
        uv.push(p[3] ?? i / n, p[4] ?? j);
        rgba.push(...paint, kind);
        if (j === 0) continue;
        const h = offset + (j - 1) * n + i,
          k = offset + (j - 1) * n + ((i + 1) % n);
        index.push(h, k, k + n, h, k + n, h + n);
      }
    }
  }
  function turned(profile, n, kind, tint, x = 0, y = 0, z = 0, axis = 2) {
    strip(
      profile.map(
        ([d, r, rz = r]) =>
          (a) =>
            axis === 2
              ? [x + r * cos(a), y + rz * sin(a), d + z]
              : [x + r * cos(a), y + d, z + rz * sin(a)],
      ),
      n,
      kind,
      tint,
    );
  }
  function region(profile, kind, paint) {
    strip(
      profile.map(([r, z]) => (a) => [...outline(a, r), z]),
      112,
      kind,
      paint,
    );
  }
  function cap(x, y, z, r) {
    turned(
      [
        [-r * 0.081, 0.87 * r],
        [r * 0.1, r],
        [r * 0.36, 0.84 * r],
        [r * 0.562, 0.49 * r],
        [r * 0.607, 0.001 * r],
      ],
      12,
      brass,
      glow,
      x,
      y,
      z,
    );
  }
  function finish() {
    const model = new T.BufferGeometry();
    model.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
    model.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    model.setAttribute('paint', new T.Float32BufferAttribute(rgba, 4));
    model.setIndex(index);
    model.computeVertexNormals();
    return model;
  }
  return { strip, turned, region, cap, finish };
}
function cheeks() {
  const b = tooling();
  b.region(
    [
      [0.001, 0.008],
      [0.941, 0.008],
      [0.983, 0.009],
      [0.998, 0.011],
      [1, 0.013],
      [1, 0.022],
      [0.986, 0.024],
      [0.963, 0.0256],
      [0.877, 0.026],
      [0.871, 0.0251],
      [0.867, 0.026],
      [0.372, 0.026],
      [0.33, 0.0251],
      [0.001, 0.0251],
    ],
    walnut,
    stain,
  );
  b.region(
    [
      [0.848, 0.02597],
      [0.845, 0.0263],
      [0.837, 0.02632],
      [0.834, 0.02599],
    ],
    brass,
    glow,
  );
  b.region(
    [
      [0.953, 0.0257],
      [0.949, 0.0269],
      [0.922, 0.0274],
      [0.887, 0.0272],
      [0.876, 0.0266],
      [0.872, 0.0256],
    ],
    leather,
    edge,
  );
  for (let j = 1; j < 39; j++) {
    const a = (j * tau) / 40;
    if (j > 17 && j < 23) continue;
    const [x, y] = outline(a, 0.916);
    b.cap(x, y, 0.02738, j % 5 ? 0.00283 : 0.00412);
  }
  b.region(
    [
      [1.003, 0.009],
      [1.012, 0.011],
      [1.012, 0.016],
      [1.004, 0.0173],
      [0.997, 0.0173],
    ],
    leather,
    edge,
  );
  b.turned(
    [
      [0.024, 0.029],
      [0.0268, 0.031],
      [0.0281, 0.029],
      [0.0281, 0.024],
      [0.0275, 0.022],
      [0.0312, 0.0202],
      [0.032, 0.0187],
      [0.032, 0.0168],
      [0.026, 0.0157],
    ],
    56,
    brass,
    glow,
    0,
    -0.153,
  );
  b.turned(
    [
      [0.025, 0.0164],
      [0.029, 0.0156],
      [0.029, 0.0001],
    ],
    40,
    vent,
    steel,
    0,
    -0.153,
  );
  for (let j = 0; j < 8; j++) {
    const a = (j * tau) / 8;
    b.cap(0.0258 * cos(a), -0.153 + 0.0258 * sin(a), 0.0282, 0.00188);
  }
  // The handle continues under a reinforcing strap and a mushroom end stop.
  b.turned(
    [
      [-0.423, 0.0001],
      [-0.422, 0.018, 0.009],
      [-0.417, 0.025, 0.012],
      [-0.402, 0.026, 0.008],
      [-0.388, 0.023, 0.008],
      [-0.371, 0.022, 0.008],
      [-0.339, 0.023, 0.009],
      [-0.301, 0.031, 0.009],
      [-0.281, 0.036, 0.01],
      [-0.273, 0.041, 0.013],
      [-0.244, 0.039, 0.013],
      [-0.231, 0.028, 0.011],
      [-0.227, 0.001],
    ],
    32,
    handle,
    stain,
    0,
    0,
    0.022,
    1,
  );
  b.turned(
    [
      [-0.289, 0.035, 0.01],
      [-0.286, 0.04, 0.013],
      [-0.282, 0.041, 0.014],
      [-0.273, 0.043, 0.014],
      [-0.269, 0.043, 0.013],
      [-0.267, 0.039, 0.011],
    ],
    36,
    brass,
    glow,
    0,
    0,
    0.022,
    1,
  );
  b.turned(
    [
      [-0.419, 0.023, 0.011],
      [-0.416, 0.027, 0.014],
      [-0.409, 0.027, 0.013],
      [-0.406, 0.026, 0.009],
    ],
    32,
    brass,
    glow,
    0,
    0,
    0.022,
    1,
  );
  for (const s of [-1, 1]) b.cap(s * 0.018, -0.248, 0.033, 0.00428);
  return b.finish();
}
function accordion() {
  const b = tooling();
  const section = [];
  for (let j = 0; j <= 4; j++) {
    const t = -1 + j * 0.5;
    section.push([t, 0.973], [t + 0.026, 0.978], [t + 0.065, 0.963]);
    if (j !== 4) section.push([t + 0.218, 0.846], [t + 0.267, 0.841], [t + 0.449, 0.964]);
  }
  b.strip(
    section.filter(([z]) => z <= 1).map(([z, r]) => (a) => [...outline(a, r), z]),
    96,
    folds,
    [0.398, 0.125, 0.079],
  );
  return b.finish();
}
function nozzle() {
  const b = tooling();
  b.turned(
    [
      [-0.081, 0.018, 0.024],
      [-0.064, 0.04, 0.041],
      [-0.054, 0.041, 0.043],
      [-0.023, 0.033, 0.037],
      [0.012, 0.029],
      [0.022, 0.028],
      [0.038, 0.023],
      [0.119, 0.0123],
      [0.138, 0.011],
      [0.143, 0.0117],
      [0.144, 0.008],
      [0.137, 0.0079],
      [0.137, 0.0001],
    ],
    56,
    brass,
    glow,
    0,
    0,
    0,
    1,
  );
  for (const [h, r] of [
    [-0.047, 0.044],
    [-0.027, 0.041],
    [0.007, 0.032],
    [0.02, 0.03],
    [0.059, 0.0245],
    [0.118, 0.0148],
    [0.132, 0.0131],
  ]) {
    b.turned(
      [
        [h - 0.0036, r * 0.813],
        [h - 0.002, r * 0.967],
        [h, r],
        [h + 0.002, r * 0.972],
        [h + 0.004, r * 0.819],
      ],
      48,
      brass,
      glow,
      0,
      0,
      0,
      1,
    );
  }
  b.turned(
    [
      [0.138, 0.0087],
      [0.14, 0.0001],
    ],
    32,
    iron,
    steel,
    0,
    0,
    0,
    1,
  );
  return b.finish();
}
const garnet = [0.613, 0.096, 0.112],
  cream = [0.955, 0.86, 0.687],
  sleeve = [0.079, 0.242, 0.224];
const knit = 8;
const wrist = [0.094, -0.387, 0.052];
function rollWool(b, shape, col, axis = [0, 1, 0], n = 36) {
  const path = shape.map((p) => new T.Vector3(...p.slice(0, 3)));
  let d = 0;
  const circles = shape.map((p, j) => {
    const center = path[j];
    if (j) d += center.distanceTo(path[j - 1]);
    const along = path[min(path.length - 1, j + 1)]
      .clone()
      .sub(path[max(j - 1, 0)])
      .normalize();
    const depth = new T.Vector3(...axis);
    depth.addScaledVector(along, -along.dot(depth)).normalize();
    const height = new T.Vector3().crossVectors(along, depth);
    const y = d * 3.2;
    return (a) => {
      const v = center
        .clone()
        .addScaledVector(depth, cos(a) * p[3])
        .addScaledVector(height, sin(a) * p[4]);
      return [v.x, v.y, v.z, a / tau, y];
    };
  });
  b.strip(circles, n, knit, col);
}
function mitt(side) {
  const b = tooling();
  // Curl the fingertips around the wooden handle. A left palm faces
  // upward and a right palm faces downward, with thumbs on opposite ends.
  const palm = [
    [-0.011, -0.35, 0.006, 0.003, 0.0002],
    [-0.016, -0.35, 0.004, 0.024, 0.004],
    [-0.024, -0.35, 0.005, 0.033, 0.009],
    [-0.032, -0.35, 0.013, 0.039, 0.012],
    [-0.034, -0.35, 0.022, 0.044, 0.014],
    [-0.031, -0.35, 0.034, 0.046, 0.017],
    [-0.022, -0.351, 0.044, 0.048, 0.019],
    [-0.006, -0.351, 0.052, 0.049, 0.022],
    [0.012, -0.352, 0.058, 0.051, 0.026],
    [0.033, -0.354, 0.059, 0.052, 0.033],
    [0.049, -0.358, 0.057, 0.051, 0.035],
    [0.063, -0.365, 0.053, 0.05, 0.034],
    [0.075, -0.374, 0.051, 0.049, 0.034],
    [0.093, -0.388, 0.052, 0.046, 0.033],
    [0.104, -0.397, 0.052, 0.041, 0.031],
    [0.114, -0.404, 0.05, 0.029, 0.022],
    [0.118, -0.406, 0.05, 0.013, 0.011],
    [0.119, -0.406, 0.05, 0.0003, 0.0002],
  ];
  rollWool(b, palm, garnet);
  const thumb = [
    [0.077, -0.364, 0.051, 0.01, 0.009],
    [0.065, -0.359, 0.047, 0.019, 0.016],
    [0.047, -0.339, 0.042, 0.024, 0.02],
    [0.038, -0.32, 0.035, 0.024, 0.022],
    [0.027, -0.305, 0.026, 0.021, 0.021],
    [0.013, -0.302, 0.023, 0.02, 0.018],
    [-0.001, -0.304, 0.019, 0.015, 0.015],
    [-0.009, -0.305, 0.018, 0.009, 0.009],
    [-0.011, -0.305, 0.019, 0.0001, 0.0001],
  ];
  if (side > 0) {
    for (const row of thumb) row[1] = -0.705 - row[1];
  } else {
    for (const row of thumb) row[0] += 0.009;
  }
  rollWool(b, thumb, [0.584, 0.087, 0.11], [0, 0, 1], 36);
  for (const sign of [-1, 1]) {
    const hem = palm
      .slice(2, 12)
      .map(([x, y, z, depth]) => [x, y + sign * depth * 0.98, z + 0.003, 0.00162, 0.00157]);
    rollWool(b, hem, [0.731, 0.193, 0.196], [0, 1, 0], 9);
  }
  return b.finish();
}
function coat() {
  // Local +Z runs from the mitt toward the elbow.
  const b = tooling();
  function band(section, col, count = 54, ribs = 0) {
    b.strip(
      section.map(([d, r, h = 0.866]) => (a) => {
        const k = r + ribs * cos(39 * a);
        return [k * cos(a), h * k * sin(a), d, a / tau, d * 2.99];
      }),
      count,
      knit,
      col,
    );
  }
  band(
    [
      [-0.037, 0.001],
      [-0.028, 0.036],
      [-0.012, 0.045],
      [0.011, 0.05],
      [0.031, 0.057],
      [0.084, 0.062],
    ],
    garnet,
  );
  band(
    [
      [0.018, 0.046],
      [0.02, 0.054],
      [0.023, 0.058],
      [0.03, 0.06],
      [0.058, 0.0617],
      [0.063, 0.06],
      [0.066, 0.054],
    ],
    cream,
    234,
    0.00128,
  );
  band(
    [
      [0.038, 0.0594],
      [0.039, 0.0618],
      [0.043, 0.062],
      [0.044, 0.0594],
    ],
    garnet,
    234,
    0.00128,
  );
  band(
    [
      [0.065, 0.044],
      [0.0655, 0.062],
      [0.0675, 0.066],
      [0.075, 0.068],
      [0.083, 0.068],
      [0.087, 0.0675],
      [0.09, 0.065],
      [0.11, 0.066],
      [0.126, 0.064],
      [0.149, 0.068],
      [0.187, 0.07],
      [0.212, 0.068],
      [0.244, 0.075],
      [0.301, 0.079],
      [0.49, 0.082],
      [0.72, 0.086],
    ],
    sleeve,
  );
  band(
    [
      [0.065, 0.059],
      [0.066, 0.064],
      [0.07, 0.0685],
      [0.081, 0.0688],
      [0.087, 0.067],
      [0.089, 0.065],
    ],
    garnet,
  );
  for (const k of [0.069, 0.084])
    band(
      [
        [k - 0.003, 0.066],
        [k, 0.0698],
        [k + 0.003, 0.068],
      ],
      glow,
    );
  return b.finish();
}
export function woolSet() {
  return { right: mitt(1), left: mitt(-1), coat: coat() };
}
const trunk = new T.Vector3(0, 0, 1);
export function fitSleeve(arm, tool, joint, side) {
  const anchor = new T.Vector3(side * wrist[0], wrist[1], side * wrist[2]);
  anchor.applyQuaternion(joint.quaternion);
  arm.position.copy(anchor);
  const goal = new T.Vector3(side * 0.312, 0.187, -0.464);
  const inverse = tool.quaternion.clone().invert();
  const target = goal.sub(tool.position).applyQuaternion(inverse).divideScalar(tool.scale.x);
  const aim = target.sub(anchor).normalize();
  arm.quaternion.setFromUnitVectors(trunk, aim);
}
export function geometrySet() {
  return { cheeks: cheeks(), folds: accordion(), brass: nozzle() };
}

// Coordinates are expressed in the camera's right, forward and up axes.
// The tip stays aimed at the wood while the hands work the handles.
export function placing(age, aspect, fov, horizontal, vertical, steady) {
  const { raise, angle, squeeze } = breathe(age);
  const retreat = 1 - raise;
  const drape = steady ? 0 : 1;
  const narrow = ease((1.28 - aspect) / 0.84);
  const range = 0.939 - 0.078 * narrow + 0.012 * squeeze - 0.127 * retreat;
  const reach = range * tan((fov * PI) / 360);
  const frame = reach * aspect;
  const scale = min(0.983, frame / 0.582, reach / 0.421);
  const x = (0.166 - 0.072 * narrow) * frame + 0.155 * scale * horizontal + 0.098 * retreat;
  const z = reach * (-0.216 - 0.022 * narrow + 0.216 * vertical) - 0.611 * retreat - 0.013 * squeeze;
  const pitch = 0.286 + 0.086 * narrow + 0.041 * squeeze + 0.037 * retreat;
  const turn = 0.568 - 0.241 * narrow + 0.016 * drape * sin(3.41 * age) - 0.197 * horizontal;
  const roll = -0.216 + 0.284 * narrow + 0.061 * drape * cos(4.317 * age);
  return { range, x, z, scale, pitch, turn, roll, angle, raise };
}
export function bellows(renderer, shaders, vertexShader, fragmentShader) {
  const scene = new T.Scene();
  const tool = new T.Group();
  scene.add(tool);
  const { cheeks, folds, brass } = geometrySet();
  const uniform = {
    angle: { value: 0 },
    power: { value: 0 },
    clock: { value: 0 },
    alloy: shaders.alloy,
    heartwood: shaders.heartwood,
    twill: shaders.twill,
    aging: shaders.aging,
    frost: shaders.frost,
  };
  const material = new T.ShaderMaterial({
    name: 'Walnut and brass',
    vertexShader,
    fragmentShader,
    uniforms: uniform,
    side: T.DoubleSide,
  });
  const fabric = new T.ShaderMaterial({
    name: 'Mittens',
    vertexShader,
    fragmentShader,
    uniforms: uniform,
    side: T.DoubleSide,
    defines: { GLOVE: 1 },
  });
  const fit = (parent, geometry, shader, name) => {
    const object = new T.Mesh(geometry, shader);
    object.frustumCulled = false;
    object.name = name;
    parent.add(object);
    return object;
  };
  const jaws = [],
    arms = [],
    garment = woolSet();
  for (const side of [1, -1]) {
    const hinge = new T.Group();
    tool.add(hinge);
    jaws.push(hinge);
    const board = fit(hinge, cheeks, material, 'Walnut cheek');
    board.scale.z = side;
    const hand = fit(hinge, side > 0 ? garment.right : garment.left, fabric, 'Knitted mitt');
    hand.rotation.y = side > 0 ? 0 : PI;
    arms.push(fit(tool, garment.coat, fabric, 'Cuff'));
  }
  fit(tool, folds, material, 'Pleated leather');
  fit(tool, brass, material, 'Nozzle');
  const basis = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), -PI / 2);
  const delta = new T.Vector3();
  return function draw(state, camera) {
    if (!state.breathing || state.welcome || state.ride || state.petting) return;
    const { at, x, y, z, place } = state.breathing,
      age = state.t - at;
    if (age < 0 || age >= 4.196 || place !== (state.room ? 'Atelier' : state.hall)) return;
    delta.set(x, y, z).sub(camera.position).applyQuaternion(camera.quaternion.clone().invert());
    if (delta.z >= -0.12 || delta.length() > 3.62) return;
    const slope = tan((camera.fov * PI) / 360);
    const dx = delta.x / (-delta.z * slope * camera.aspect),
      dy = delta.y / (-delta.z * slope);
    const extent = max(Math.abs(dx), Math.abs(dy));
    const pose = placing(age, camera.aspect, camera.fov, dx, dy, state.steady);
    if (extent > 1.41 || pose.raise < 0.001) return;
    const { turn, pitch, roll, angle, scale } = pose;
    uniform.angle.value = angle;
    uniform.power.value = state.stoke || 0;
    uniform.clock.value = state.t;
    tool.rotation.set(pitch, roll, turn, 'ZXY');
    tool.position.set(pose.x, pose.range, pose.z - 0.576 * ease((extent - 0.691) / 0.719));
    tool.scale.setScalar(scale);
    jaws[0].rotation.x = -angle;
    jaws[1].rotation.x = angle;
    fitSleeve(arms[0], tool, jaws[0], 1);
    fitSleeve(arms[1], tool, jaws[1], -1);
    scene.position.copy(camera.position);
    scene.quaternion.copy(camera.quaternion).multiply(basis);
    const former = renderer.autoClear;
    try {
      renderer.autoClear = false;
      renderer.render(scene, camera);
    } finally {
      renderer.autoClear = former;
    }
  };
}
