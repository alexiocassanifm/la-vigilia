import * as T from './vendor/three/three.module.js';
import { timetable, carriage } from './line.js';
import { railLine } from './procession.js';
const { sin, cos, min, max, sqrt, floor, PI } = Math;
const fract = (x) => x - floor(x);
const rand = (i) => fract(sin(1467.113 * i + 15.79) * 43141.733);
const tau = 2 * PI;
const vs = `attribute vec4 sizePos;attribute vec4 tintSeed;
 varying vec2 uvCloud;varying vec4 batch;
 void main(){
   vec4 p=viewMatrix*vec4(sizePos.xyz,1.);
   uvCloud=position.xy;
   p.xy+=uvCloud*sizePos.w;
   batch=tintSeed;
   gl_Position=projectionMatrix*p;
 }`;
const fs = `uniform sampler2D frost;
 varying vec2 uvCloud;varying vec4 batch;
 void main(){
   vec3 grains=texture2D(frost,.139*uvCloud+batch.xy).rgb;
   vec2 v=uvCloud+(grains.gb-.5)*.367;
   float radial=max(0.,1.-dot(v,v));
   float n=mix(grains.r,texture2D(frost,.271*v+batch.xy).r,.327);
   vec3 rgb=batch.w<.5?vec3(.633,.689,.743):batch.w<1.5?vec3(1.,.699,.39):vec3(.721,.821,.985);
   float mass=radial*radial*(.167+1.547*smoothstep(.215,.797,n));
   if(batch.w>2.5)mass=smoothstep(.03,.461,radial)*(.724+.313*n);
   if(batch.w>4.5){
     rgb=vec3(3.43,1.127,.178);
     mass=radial*radial;
   }else if(batch.w>3.5){
     rgb=vec3(1.,.823,.692);
     mass=radial*radial*smoothstep(.349,.687,n);
   }
   gl_FragColor=vec4(rgb,batch.z*mass);
 }`;

