import { starlight } from './moonpath.js';
import { conditions, polarSky } from './squalls.js';
import snowVS from './flakes.vert';
import snowFS from './flakes.frag';
import { plumes } from './plumes.js';
import { festoons } from './festoons.js';
import { wishes } from './wishes.js';
import * as T from './vendor/three/three.module.js';
const { sin, cos, min, max, sqrt, random: r } = Math;
const axes = [
  [1, 1],
  [1, -1],
  [-1, -1],
  [-1, 1],
];
export function weathers(scene, world, shaders, mobile) {
  const fixed = [],
    variable = [];
  function billboards(particles, vs, fs, add = true) {
    const g = new T.InstancedBufferGeometry();
    g.setIndex([0, 2, 1, 0, 3, 2]);
    g.setAttribute(
      'position',
      new T.Float32BufferAttribute(
        axes.flatMap(([x, y]) => [x, y, 0]),
        3,
      ),
    );
    g.setAttribute(
      'sizePos',
      new T.InstancedBufferAttribute(new Float32Array(particles.flatMap((p) => p.slice(0, 4))), 4),
    );
    g.setAttribute(
      'tintSeed',
      new T.InstancedBufferAttribute(new Float32Array(particles.flatMap((p) => p.slice(4, 8))), 4),
    );
    g.instanceCount = particles.length;
    const m = new T.ShaderMaterial({
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      blending: add ? T.AdditiveBlending : T.NormalBlending,
      uniforms: shaders,
      vertexShader: vs,
      fragmentShader: fs,
    });
    m.forceSinglePass = true;
    const mesh = new T.Mesh(g, m);
    mesh.frustumCulled = false;
    mesh.renderOrder = 10;
    scene.add(mesh);
    return mesh;
  }
  const vs = `attribute vec4 sizePos;attribute vec4 tintSeed;varying vec2 q;varying vec4 light;uniform float time;
 void main(){vec4 c=viewMatrix*vec4(sizePos.xyz,1.);
 float angular=sizePos.a*.74;
 q=position.xy;light=tintSeed;light.a*=.944+.071*sin(time*2.236+sizePos.x*2.5);
 float bias=min(sizePos.a*.321,.37);
 c.xyz-=normalize(c.xyz)*bias;c.xy+=q*angular;
 gl_Position=projectionMatrix*c;}`;
  const fs = `varying vec2 q;varying vec4 light;
 void main(){float r=dot(q,q);
 if(r>1.) discard;
 float f=(.086/(r+.058)-.081)*.251*exp(-2.87*r);
 gl_FragColor=vec4(pow(light.rgb,vec3(2.4))*light.a*f,1.);
 }`;
  const lamps = billboards(world.halos, vs, fs);
  const lines = festoons(world, lamps);
  fixed.push(lamps);
  const field = [];
  let seed = 0x5ab351;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  // Sample all three volumes at regular intervals in the draw list. A lighter
  // frame budget therefore preserves the full range of sizes and distances.
  const n = mobile ? 17440 : 35712;
  for (let j = 0; j < n; j++) {
    const span = j % 16 < 2 ? 9.47 : j % 16 < 9 ? 20.21 : 43.87;
    field.push([rand(), rand(), rand(), span, rand(), rand(), rand(), rand()]);
  }
  shaders.scalePx = { value: 1 };
  const snow = billboards(field, snowVS, snowFS, false);
  snow.name = 'Snowfall';
  snow.renderOrder = 11;
  variable.push(snow);
  let now = conditions(0);
  function observe(state, quality) {
    now = conditions(state.t, state.forecast);
    const flight =
      state.midnight && !state.hall && !state.room && !state.ride
        ? starlight(state.t - state.midnight.at)
        : 0;
    now.dawn *= 1 - flight;
    shaders.dawn.value = now.dawn;
    now.cloud *= 1 - 0.94 * flight;
    now.snow *= 1 - 0.991 * flight;
    const { snow: rate, cloud, x, y, vx, vy, gust } = now;
    const polar = polarSky(state.t, now, state.forecast, state.bell || 0);
    shaders.polar.value.set(
      max(polar.arc, 0.774 * flight),
      polar.moon,
      polar.offset,
      polar.thin * (1 - 0.98 * flight),
    );
    shaders.weatherField.value.set(rate, cloud, state.steady ? 1 : 0, gust);
    shaders.current.value.set(x, y, vx, vy);
    const limit = quality < 1 ? 0.614 : 1;
    snow.geometry.instanceCount = rate < 0.0001 && now.dawn < 0.001 ? 0 : Math.floor(n * limit);
  }
  // A voiced exhale leaves the face with the current lip position. The
  // parcels then follow the outdoor wind independently of the speaker.
  const bank = Array.from({ length: 26 }, (_, i) => ({
    age: 2,
    start: new T.Vector3(),
    axis: new T.Vector3(),
    id: i,
  }));
  const vapor = billboards(
    bank.map(() => [0, 0, 0, 0, 0, 0, 0, 0]),
    `attribute vec4 sizePos;attribute vec4 tintSeed;
 varying vec2 uvCloud;varying vec3 plume;
 void main(){
   vec4 p=viewMatrix*vec4(sizePos.xyz,1.);
   uvCloud=position.xy;
   p.xy+=uvCloud*sizePos.w*vec2(1.13,.862);
   plume=vec3(tintSeed.xy,tintSeed.z*smoothstep(.33,.9,-p.z)*(1.-smoothstep(4.,8.,-p.z)));
   gl_Position=projectionMatrix*p;
 }`,
    `uniform sampler2D frost;
 varying vec2 uvCloud;varying vec3 plume;
 void main(){
   vec3 eddy=texture2D(frost,.071*uvCloud+plume.xy).rgb;
   vec2 v=uvCloud+(eddy.gb-.5)*.436;
   float edge=max(0.,1.-dot(v,v));
   float n=mix(eddy.r,texture2D(frost,.231*v+plume.xy).r,.327);
   float scatter=smoothstep(.212,.769,n);
   gl_FragColor=vec4(.743,.819,.949,plume.z*edge*edge*(.23+1.529*scatter));
 }`,
    false,
  );
  vapor.name = 'Winter air';
  vapor.geometry.instanceCount = 0;
  variable.push(vapor);
  const billow = vapor.geometry.getAttribute('sizePos'),
    opacity = vapor.geometry.getAttribute('tintSeed');
  billow.setUsage(T.DynamicDrawUsage);
  opacity.setUsage(T.DynamicDrawUsage);
  const cloud = new T.Vector3();
  let timer = 0,
    voiced = 0,
    nextPuff = 0,
    previous = null;
  function exhale(actors, dt) {
    if (!(dt > 0)) return;
    const p = actors.find((a) => a.talking);
    if (previous !== p) {
      voiced = 0;
      timer = 0.027;
      previous = p;
    }
    if (p) {
      voiced += (p.jaw - voiced) * (1 - Math.exp(-dt * 17));
      timer += dt;
      while (timer >= 0.042) {
        timer -= 0.042;
        if (voiced < 0.06) continue;
        const air = bank[nextPuff++ % bank.length],
          head = p.o.Head.matrixWorld;
        air.age = timer - dt;
        air.energy = min(1, voiced * 1.63);
        air.start.set(0, p.elf ? -0.177 : -0.184, p.elf ? 0.059 : 0.031).applyMatrix4(head);
        air.axis
          .set(0.168 * sin(2.19 * air.id), -1, -0.229 + 0.103 * sin(4.17 * air.id))
          .transformDirection(head);
        air.length = 0.79 + 0.14 * sin(air.id * 2.381);
        air.dx = now.vx;
        air.dy = now.vy;
      }
    }
    let count = 0;
    for (const a of bank) {
      if (a.age >= 1) continue;
      a.age += dt;
      const u = max(0, a.age / a.length);
      if (u >= 1) {
        a.age = 2;
        continue;
      }
      const t = a.id * 2.3999,
        drift = u * (0.298 + 0.51 * u);
      cloud.copy(a.start).addScaledVector(a.axis, (0.292 + 0.117 * a.energy) * (1 - Math.exp(-u * 3.13)));
      cloud.x += drift * a.dx + 0.051 * u * cos(t + u);
      cloud.y += drift * a.dy + 0.051 * u * sin(t + u);
      cloud.z += u * (0.068 * sin(t * 3.2) + 0.177 * u + 0.047);
      const width = 0.054 + u * (0.221 + 0.073 * sin(t));
      const density = 0.0315 * min(1, u * 5.91) * (1 - u) ** 1.317 * (0.272 + 0.788 * a.energy);
      billow.setXYZW(count, cloud.x, cloud.y, cloud.z, width);
      opacity.setXYZW(count, cos(t) + 0.037 * u, sin(t) - 0.062 * u, density, u);
      count++;
    }
    vapor.geometry.instanceCount = count;
    if (count) billow.needsUpdate = opacity.needsUpdate = true;
  }
  const air = plumes(world, shaders, billboards);
  variable.push(air.mesh);
  const magic = wishes(scene, world, shaders, billboards);
  variable.push(magic.mist, magic.sparks);
  return {
    exhale,
    observe,
    get now() {
      return now;
    },
    snow,
    step(state, camera, dt, names) {
      lines(state.t, now, names);
      magic.step(state, camera, dt, names);
      air.step(state, names);
    },
    mirror(yes) {
      variable.forEach((o) => (o.visible = !yes));
    },
    resize(h, cam) {
      shaders.scalePx.value = 0.5 * h * cam.projectionMatrix.elements[5];
    },
  };
}
