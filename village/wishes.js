import { wake } from './midnight.js';
import * as T from './vendor/three/three.module.js';
import { clamp } from './trails.js';
const { sin, cos, min, max, PI, hypot } = Math;
const sat = (x) => clamp(x, 0, 1);
const S = (t) => sat(t) * sat(t) * (3 - 2 * sat(t));
const pos = (p) => new T.Vector3(...p);
export function wishes(scene, world, shaders, billboards) {
  const mail = world.areas.find((a) => a.id === 'mail');
  const kiosk = pos(mail.p),
    dir = new T.Vector3(sin(mail.angle), -cos(mail.angle), 0);
  const box = pos(world.areas.find((a) => a.id === 'bakery').p);
  const bell = pos(world.areas.find((a) => a.id === 'bell').p);
  const ride = new T.Vector3();
  const breath = Array.from({ length: 28 }, (_, i) => [
    0,
    0,
    0,
    1,
    sin(i * 2.35),
    cos(i * 3.1),
    i % 2,
    i / 28,
  ]);
  shaders.nostrils = { value: new T.Vector3() };
  shaders.airway = { value: new T.Vector3() };
  shaders.puff = { value: 0 };
  let mist = billboards(
    breath,
    `attribute vec4 sizePos;attribute vec4 tintSeed;varying vec2 q;varying float alpha;
 uniform float time,puff;uniform vec3 nostrils,airway;
 void main(){
  float i=tintSeed.w;
  float t=fract(i+time*.905);
  vec3 pt=nostrils+airway*t*(.46+.162*puff);
  pt+=vec3(.11*tintSeed.x*t,.103*t*tintSeed.y,t*t*.231-.07*t);
  pt+=vec3(-airway.y,airway.x,0.)*(tintSeed.z-.5)*.069;
  float k=pow(max(0.,cos((time-t*1.105)*3.11)),2.6);
  vec4 v=viewMatrix*vec4(pt,1.);
  q=position.xy;v.xy+=q*(.031+.171*t*t+.076*t);
  alpha=.061*(1.-t)*smoothstep(.0,.117,t)*(.053+2.*k+2.7*puff);
  gl_Position=projectionMatrix*v;
 }`,
    `varying vec2 q;varying float alpha;uniform sampler2D frost;
 void main(){float f=max(0.,1.-dot(q,q));gl_FragColor=vec4(.773,.78,.85,alpha*f*f*(.526+texture2D(frost,q*.6).r));}`,
    false,
  );
  const list = [],
    count = 831;
  for (let i = 0; i < count; i++) list.push([0, 0, 0, 0.08, 1, 0.75, 0.32, 0]);
  const sparks = billboards(
    list,
    `attribute vec4 sizePos;attribute vec4 tintSeed;varying vec2 q;varying vec4 col;
 void main(){
  vec4 v=viewMatrix*vec4(sizePos.xyz,1.);
  v.xy+=position.xy*sizePos.w;gl_Position=projectionMatrix*v;q=position.xy;col=tintSeed;
 }`,
    `varying vec2 q;varying vec4 col;void main(){
  float r=dot(q,q);
  float core=.027/(r+.022)+1.4*exp(-136.*r)+.338*exp(-60.*abs(q.x*q.y));
  gl_FragColor=vec4(col.rgb*core*col.a*max(0.,1.-r),1.);
 }`,
  );
  const coords = sparks.geometry.getAttribute('sizePos'),
    light = sparks.geometry.getAttribute('tintSeed');
  coords.setUsage(T.DynamicDrawUsage);
  light.setUsage(T.DynamicDrawUsage);
  const muzzle = new T.Vector3(),
    seal = new T.Vector3();
  function step(s, cam, dt, names) {
    const nose = names.nose;
    if (nose) {
      nose.updateMatrixWorld(true);
      muzzle.set(-0.005, -0.248, -0.106).applyMatrix4(nose.matrixWorld);
      shaders.nostrils.value.copy(muzzle);
      shaders.airway.value.set(0, -1, -0.114).applyQuaternion(nose.quaternion);
      shaders.puff.value = s.sniff;
    }
    let m = 0;
    function star(x, y, z, sz, lum) {
      if (m >= count) return;
      coords.setXYZW(m, x, y, z, sz);
      light.setW(m, lum);
      m++;
    }
    if (names.Carousel) {
      let u = s.musicBox || 0;
      names.Carousel.rotation.z = names.Carousel.userData.rest[3] + PI * 6 * S(u);
      if (u > 0) {
        for (let i = 0; i < 35; i++) {
          let phi = i * 2.39 + u * 12.566,
            t = (u * 2.51 + i * 0.316) % 1;
          let r = 0.11 + 0.257 * t;
          star(
            box.x + r * cos(phi),
            box.y + r * sin(phi),
            box.z - 0.11 + 0.759 * t,
            0.022 + 0.031 * t,
            1.97 * sin(t * PI) * sin(u * PI),
          );
        }
      }
    }
    let env = names['Wax seal'],
      mailTime = s.mail;
    if (env) {
      env.visible = mailTime > 0 && mailTime < 0.391;
      if (env.visible) {
        let u = sat(mailTime / 0.391),
          fold = S((u - 0.35) / 0.31);
        env.position
          .copy(kiosk)
          .addScaledVector(dir, 0.861 - 0.414 * S(u * 1.88) - 0.622 * S((u - 0.6) / 0.4));
        env.position.z += 0.063 * sin(PI * S(u * 1.52)) - 0.612 * (1 - S(u / 0.256));
        env.rotation.set(
          -1.57 * fold,
          0.138 * sin(u * 5) * (1 - fold),
          mail.angle + 0.317 * (1 - S(u * 2)),
          'ZYX',
        );
        env.scale.setScalar(S(u / 0.113));
        if (s.correspondence) {
          const breath = 1 - S(u / 0.621);
          env.scale.setScalar(1);
          env.position
            .copy(kiosk)
            .addScaledVector(dir, 0.787 - 0.37 * S(u * 1.847) - 0.619 * S((u - 0.59) / 0.41));
          env.position.z += 0.049 * sin(PI * S(u * 1.58)) - 0.063 * breath;
          env.rotation.set(
            -1.571 * fold - 0.267 * breath,
            0.108 * sin(6.7 * u + 0.44) * breath,
            mail.angle - 0.063 + 0.243 * breath + 0.063 * fold,
            'ZYX',
          );
          for (let j = 0; j < 54; j++) {
            const d = (j + 0.37) / 54;
            const a = d * 17 + u * 6.278;
            const r = 0.086 + 0.058 * sin(3.35 * d);
            star(
              env.position.x + cos(a) * r,
              env.position.y - 0.011 - 0.235 * d,
              env.position.z + sin(a) * r * 0.594 - 0.161 * d,
              0.0164 + 0.022 * max(0, sin(j * 2.39 + u * 21)),
              1.6 * breath * sin(PI * d) * (1 - d),
            );
          }
        }
      }
    }
    if (mailTime > 0.329) {
      let u = (mailTime - 0.329) / 0.671;
      for (let i = 0; i < 118; i++) {
        let j = i / 118,
          t = S((u - j * 0.214) * 1.31),
          a = t * PI * 8 + i * 2.4,
          r = j * (0.09 + 0.346 * t);
        let alpha = sin(PI * t) * (1 - j * 0.74);
        if (alpha < 0.001) continue;
        let x = kiosk.x - 10.81 * t + cos(a) * r - 0.624 * sin(t * 5.31);
        let y = kiosk.y + 13.314 * t + sin(a) * r - 0.354 * sin(t * 12);
        let z = kiosk.z + 0.322 + sin(t * PI) * 6.31 + r * sin(a * 2);
        star(x, y, z, (0.087 + r * 0.361) * (i % 11 === 0 ? 2 : 1), alpha * 3);
      }
    }
    if (s.paperFlight > 0.005 && names['Nora Letter']) {
      seal.set(-0.031, 0, 0.046).applyMatrix4(names['Nora Letter'].matrixWorld);
      for (let j = 0; j < 20; j++) {
        const b = j * 2.39996 + s.t * 5.31,
          r = 0.057 + 0.119 * ((j * 1.434) % 1);
        star(
          seal.x + cos(b) * r,
          seal.y + sin(b) * r,
          seal.z + 0.118 * cos(b * 1.76),
          0.023 + 0.058 * (j % 3 === 0 ? 1 : 0.184),
          s.paperFlight * (0.83 + 0.591 * cos(j * 3.1 + s.t * 7.52)),
        );
      }
    }
    if (s.bell > 0.002) {
      for (let i = 0; i < 172; i++) {
        let t = (s.t * 0.248 + i * 0.513) % 1,
          a = i * 2.3999 + t * PI * 3.51;
        let r = (1 - t) * 2.71 + 0.448;
        star(
          bell.x + r * cos(a),
          bell.y + 2.43 + r * sin(a),
          0.89 + 8.236 * t,
          (0.076 + (0.099 * (i % 4)) / 3) * (1 - 0.813 * shaders.pageant.value),
          (0.67 + 0.55 * cos(s.t * 6 + i * 23)) * s.bell * sin(PI * t) * 1.41,
        );
      }
    }
    wake(s, star);
    if (s.ride && !s.ride.line) {
      const f = s.ride;
      for (let j = 0; j < 68; j++) {
        const u = (s.t * 0.918 + j * 0.411) % 1;
        const a = 1 + sin(j * 3.48 + u * 6.28);
        let x = 2.761 - u * 4.4,
          y = (j % 2 ? 1 : -1) * (0.87 + u * a * 0.433);
        let z = 1.09 + 0.68 * sin(j * 4.883);
        star(
          f.x + x * cos(f.a) - y * sin(f.a),
          f.y + x * sin(f.a) + y * cos(f.a),
          f.z + z,
          0.079 + 0.021 * a,
          sin(u * PI) * 0.581,
        );
      }
    }
    coords.needsUpdate = light.needsUpdate = true;
    sparks.geometry.instanceCount = m;
  }
  return { mist, sparks, step };
}
