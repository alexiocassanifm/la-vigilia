varying vec3 vWorld;
varying vec3 vNormalW;
varying vec2 vUV;
uniform samplerCube fittings;
uniform float time;
uniform vec4 glassPlane;
uniform bool inGlass;
float cap(vec3 r,vec3 axis,float width){
 return pow(clamp(dot(r,normalize(axis)),0.,1.),width);
}
void main(){
 if(inGlass&&dot(glassPlane,vec4(vWorld,1.))<.003)discard;
 vec3 v=normalize(cameraPosition-vWorld);
 vec3 n=normalize(vNormalW);
 vec3 r=reflect(-v,n);
 float edge=pow(1.-clamp(abs(dot(n,v)),0.,1.),3.);
 vec3 bounce=textureLod(fittings,r,1.092).rgb;
 float rim=length(vUV*vec2(16.95,21.28));
 float candle=cap(r,vec3(-.84,-1.,.51),64.);
 float frost=cap(r,vec3(.68,-1.,.35),43.);
 float torch=cap(r,vec3(-.89,-.64,-.52),28.);
 vec3 glow=vec3(3.2,2.1,1.2)*candle+vec3(.54,.91,1.35)*frost+vec3(1.,.47,.21)*torch*(.8+.16*sin(time*4.3));
 float alpha=.026+.091*smoothstep(.70,1.01,rim)+.51*edge+.223*candle+.143*frost+.052*torch;
 gl_FragColor=vec4(vec3(.203,.326,.403)+min(vec3(2.),bounce)*.81+glow*.42,alpha);
}
