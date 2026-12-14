import * as T from './vendor/three/three.module.js';
import { conveyance, evening, route, starlight } from './moonpath.js';

const { cos, sin, PI, min, max, pow } = Math;
const vs = `attribute vec4 paint;
varying vec3 worldPoint,vn;
varying vec4 surface;
void main(){
 mat4 m=modelMatrix;
 #ifdef USE_INSTANCING
 m=m*instanceMatrix;
 #endif
 vec4 p=m*vec4(position,1.);
 worldPoint=p.xyz;
 vn=mat3(m)*normal;
 surface=paint;
 gl_Position=projectionMatrix*viewMatrix*p;
}`;
const fs = `varying vec3 worldPoint,vn;
varying vec4 surface;
uniform float time;
uniform vec3 sunlight;
uniform float arrival;
void main(){
 vec3 n=normalize(vn+vec3(.0000001)),v=normalize(cameraPosition-worldPoint);
 if(dot(v,n)<0.)n=-n;
 float dist=length(cameraPosition-worldPoint);
 float sil=1.-smoothstep(.028,.083,length(v+sunlight));
 float trans=smoothstep(.22,.999,1.-dot(v,n));
 float rim=trans*max(.0,dot(n,sunlight)+.42);
 vec3 tint=pow(surface.rgb,vec3(2.04));
 float k=round(surface.w*255.);
 vec3 sky=vec3(.061,.083,.167);
 vec3 moonlight=vec3(.514,.593,.736)*max(.0,dot(n,sunlight))*.789;
 vec3 town=vec3(.341,.151,.064)*max(.0,.142-n.z);
 vec3 color=tint*(sky+town+moonlight);
 color+=vec3(.182,.218,.296)*rim*.342;
 if(k==6.)color+=vec3(.27,.172,.051)*pow(max(.0,dot(reflect(-sunlight,n),v)),14.);
 float fog=clamp(.056+max(.0,dist-79.)*.0047,.0,.879);
 color=mix(color,vec3(.127,.206,.328),fog);
 color=color*(1.-.86*sil)+vec3(.005,.007,.012);
 color+=vec3(.161,.113,.078)*pow(trans,4.)*sil;
 if(k==4.||k==12.||k==16.||k==43.)color=vec3(5.71,2.38,.47)*(1.12+.05*sin(11.*time));
 gl_FragColor=vec4(color,arrival);
}`;

