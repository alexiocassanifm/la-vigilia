attribute vec4 paint;
uniform float angle;
varying vec3 modelPoint,normalEye,eye,ink;
varying vec2 woven;
varying float pigment;
void main(){
  vec3 p=position;
  ink=paint.rgb;
  pigment=paint.a;
  woven=uv;
  #ifdef GLOVE
    pigment=8.;
  #else
    if(abs(paint.a-5.)<.1){
       p.z*=.009-p.y*sin(angle);
       p.y*=cos(angle);
    }
  #endif
  modelPoint=position;
  vec4 q=modelViewMatrix*vec4(p,1.);
  eye=q.xyz;
  normalEye=normalMatrix*normal;
  // Rasterize the first-person rig inside the walking clearance.
  q.xyz*=.571;
  gl_Position=projectionMatrix*q;
}
