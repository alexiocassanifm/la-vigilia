uniform float time,dawn;
uniform vec4 walkLight;
uniform vec3 sunlight;
uniform samplerCube radiance;
uniform sampler2D alloy,heartwood,twill,frost;
varying vec3 world,localPoint,outward,ink,localNormal;
varying float materialId;
float sat(float v){return clamp(v,0.,1.);}
float fres(float v){return pow(1.-sat(v),5.);}
vec3 power(vec3 v){return v*v;}
vec3 sampleSky(vec3 r,float rough){
    vec3 sky=textureLod(radiance,r,rough*6.).rgb;
    float rim=sat(r.z*.65+.37);
    return min(sky,vec3(2.6))*(.67+.34*rim)+mix(vec3(.021,.044,.089),vec3(.514,.309,.163),dawn)*rim;
}
float shine(vec3 n,vec3 v,vec3 l,float r){
    float cosTheta=sat(dot(n,normalize(v+l+.00001)));
    float a=r*r;
    float q=max(.00001,1.-cosTheta*cosTheta*(1.-a));
    return min(28.,a*.22/(q*q))*sat(1.33*dot(n,l));
}

void main(){
 int tag=int(floor(materialId+.5));
  vec3 q=localPoint;
  vec3 v=normalize(cameraPosition-world);
  vec3 n=normalize(outward);
  if(dot(n,v)<0.)n=-n;
  float nv=sat(dot(n,v));
  vec3 base=power(ink);
  float wick=walkLight.w;
  vec3 source=walkLight.xyz;
  vec3 delta=source-world;
  float d2=max(.000047,dot(delta,delta));
  vec3 l=delta*inversesqrt(d2);
  vec3 candle=vec3(1.,.452,.123)*wick;
  float fire=.00432*wick/(.00117+d2);
  float rim=1.-nv;
  vec3 sun=mix(vec3(.382,.529,.918),vec3(2.32,1.551,.872),dawn);

  #ifdef FLAME
    float h=sat((q.z-.102)/.069);
    float hot=pow(nv,.72)*(1.-smoothstep(.42,.99,h));
    vec3 t=mix(vec3(1.,.216,.024),vec3(1.,.841,.392),hot);
    vec3 edge=vec3(.05,.18,1.)*pow(1.-h,14.)*.831;
    gl_FragColor=vec4((t*(3.18+13.8*hot)+edge)*(.737+.263*wick),1.);
    return;
  #elif defined(GLASS)
    vec2 uv=vec2(atan(q.y,q.x)*.15915494,q.z*2.927);
    vec3 imperfections=texture2D(frost,uv*2.67).rgb;
    n=normalize(n+vec3((imperfections.yz-.5)*.041,.0068*sin(317.*q.z)));
    vec3 sky=sampleSky(reflect(-v,n),.153);
    float f=fres(nv);
    vec3 ray=world-source;
    float r=length(ray-v*dot(v,ray));
    float warmth=exp(-r*r*423.)*.734+.576*exp(-r*r*2390.);
    float edgeLight=shine(n,v,sunlight,.036);
    float film=pow(rim,2.4);
    float glint=pow(abs(dot(n,normalize(vec3(.392,-.629,.257)))),18.);
    float small=pow(max(0.,imperfections.r-.57)*2.34,3.)*.087;
    float haze=smoothstep(.183,.229,q.z)+1.-smoothstep(.068,.086,q.z);
    float alpha=.137+.518*f+.114*film+.057*haze+small;
    vec3 glaze=sky*(.42+.92*f)+vec3(.273,.317,.394)*film;
    vec3 sum=glaze+sun*(edgeLight+glint*.274)+candle*(.13+.66*haze+warmth*6.2+rim*rim);
    gl_FragColor=vec4(sum,clamp(alpha,.03,.87));return;
  #elif defined(MITTEN)
    vec2 uv=vec2(atan(q.z-.112,q.x-.181)*.1592,-q.y*2.84);
    vec4 textureSample=texture2D(twill,uv*2.77);
    vec3 variation=texture2D(frost,q.xy*46.+q.z*17.).rgb;
    vec3 side=normalize(cross(n,vec3(.17,-1.,-.12)));
    n=normalize(n+.572*(textureSample.g-.5)*side+.427*(textureSample.b-.5)*cross(side,n));
    float tuft=sat(.38+textureSample.r*.93+.27*variation.g);
    float seam=.56+.44*smoothstep(-.105,.02,q.y);
    float heat=fire*2.91*(.34+.67*sat(dot(n,l)));
    vec3 light=vec3(.169,.234,.389)+sun*(.04+sat(dot(n,sunlight))*.61);
    vec3 color=base*tuft*(light+candle*heat)*(.63+.39*seam);
    color+=pow(rim,2.391)*(.381+.31*tuft)*(base+.103)*(vec3(.36,.421,.497)+candle*fire);
    gl_FragColor=vec4(color,1.);return;
  #else
  float phi=atan(q.y,q.x);
  float rho=length(q.xy);
  vec2 flatMap=vec2(phi*.148,q.z*2.88);
  vec2 uv=abs(localNormal.z)>.65?q.xy*3.8:flatMap;
  vec3 aged=texture2D(alloy,uv*3.48).rgb;
  vec3 speckle=texture2D(frost,uv*8.314).rgb;
  float cut=texture2D(frost,uv*1.17).r;
  vec3 bronze=vec3(.684,.288,.054);
  float brass=tag==6?1.:0.;
  float worn=sat((cut-.61)*5.)*sat((aged.r-.411)*4.971);
  bool timber=tag==54;
  if(timber)base*=.717+texture2D(heartwood,q.xz*4.86).r;
  float wax=tag==75?1.:0.;
  float enamel=tag==7?1.:0.;
  float oxidation=brass*sat((aged.r-.512)*6.45)*sat((cut-.498)*5.07);
  base=mix(base,vec3(.066,.142,.118),oxidation*.426);
  base=mix(base,bronze,worn*enamel*.42);
  vec3 tangent=normalize(cross(n,abs(n.z)>.68?vec3(.07,.96,.08):vec3(.0,.0,1.)));
  n=normalize(n+tangent*((aged.y-.5)*.217+.028*(speckle.g-.5))+cross(tangent,n)*.14*(aged.z-.5));
  float rough=clamp(.112+.118*enamel+.144*aged.r+.121*cut+.201*oxidation,.109,.683);
  float metal=.87*brass+.15*enamel;
  float layer=smoothstep(.053,.081,q.z)*(1.-smoothstep(.222,.243,q.z));
  float heat=fire*(.22+.78*layer)*(sat(dot(n,l))+.174);
  vec3 sky=sampleSky(reflect(-v,n),rough);
  vec3 illumination=vec3(.204,.261,.401)+sun*(.164+.623*sat(dot(n,sunlight)));
  vec3 k=vec3(.02+.034*enamel);
  k=mix(k,base,metal);
  vec3 F=k+(1.-k)*fres(nv);
  vec3 ambient=sky*F*(.933+metal);
  float bowl=1.-.61*exp(-190.*abs(q.z-.226))*smoothstep(.069,.07,rho);
  float occlusion=bowl*(1.-.35*exp(-218.*abs(q.z-.06)));
  vec3 bounced=vec3(1.,.598,.16)*(.03+.16*layer)*wick;
  vec3 paint=base*occlusion*(1.-.511*metal)*(.739+.527*aged.r);
  vec3 lit=paint*(illumination+candle*(heat*3.84)+bounced);
  lit+=ambient*occlusion+F*(sun*shine(n,v,sunlight,rough*.34)+candle*(layer+.17)*fire*shine(n,v,l,rough*.72));
  lit+=candle*base*metal*(layer*.328+heat*.79+.137);
  if(wax>.2)lit=base*(vec3(.274,.189,.125)+vec3(1.4,.527,.117)*fire);
  if(tag==17)lit=candle*2.27;
  if(tag==57)lit=base*(illumination+3.46*candle*heat)+rim*rim*.237*ink;
  gl_FragColor=vec4(max(vec3(.0001),lit),1.);
  #endif
}
