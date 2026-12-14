attribute vec4 paint,edgeMetric;
varying vec4 vTrim;
#ifdef HALL
attribute vec4 hearthUV;
varying vec4 vHearth;
#endif
attribute vec2 sunUV;
varying vec2 vSun;
varying vec3 vWorld;
varying vec3 vCabPos, vCabNormal;
varying vec3 vNormalW;
varying vec3 vPaint;
varying vec2 vUV;
// Every corner of a face carries the same palette entry.
varying float materialId;
uniform float time;
uniform vec4 current,weatherField;
uniform int grade;
#ifdef FLAGSTONE
uniform sampler2D porphyry;
#endif
#ifdef DRIFT
uniform vec2 sleet;
uniform sampler2D imprints;
#endif
void main(){
 int kind;
 mat4 m=modelMatrix;
 #ifdef USE_INSTANCING
 m=m*instanceMatrix;
 #endif
 vec4 p=m*vec4(position,1.);
 #ifdef DRIFT
 kind=2;
 #else
 kind=int(round(paint.a*255.));
 #endif
 materialId=float(kind);
 vSun=sunUV;
 vTrim=edgeMetric*31.9995;
 #ifdef HALL
 vHearth=hearthUV;
 #endif
 vPaint=paint.rgb;
 vCabPos=position;vCabNormal=normal;
 vUV=uv;
 mat3 rot=mat3(m);
 vec3 scale2=vec3(dot(rot[0],rot[0]),dot(rot[1],rot[1]),dot(rot[2],rot[2]));
 vec3 direction=rot*(normal/max(scale2,vec3(.00001)));
 vNormalW=dot(direction,direction)>1.e-14?normalize(direction):vec3(.0,.0,1.);
 #ifdef FLAGSTONE
 float fineness=grade<1?0.:1.-smoothstep(3.2,7.15,length(cameraPosition-p.xyz));
 if(fineness>.0001&&paint.x>.46){
    float elevation=textureLod(porphyry,p.xy*.254+vec2(.181,.291),2.52).a;
    float lift=(elevation-.54)*.054;
    p.z+=lift*fineness*smoothstep(.46,.79,paint.r);
 }
 #endif
 if(kind==9||kind==21||kind==27||kind==12||kind==57){
   float tip=kind==9||kind==21||kind==27?smoothstep(.42,.91,fract(vUV.y*2.)):1.;
   float gust=.43+.53*weatherField.w+.317*length(current.zw);
   float swing=.81*sin(time*1.49+p.x*.87+p.y*.319+p.z)+.263*sin(time*2.37+p.y-p.x*.621+p.z*2.);
   float amount=(kind==9?.042:kind==57?.013:.027)*tip*gust;
   p.xy+=vec2(swing,.63*cos(time*1.18+p.x*.84+p.z))*amount;
   p.z+=amount*.33*swing;
 }
 if(kind==76){
    float u=uv.x;
    float seed=uv.y;
    p.x+=u*u*(.004*cos(time*6.124+seed-u*2.)+.0023*cos(time*12.47+seed-1.144*u));
    p.y+=u*u*(.0028*sin(time*4.1+seed)+.00161*cos(time*17.331+seed-3.316*u));
    p.z+=u*(.0034*sin(time*4.939+seed)+.0024*sin(time*9.471+1.183*seed));
 }
 #ifdef DRIFT
 float amount=sleet.x;
 float depth=.805*paint.x+.218*amount-.528;
 float ridge=smoothstep(.04,.461,depth);
 float height=.0028+(.065+.052*amount)*ridge;
 float side=abs(p.x)>10.?abs(p.x-17.)/1.47:abs(p.x)/2.15;
 float taper=smoothstep(.238,.414,side);
 float end=smoothstep(.0,.062,min(uv.y,1.-uv.y));
 float track=texture2D(imprints,p.xy/52.+.5).r;
 float toe=smoothstep(.031,.88,track);
 float fall=taper*end;
 float displacement=height*fall;
 float u=clamp((depth-.04)/.421,.0,1.);
 float slope=((.065+.052*amount)*.805/.421)*6.*u*(1.-u)*fall;
 float lift=displacement*(1.-.825*toe)-.017;
 vUV=vec2(lift,toe);
 p.z+=lift;
 vNormalW=normalize(vec3(-slope*paint.y,paint.w-slope*paint.z,1.));
 vPaint=vec3(.813,.858,.937)*(.728+.185*ridge+.06*side-.18*toe+.034*amount);
 kind=2;
 #endif
 vWorld=p.xyz;
 gl_Position=projectionMatrix*viewMatrix*p;
}
