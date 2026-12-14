attribute vec4 paint;
uniform float time;
uniform vec3 origin;
varying vec3 world,localPoint,outward,ink,localNormal;
varying float materialId;
void main(){
  materialId=round(paint.a*255.);
  ink=paint.rgb;
  vec3 point=position;
  localPoint=point;
  #ifdef FLAME
    float h=clamp((point.z-.103)/.068,0.,1.);
    point.x+=h*h*(.005*sin(time*6.11-h*2.15)+.003*cos(time*11.51-h*3.71))-.005*h;
    point.y+=.004*sin(time*7.317+h*2.79)*h*h;
    point.z+=h*(.004*cos(time*15.1)+.0071*sin(time*5.77));
  #endif
  vec4 p=modelMatrix*vec4(point,1.);
  world=p.xyz;
  vec3 n=mat3(modelMatrix)*normal;
  outward=dot(n,n)>.0000001?normalize(n):vec3(0.,0.,1.);
  localNormal=normal;
  vec4 view=viewMatrix*p;
  // Keep the eye pass inside the player collision radius. Mirrors still see
  // the full reach of the arm in world space.
  if(distance(cameraPosition,origin)<.02)view.xyz*=.42;
  gl_Position=projectionMatrix*view;
}