// Two continuous traces run from the prow, around the harnesses and on to
// the leading pair. Each span sags in world space under its own weight.
function traces(scene, arrival) {
  const ring = 6,
    segments = 12,
    count = 2 * 8 * (segments + 1) * ring;
  const data = new T.BufferAttribute(new Float32Array(count * 3), 3);
  data.setUsage(T.DynamicDrawUsage);
  const indices = [];
  for (let i = 0; i < 16; i++) {
    for (let j = 0; j < segments; j++) {
      const row = (i * (segments + 1) + j) * ring;
      for (let k = 0; k < ring; k++) {
        const a = row + k,
          b = row + ((k + 1) % ring);
        indices.push(a, b, b + ring, a, b + ring, a + ring);
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', data);
  geo.setIndex(indices);
  const mat = new T.MeshBasicMaterial({ color: 0x9c5e25, side: T.DoubleSide, transparent: true });
  const obj = new T.Mesh(geo, mat);
  obj.frustumCulled = false;
  obj.visible = false;
  scene.add(obj);
  const point = new T.Vector3(),
    dir = new T.Vector3(),
    side = new T.Vector3(),
    up = new T.Vector3();
  return function pose(rows, t) {
    obj.visible = !!rows;
    if (!rows) return;
    mat.opacity = arrival.value;
    let at = 0;
    for (const row of rows)
      for (let i = 0; i < row.length - 1; i++) {
        const a = row[i],
          b = row[i + 1];
        dir.subVectors(b, a);
        side.set(-dir.y, dir.x, 0).normalize();
        up.crossVectors(dir, side).normalize();
        const depth = i % 2 === 0 ? 0.139 + 0.039 * cos(t * 5.287 + i) : 0.023;
        for (let j = 0; j <= segments; j++) {
          const u = j / segments;
          point.lerpVectors(a, b, u);
          point.z -= depth * 4 * u * (1 - u);
          for (let k = 0; k < ring; k++) {
            const x = 0.016 * cos((2 * PI * k) / ring),
              y = 0.016 * sin((2 * PI * k) / ring);
            data.setXYZ(
              at++,
              point.x + x * side.x + y * up.x,
              point.y + x * side.y + y * up.y,
              point.z + y * up.z,
            );
          }
        }
      }
    data.needsUpdate = true;
  };
}

export function nightFlight(scene, names, shaders) {
  const { team, arm, car, knots, position } = conveyance();
  const arrival = { value: 0 };
  const material = new T.ShaderMaterial({
    vertexShader: vs,
    fragmentShader: fs,
    side: T.DoubleSide,
    uniforms: { time: shaders.time, sunlight: shaders.sunlight, arrival },
    transparent: true,
  });
  material.forceSinglePass = true;
  const coach = names['Midnight / Driver'],
    glove = names['Midnight / Greeting'];
  coach.material = glove.material = material;
  const company = new T.Group();
  scene.add(company);
  company.visible = coach.visible = glove.visible = false;
  const lines = traces(scene, arrival);
  const copies = Object.keys(team[0].parts).map((tag) => {
    const mesh = new T.InstancedMesh(names['Cinnamon / ' + tag].geometry, material, 8);
    mesh.name = 'The flight / ' + tag;
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    company.add(mesh);
    return { mesh, tag };
  });
  let active = false;
  function show(s) {
    const t = s.midnight && !s.hall && !s.room && !s.ride ? s.t - s.midnight.at : -1;
    const strength = (arrival.value = evening(t));
    const visible = strength > 0.003;
    shaders.pageant.value = starlight(t);
    if (active !== visible) {
      active = visible;
      company.visible = coach.visible = glove.visible = visible;
    }
    if (!visible) {
      lines(null, t);
      return;
    }
    position(t, s.midnight.home);
    lines(knots, t);
    coach.position.copy(car.position);
    coach.quaternion.copy(car.quaternion);
    glove.position.copy(arm.position);
    glove.quaternion.copy(arm.quaternion);
    for (const { mesh, tag } of copies) {
      for (let i = 0; i < team.length; i++) {
        const part = team[i].parts[tag];
        part.updateMatrix();
        mesh.setMatrixAt(i, part.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
  }
  return show;
}

const p = new T.Vector3(),
  origin = new T.Vector3();
export function wake(s, star) {
  if (!s.midnight || s.hall || s.room || s.ride) return;
  const t = s.t - s.midnight.at;
  origin.fromArray(s.midnight.home);
  const phase = starlight(t);
  if (phase <= 0.001) return;
  for (let j = 0; j < 491; j++) {
    const u = (j * 0.61803398875 + t * 0.366) % 1;
    const q = t - u * 2.731;
    const a = 2.39996 * j + q * 0.618;
    const r = (0.181 + u * 2.186) * (0.61 + 0.478 * sin(j * 77.744));
    const intensity = evening(q) * phase * (1 - u) ** 1.759;
    if (intensity < 0.019) continue;
    route(q, -7.418, p).add(origin);
    p.x += 0.602 * r * cos(a);
    p.y += 0.805 * r * cos(a);
    p.z += r * sin(a) - u * (1.042 + 0.729 * cos(731 * j)) + sin(1.87 * q + (j % 2)) * 0.253;
    const blink = 0.548 + 0.447 * cos(12 * t - 8.724 * j);
    const size = 0.043 + 0.115 * blink * blink + (j % 17 === 0 ? 0.216 : 0);
    star(p.x, p.y, p.z, size, intensity * (0.737 + 1.53 * blink), j);
  }
  for (const sign of [-1, 1]) {
    route(t, -4.552, p).add(origin);
    p.z += 0.453 + sign * 0.143;
    p.x += sign * 0.265;
    p.y += sign * 0.562;
    star(p.x, p.y, p.z, 0.41, evening(t) * 1.366);
  }
  if (t > 10.9 && t < 15.71) {
    const u = (t - 10.9) / 4.81;
    const alpha = sin(PI * u);
    route(t, -0.6, p).add(origin);
    star(p.x, p.y, p.z, (1.273 + 5.413 * alpha) * alpha, alpha * 1.561);
  }
}
