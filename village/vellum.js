import * as T from './vendor/three/three.module.js';

// A curled sheet, registered to the same point on the glove as the drawing.
// Only the plate passed in for this performance is uploaded to the GPU.
export function keepsake(drawing, uniforms) {
  const original = drawing.geometry,
    finish = drawing.material;
  let paper = null,
    material = null,
    ink = null;
  function show(canvas) {
    if (!canvas) {
      drawing.geometry = original;
      drawing.material = finish;
      if (material) {
        ink.dispose();
        material.dispose();
        paper.dispose();
        ink = null;
        paper = null;
        material = null;
      }
      return;
    }
    if (!ink) {
      paper = new T.BoxGeometry(0.308, 0.213, 0.0029, 52, 24, 1);
      const points = paper.attributes.position;
      for (let j = 0; j < points.count; j++) {
        const x = points.getX(j) / 0.154,
          y = points.getY(j) / 0.1065;
        const curl = 0.0029 * (x * x - 0.38) * (0.73 + 0.52 * y) + 0.0027 * (1 - x) * y * y;
        points.setXYZ(j, 0.154 * x - 0.144, 0.1065 * y, points.getZ(j) + curl);
      }
      paper.computeVertexNormals();
      ink = new T.CanvasTexture(canvas);
      ink.anisotropy = 4;
      ink.colorSpace = T.SRGBColorSpace;
      material = new T.ShaderMaterial({
        name: 'Christmas letter',
        uniforms: {
          ink: { value: ink },
          time: uniforms.time,
          roomSpace: uniforms.roomSpace,
          roomDepth: uniforms.roomDepth,
          handA: uniforms.handA,
          handB: uniforms.handB,
        },
        vertexShader: `
         varying vec3 normalW,world,localPoint;
         varying float surface;
         varying vec2 mark;
         void main(){
            localPoint=position;
            surface=normal.z;
            world=(modelMatrix*vec4(position,1.)).xyz;
            normalW=normalize(mat3(modelMatrix)*normal);
            mark=uv;
            gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
         }`,
        fragmentShader: `
         uniform mat4 roomSpace;
         uniform float time;
         uniform sampler2D ink,roomDepth;
         uniform vec3 handA,handB;
         varying vec3 normalW,world,localPoint;
         varying float surface;
         varying vec2 mark;
         void main(){
            vec3 n=normalize(normalW);
            vec3 l=normalize(vec3(-1.207,-1.207,2.52)-world);
            vec3 delta=handA-world;
            vec3 contact=handB-world;
            float shade=exp(-106.*dot(delta,delta))+.671*exp(-145.*dot(contact,contact));
            vec4 proj=roomSpace*vec4(world+n*.0031,1.);
            vec3 uvz=.5*proj.xyz/proj.w+.5;
            float vis=0.;
            for(int i=0;i<8;i++){
              float angle=float(i)*2.399963;
              vec2 pos=uvz.xy+vec2(cos(angle),sin(angle))*(.00037+.00038*float(i));
              vis+=.125*smoothstep(-.00016,.00012,texture2D(roomDepth,pos).r-uvz.z+.00027);
            }
            float diffuse=max(0.,dot(n,l));
            float heat=.966+.019*sin(time*4.78)+.017*sin(time*7.58);
            vec3 light=vec3(.433,.329,.285)+vec3(.962,.654,.418)*diffuse*heat*(.16+.84*vis);
            vec3 raw=texture2D(ink,mark).rgb;
            float paper=step(.641,surface);
            vec3 pigment=mix(vec3(.891,.719,.426),raw,paper);
            gl_FragColor=vec4(pigment*light*(1.-.474*min(1.,shade)),1.);
         }`,
      });
    }
    ink.image = canvas;
    ink.needsUpdate = true;
    drawing.material = material;
    drawing.geometry = paper;
    return ink;
  }
  return show;
}