export function plumes(world, shaders, billboards) {
  const mesh = billboards(
    Array.from({ length: 938 }, () => [0, 0, 0, 0, 0, 0, 0, 0]),
    vs,
    fs,
    false,
  );
  mesh.name = 'Powder and steam';
  mesh.renderOrder = 9;
  const coords = mesh.geometry.getAttribute('sizePos'),
    opacity = mesh.geometry.getAttribute('tintSeed');
  coords.setUsage(T.DynamicDrawUsage);
  opacity.setUsage(T.DynamicDrawUsage);
  const where = railLine(world.rail);
  const shake = world.dust || [];
  let count = 0,
    t = 0;
  function puff(x, y, z, r, alpha, kind, id) {
    if (count >= coords.count || alpha < 0.00023) return;
    coords.setXYZW(count, x, y, z, r);
    opacity.setXYZW(count, sin(id * 2.39) + 0.016 * t, cos(id * 1.973), alpha, kind);
    count++;
  }
  const eye = new T.Vector3(),
    nose = new T.Vector3(),
    axis = new T.Vector3();
  function step(state, names) {
    t = state.t;
    eye.set(state.x, state.y, state.z);
    const wind = shaders.current.value,
      weather = shaders.weatherField.value;
    const light = shaders.grade.value === 0;
    count = 0;
    if (!state.hall && state.frost !== false && state.grazers) {
      for (const [j, g] of state.grazers.entries()) {
        if (g.speed < 0.127 || eye.distanceToSquared(g.body) > 100) continue;
        for (const [foot, h] of g.prints.entries()) {
          if (!h.planted || h.age > 0.343) continue;
          // Each crystal leaves the snow at contact. The finer spray
          // follows the crosswind as the heavier granules fall back.
          const step = floor(h.at * 10) * 137 + foot * 41 + j * 777;
          const fan = light ? 6 : 14;
          const deposit = g.speed * h.size * (0.48 + 0.52 * shaders.sleet.value.x);
          for (let k = 0; k < fan; k++) {
            const id = step + k;
            const age = h.age - 0.042 * rand(id);
            const grain = k % 3 !== 0;
            const ttl = grain ? 0.115 + 0.134 * rand(id + 90) : 0.309 + 0.032 * rand(id + 71);
            if (age < 0 || age >= ttl) continue;
            const u = age / ttl;
            const angle = h.yaw + Math.PI + (rand(id + 17) - 0.5) * 4.67;
            const offset = h.size * (0.043 + age * (0.268 + 0.6 * rand(id + 128)));
            const shift = age * age * (grain ? 0.092 : 0.467);
            const x = h.x + sin(angle) * offset + wind.z * shift;
            const y = h.y - cos(angle) * offset + wind.w * shift;
            const z = h.z + 0.017 + (grain ? 4.906 * age * (ttl - age) : h.size * 0.081 * sqrt(u));
            const radius = h.size * (grain ? 0.003 + 0.008 * rand(id + 93) : 0.031 + 0.072 * u);
            const alpha = (grain ? 0.765 : 0.195) * (1 - u) ** 1.37 * min(1, u * 7) * deposit;
            puff(x, y, z, radius, alpha, grain ? 3 : 2, id);
          }
        }
      }
    }
    for (const shop of ['Inn', 'Bakery']) {
      const { center, theta } = world.rooms[shop];
      const c = cos(theta),
        p = sin(theta);
      if ((state.x - center[0]) ** 2 + (state.y - center[1]) ** 2 > 109) continue;
      const place = (u, v, z, r, alpha, kind, id) =>
        puff(center[0] + c * u - p * v, center[1] + p * u + c * v, z, r, alpha, kind, id);
      const [x, y, z] = shop === 'Inn' ? [-0.1015, 3.051, 1.139] : [1.6345, 4.823, 1.146];
      // Thin, overlapping wisps rise from the liquid and separate as they cool.
      for (let j = 0; j < (light ? 1 : 2); j++) {
        const count = light ? 17 : 24;
        for (let i = 0; i < count; i++) {
          const a = fract(i / count + 0.503 * t + 0.318 * j);
          const phase = t * 1.717 + 7.61 * j - 7 * a;
          const horizontal = 0.014 * cos(phase) + 0.014 * (j - 0.5) + 0.053 * a * sin(5 * a - 1.355 * t);
          const h = a * 0.36 + 0.038 * a * a;
          const w = 0.026 + 0.034 * a + 0.024 * a * a;
          const alpha = 0.092 * sin(PI * Math.sqrt(a)) * (1 - a * 0.57);
          place(x + horizontal, y + 0.019 * sin(phase * 1.451), z + h, w, alpha, 4, i + 31 * j);
        }
      }
    }
    if (state.express && Math.hypot(state.x - state.express.x, state.y - state.express.y) < 42) {
      const road = world.line,
        at = state.express.time;
      // Birth position is fixed to the chimney at the instant of release.
      // Acceleration tightens the pulses without stretching old smoke.
      for (let j = 0; j < (light ? 12 : 21); j++) {
        const key = floor(at * 7) - j;
        const age = at - key / 7;
        if (age > 2.9) continue;
        const { d, speed } = timetable(road, key / 7);
        const { p, q, yaw } = carriage(road, d, 0.855);
        nose.set(0.681, 0, 2.085).applyQuaternion(q).add(p);
        const breath = (0.5 + 0.5 * sin((2 * tau * d * 101) / road.length)) ** 2;
        const force = 0.457 + 0.123 * speed + 0.34 * breath;
        const lilt = 1.33 + 0.231 * sin(key * 1.7);
        for (let i = 0; i < (light ? 4 : 7); i++) {
          const id = key * 7 + i + 1375;
          const a = age - 0.021 * i;
          if (a < 0) continue;
          const size = (0.174 + 0.327 * a + 0.184 * sqrt(a)) * (0.781 + 0.487 * rand(id));
          const spread = 0.128 + 0.211 * a + 0.172 * sqrt(a);
          const drift = a * (0.218 + 0.41 * a);
          const forward = 0.086 * a * speed - 0.107 * a + 0.319 * (rand(id) - 0.41);
          const x = nose.x + forward * cos(yaw) + drift * wind.z + (rand(id + 122) - 0.5) * spread * 2;
          const y = nose.y + forward * sin(yaw) + drift * wind.w + (rand(id + 216) - 0.5) * spread * 2;
          const z = nose.z + force * (0.766 * a + 0.327 * sqrt(a)) * lilt + (rand(id - 12) - 0.5) * spread;
          puff(x, y, z, size, (0.083 + 0.072 * breath) * (1 - a / 2.9) ** 1.61, 0, id);
        }
      }
      if (state.express.speed < 2.1) {
        const body = names['Northbound / No 24'];
        for (const side of [-1, 1]) {
          nose
            .set(0.765, side * 0.611, 0.421)
            .applyQuaternion(body.quaternion)
            .add(body.position);
          for (let i = 0; i < 26; i++) {
            const a = fract(i * 0.618 + t * 0.842);
            axis
              .set(-a * 0.37, side * (0.051 + 0.53 * sqrt(a)), 0.417 * a * a)
              .applyQuaternion(body.quaternion);
            puff(
              nose.x + axis.x,
              nose.y + axis.y,
              nose.z + axis.z,
              0.059 + a * 0.316,
              (1 - state.express.speed / 2.1) * 0.142 * (1 - a),
              0,
              side * i + 123,
            );
          }
        }
      }
    }
    const travel = t + (state.offsets?.train || 0);
    const train = where(travel);
    if ((train.x - state.x) ** 2 + (train.y - state.y) ** 2 < 510) {
      // Track a series of discrete pistons. A puff keeps the stack position at
      // the instant of emission, while the engine continues underneath it.
      for (let j = 0; j < (light ? 6 : 9); j++) {
        const phase = travel * 5.07;
        const packet = floor(phase) - j;
        const u = (phase - packet) / 5.07;
        const origin = where(travel - u, -0.19);
        const z = origin.z + 0.686;
        for (let i = 0; i < 6; i++) {
          let id = packet * 7 + i;
          const age = u - 0.037 * i;
          if (age < 0 || age > 1.393) continue;
          const spread = 0.019 + age * 0.124;
          const drift = age * (0.19 + age * 0.374);
          const x = origin.x + 0.17 * age * cos(origin.angle) + drift * wind.z + spread * (rand(id) - 0.5);
          const y =
            origin.y + 0.17 * age * sin(origin.angle) + drift * wind.w + spread * (rand(id + 58) - 0.5);
          const rise = 0.661 * age + 0.17 * sqrt(age);
          const size = 0.056 + 0.217 * age + 0.042 * rand(id - 12);
          const alpha = 0.21 * (1 - age / 1.393) ** 1.39;
          puff(x, y, z + rise, size, alpha, 0, id);
        }
      }
    }
    for (const [j, door] of world.entries.entries()) {
      const [, x, y, z, theta, w] = door;
      const k = shaders.latches.value[j].x;
      if (k < 0.007 || (x - state.x) ** 2 + (y - state.y) ** 2 > 262) continue;
      for (let i = 0; i < (light ? 19 : 42); i++) {
        const u = fract(t * 0.623 + rand(i + 44 * j));
        const d = 0.086 + 1.26 * u;
        const side = (rand(i + 79) - 0.5) * w * min(1, k) + 0.247 * w * (1 - k);
        const h = 0.193 + rand(i + 87) * 1.46;
        const r = 0.096 + 0.383 * u;
        const a = 0.063 * k * sin(PI * u) ** 1.34;
        puff(
          x + side * cos(theta) + d * sin(theta) + 0.4 * wind.z * u * u,
          y + side * sin(theta) - d * cos(theta) + 0.4 * wind.w * u * u,
          h + u * u * 0.62,
          r,
          a,
          1,
          i,
        );
      }
    }
    // Release from a measured point on the snow load. Pellets accelerate
    // under gravity and fragment into slower suspended crystals.
    for (let i = 0; i < shake.length; i++) {
      const [x, y, z, floorZ] = shake[i];
      if ((x - state.x) ** 2 + (y - state.y) ** 2 > 309) continue;
      const span = 9.85 + rand(i + 43) * 14.93;
      const age = span * fract((t + span * rand(i + 376)) / span);
      if (age > 1.92) continue;
      const num = light ? 17 : 36;
      for (let j = 0; j < num; j++) {
        const id = i * 37 + j,
          particle = j < 12;
        const elapsed = age - rand(id) * 0.237;
        if (elapsed < 0) continue;
        const m = particle ? 1 : 0.376 + 0.294 * rand(id + 64);
        const q = elapsed * elapsed * m;
        const spread = 0.149 + elapsed * 0.794;
        const dx = spread * (rand(id + 21) - 0.5) + q * (0.12 + wind.z * 0.72);
        const dy = spread * (rand(id + 132) - 0.5) + q * wind.w * 0.779;
        const top = z - (0.047 + 4.91 * q + rand(id + 11) * 0.184);
        const fall = top - floorZ;
        if (fall < 0) continue;
        const r = particle ? 0.012 + 0.032 * rand(id + 14) : 0.034 + 0.142 * elapsed;
        const a = particle ? 0.86 : 0.184;
        puff(x + dx, y + dy, top, r, a * min(1, fall * 2.28, elapsed * 11), particle ? 3 : 2, id);
      }
    }
    for (const tag of ['Fallow', 'Rime', 'Cinnamon', 'Frost']) {
      const roaming = tag === 'Cinnamon' || tag === 'Frost';
      const actor = names[tag + (roaming ? ' / Head' : ' nose')];
      if (!actor) continue;
      actor.updateMatrixWorld(true);
      nose.set(0, roaming ? -0.349 : -0.249, -0.103).applyMatrix4(actor.matrixWorld);
      axis.set(0.0, -1, -0.127).applyQuaternion(actor.quaternion);
      for (let i = 0; i < 19; ++i) {
        const age = fract(i / 19 + t * 0.973);
        const pulse =
          max(
            0.0,
            cos(
              (t - age / 0.973) * 2.56 +
                (tag === 'Fallow' ? 0 : tag === 'Cinnamon' ? 0.521 : tag === 'Frost' ? 4.12 : 2.273),
            ),
          ) ** 2;
        puff(
          nose.x + axis.x * age * 0.44 + 0.068 * sin(i * 3.34) * age,
          nose.y + axis.y * age * 0.44 + 0.079 * cos(i * 2.391) * age,
          nose.z + axis.z * age * 0.392 + 0.13 * age * age,
          0.044 + 0.193 * age,
          0.114 * pulse * (1 - age) * min(1, age * 8),
          2,
          i,
        );
      }
    }
    mesh.geometry.instanceCount = count;
    if (count) coords.needsUpdate = opacity.needsUpdate = true;
  }
  return { mesh, step };
}
