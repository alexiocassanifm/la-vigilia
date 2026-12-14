varying vec4 vTrim;
float toRim(){return min(min(vTrim.x,vTrim.y),min(vTrim.z,vTrim.w));}
varying vec3 vWorld;
varying vec3 vCabPos,vCabNormal;
uniform samplerCube radiance;
uniform sampler2D penumbra,alpenglow,clearice,bulbs;
uniform sampler2D wickDepth,travellers;
uniform mat4 moonSpace;
uniform float moonRadius;
uniform mat4 wickSpace,walkSpace;
uniform vec4 walkLight;
uniform vec3 beam;
uniform float wickStrength;
uniform int grade;
uniform vec4 polar;
uniform vec4 visitors[2],herdPosition[2],hooves[8];
uniform vec4 beacon,northbound[5];
uniform vec4 headlamp,carriage[4],portals[8],latches[8];
varying vec2 vSun;
varying vec3 vNormalW;
varying vec3 vPaint;
varying vec2 vUV;
varying float materialId;
int kind;
uniform sampler2D larch,imprints;
#ifdef ALPINE
uniform sampler2D escarpment;
#endif
uniform sampler2D meltMap;
uniform mat4 meltSpace;
uniform vec2 sleet;
uniform sampler2D frost;
uniform sampler2D porphyry,heartwood,aging,shale;
uniform sampler2D sprays;
uniform sampler2D leaves;
uniform sampler2D pools;
uniform sampler2D shade;
uniform sampler2D creek;
uniform mat4 sunSpace;
uniform mat4 creekSpace;
uniform vec3 sunlight,lampPosition,taper;
uniform float time,dawn;
uniform float celebrating;
uniform vec4 weatherField;
uniform float postPulse;
uniform int sourceCount;
uniform float bakery;
uniform vec3 lantern,elfCenter,gnomeCenter,bootA,bootB,bootC,bootD;
const vec3 am=vec3(.163,.265,.494);
float sat(float t){return clamp(t,0.,1.);}
/*TEXTILES*/
float hash(vec2 p) {
 vec3 p3=fract(vec3(p.xyx)*.1031);
 p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
float sunlightAt(vec3 p,float nd) {
 vec3 coord=(sunSpace*vec4(p,1.)).xyz*.5+.5;
 if(any(greaterThan(abs(coord.xy-.5),vec2(.497))))return 1.;
 float bias=.00008+.00024*(1.-nd);
 float s=0.;
 for(int i=0;i<6;i++) {
  float angle=float(i)*2.39996;
  vec2 off=vec2(cos(angle),sin(angle))*(.00031+.000144*float(i));
  s+=smoothstep(-.00022,.00011,texture2D(shade,coord.xy+off).r-coord.z+bias);
 }
 return s/6.;
}
float movingShadow(vec3 p,vec3 n,float nd){
 if(moonRadius<=0.)return 0.;
 vec3 proj=(moonSpace*vec4(p+.014*n+.019*sunlight,1.)).xyz*.5+.5;
 float fall=1.-smoothstep(.465,.494,max(abs(proj.x-.5),abs(proj.y-.5)));
 if(fall<=.0)return 0.;
 float pen=0.;
 int count=grade==2?9:5;
 for(int i=0;i<9;i++){
   if(i>=count)break;
   float x=(float(i)+.5)/float(count),a=2.39996*float(i);
   vec2 shift=vec2(cos(a),sin(a))*moonRadius*(.37+1.24*x);
   float gap=(proj.z-texture2D(travellers,proj.xy+shift).r)*113.9;
   float bias=.008+.047*(1.-nd);
   pen+=smoothstep(bias,bias+.042,gap);
 }
 return fall*pen/float(count);
}
float lanternVisibility(vec3 p,vec3 n,vec3 L,float gap){
 if(wickStrength<=0.||p.z>lantern.z-.019)return 1.;
 vec4 q=wickSpace*vec4(p+n*.0054+L*.0134,1.);
 vec3 s=q.xyz/max(.001,q.w)*.5+.5;
 float edge=1.-smoothstep(.413,.496,max(abs(s.x-.5),abs(s.y-.5)));
 if(edge<=0.||s.z<.0||s.z>=1.)return 1.;
 float radius=(.82+.87*gap)/float(textureSize(wickDepth,0).y);
 float visible=0.;
 for(int i=0;i<8;i++){
   float phase=float(i)*2.399963;
   vec2 offset=vec2(cos(phase),sin(phase))*sqrt((float(i)+.5)/8.)*radius;
   float z=texture2D(wickDepth,(s.xy+offset)*vec2(.5,1.)).r;
   visible+=step(s.z-.0005,z);
 }
 return mix(1.,.086+.914*visible*.125,edge*wickStrength);
}
float travellingShadow(vec3 p,vec3 n,vec3 l,float distanceLight){
    if(grade<1)return 1.;
    float grazing=1.-sat(dot(n,l));
    vec4 eye=walkSpace*vec4(p+n*(.0034+.0097*grazing)+l*.008,1.);
    vec3 screen=eye.xyz/max(.001,eye.w)*.5+.5;
    float strength=1.-smoothstep(.392,.493,max(abs(screen.x-.5),abs(screen.y-.5)));
    if(strength<.001||screen.z<=.0||screen.z>=1.)return 1.;
    float size=(.859+.619*distanceLight)/float(textureSize(wickDepth,0).y);
    float bias=.000109+.000147*grazing+.000121/max(.16,eye.w);
    float cover=0.;
    const int steps=9;
    for(int j=0;j<steps;j++){
      float r=sqrt((float(j)+.5)/float(steps));
      float a=float(j)*2.399963;
      vec2 uv=screen.xy+vec2(cos(a),sin(a))*r*size;
      float z=texture2D(wickDepth,vec2(.5+.5*uv.x,uv.y)).r;
      cover+=smoothstep(bias,.00039+bias,screen.z-z);
    }
    return 1.-strength*.931*cover/float(steps);
}
vec3 fog(vec3 col,vec3 p,float d) {
 float fogDist=max(d-2.2,0.);
 float h=max(.0,.63*p.z+.37*cameraPosition.z);
 float floorMist=exp(-h*.342);
 float extinction=.00589+.00647*floorMist;
 extinction+=weatherField.x*(.0077+.0031*floorMist)+weatherField.y*.0011;
 float fogWeight=1.-exp(-extinction*fogDist*(.622+.00583*min(133.,fogDist)));
 vec3 ray=normalize(p-cameraPosition);
 float halo=max(dot(ray,sunlight),0.);
 vec3 sky=mix(vec3(.11,.177,.309),vec3(.143,.24,.404),smoothstep(26.,142.,d));
 sky+=vec3(.215,.247,.321)*pow(halo,21.)*polar.y;
 sky+=vec3(.003,.051,.041)*polar.x*smoothstep(11.,98.,d);
 vec2 field=vec2(.019*p.x+.007*p.y-.00077*time,.033*p.y+.036*p.z);
 if(d>9.)fogWeight*=.843+.314*texture2D(frost,field).r;
 sky+=vec3(.163,.065,.016)*floorMist*(1.-smoothstep(11.,46.,d));
 sky=mix(sky,vec3(.141,.203,.296)+.062*halo+.056*floorMist*vec3(1.,.51,.169),weatherField.y*.55);
 if(dawn>.0001){
    float gold=pow(halo,8.43),core=pow(halo,52.4);
    vec3 radiance=mix(vec3(.492,.387,.462),vec3(.512,.473,.619),smoothstep(6.,41.,p.z));
    radiance+=vec3(.622,.268,.089)*floorMist;
    radiance+=vec3(.98,.354,.054)*gold+vec3(1.829,.703,.124)*core;
    sky=mix(sky,radiance,dawn);
    fogWeight*=1.-dawn*.212;
 }
 if(kind==23||kind==79){
    float summit=smoothstep(3.,24.,p.z);
    float drifting=.40*texture2D(frost,vec2(p.x*.014+p.y*.006-time*.0018,p.z*.046)).r;
    drifting+=.31*texture2D(frost,p.yz*vec2(.039,.071)+time*vec2(.0013,.00041)).r;
    float veil=smoothstep(.241,.513,drifting)*exp(-abs(p.z-9.83)*.147);
    float snow=weatherField.x+.56*weatherField.y;
    sky*=mix(vec3(.867,.918,.982),vec3(.632,.727,.843),summit);
    if(p.z>9.){
      float scatter=(kind==79?.097:.13)*pow(max(0.,dot(normalize(vNormalW),sunlight)),2.71);
      col+=scatter*vec3(.414,.672,.964);
    }
    sky+=vec3(.023,.037,.061)*veil;
    fogWeight*=1.-(kind==79?.463:.341)*summit*(1.-.712*min(1.,snow));
    fogWeight=mix(fogWeight,.93,.329*veil);
 }
 return mix(col,sky,clamp(fogWeight,0.,.986));
}
vec3 microNormal(vec3 N,vec2 uv,vec2 d,float amount){
 vec3 dp1=dFdx(vWorld);vec3 dp2=dFdy(vWorld);
 vec2 duv1=dFdx(uv);vec2 duv2=dFdy(uv);
 vec3 t0=cross(dp2,N);vec3 t1=cross(N,dp1);
 vec3 T=t0*duv1.x+t1*duv2.x;
 vec3 B=t0*duv1.y+t1*duv2.y;
 float s=inversesqrt(max(1.e-16,max(dot(T,T),dot(B,B))));
 return normalize(N+amount*s*(T*d.x+B*d.y));
}
float fifth(float a){float x=a*a;return a*x*x;}
vec3 fresnel(vec3 f0,float d){return f0+(1.-f0)*fifth(1.-sat(d));}
vec3 microfacet(vec3 N,vec3 V,vec3 L,vec3 f0,float a2){
 vec3 h=normalize(L+V);
 float nv=max(.027,dot(N,V));
 float nl=max(0.,dot(N,L));
 float nh=sat(dot(N,h));
 float d=nh*nh*(a2-1.)+1.;
 float ggx=a2/max(.000001,d*d);
 float mask=nl*sqrt(a2+(1.-a2)*nv*nv)+nv*sqrt(a2+(1.-a2)*nl*nl);
 return fresnel(f0,dot(V,h))*min(38.,ggx*nl*.5/max(mask,.001));
}
vec3 locallight(vec3 p,vec3 n,vec3 viewDir,float rough,vec3 f0,float isLeaf,out vec3 speck){
 vec3 result=vec3(0);
 ivec2 cell=ivec2(floor(.5*p.xy+vec2(16.)));
 speck=vec3(0.);
 if(any(lessThan(cell,ivec2(0)))||any(greaterThan(cell,ivec2(31))))return result;
 float a2=rough*rough;a2*=a2;
 for(int i=0;i<sourceCount;i++){
   ivec2 tc=ivec2(cell.x*28+i*2,cell.y);
   vec4 loc=texelFetch(pools,tc,0);if(loc.w<=.0)break;
   vec3 dir=loc.xyz-p;float dist=dot(dir,dir);
   float cutoff=sat(1.-dist*loc.w);
   if(cutoff>0.){
    vec4 c=texelFetch(pools,tc+ivec2(1,0),0);
    dir*=inversesqrt(max(.002,dist));
    float ndl=dot(dir,n);
    float diffuse=mix(.069+.935*max(0.,ndl),.474+.42*abs(ndl),isLeaf);
    vec3 gain=c.rgb*cutoff*cutoff/(.24+dist);
    // The hood above a nearby street lamp blocks most of its upward emission.
    if(loc.z>1.91&&loc.w<.054){
      float hood=smoothstep(.252,.729,-dir.z)*(1.-smoothstep(.328,3.737,dist));
      gain*=1.-.952*hood;
    }
    float twinkle=1.+.024*sin(time*4.+c.w)+.012*cos(time*6.37+c.w*3.1);
    gain*=twinkle;
    float width=min(.26,.021/max(.12,dist));
    #if !defined(CUTOUT)
     speck+=gain*microfacet(n,viewDir,dir,f0,a2+width);
    #endif
    result+=gain*diffuse;
   }
 }
 return result;
}
vec3 incident(vec3 N,vec3 V,float rough){
 vec3 ray=reflect(-V,N);
 return textureLod(radiance,ray,rough*(5.47+2.32*rough)).rgb;
}
float granite(vec3 q){
 vec2 u=(q.xz+q.y*vec2(.4291,.7761));
 float a=texture2D(frost,u*.409).r;
 float b=texture2D(frost,u*1.567).r;
 float c=texture2D(frost,u*6.731).r;
 return .47*a+.32*b+.21*c;
}
// Reflect the lower hemisphere through micro-facets of a thin film of water.
// Mip selection tracks the roughness of each puddle, splinter or cobblestone.
vec3 meltwater(vec3 p,vec3 eye,vec2 warp,float blur,float d){
  if(sleet.y<1.5)return vec3(0.);
  vec4 q=meltSpace*vec4(p,1.);
  vec2 st=q.xy/max(.021,q.w)*.5+.5;
  float fade=smoothstep(.002,.062,min(min(st.x,st.y),min(1.-st.x,1.-st.y)));
  vec2 dx=vec2(.00091,.0043)*(1.+blur);
  st+=warp*vec2(.106,.233);
  float level=.14+1.81*blur+.58*smoothstep(3.,16.,d);
  vec3 field=.397*textureLod(meltMap,st,level).rgb;
  field+=.191*(textureLod(meltMap,st+dx,level+.28).rgb+textureLod(meltMap,st-dx,level+.28).rgb);
  field+=.1105*(textureLod(meltMap,st-2.31*dx,level+.53).rgb+textureLod(meltMap,st+2.31*dx,level+.53).rgb);
  float lumen=max(max(field.r,field.g),field.b);
  return min(vec3(3.55),field)*fade*(.744+.69*smoothstep(.115,.87,lumen));
}
float powderMark(vec2 xy,vec3 viewDir,float d,inout vec3 n){
  float falloff=(1.-smoothstep(6.,13.,d))*smoothstep(.0,.41,n.z);
  vec2 uv=xy/52.+.5;
  vec2 stamp=texture2D(imprints,uv).rg;
  float mark=stamp.r*falloff;
  float groove=0.;
  if(mark>.0001){
   float texel=1./2048.;
   vec2 slope=vec2(texture2D(imprints,uv+vec2(texel,0.)).r-texture2D(imprints,uv-vec2(texel,0.)).r,
                  texture2D(imprints,uv+vec2(0.,texel)).r-texture2D(imprints,uv-vec2(0.,texel)).r);
   n=normalize(n+.744*falloff*vec3(slope,0.));
   float axis=stamp.g/max(.024,stamp.r);
   float tread=sin((axis-.294)*71.);
   groove=step(.024,axis)*(1.-smoothstep(.096,.907,abs(tread)))*smoothstep(.226,.608,mark)*(1.-smoothstep(1.7,4.7,d));
  }
  return smoothstep(.118,.735,mark)*(1.-groove*.462);
}
/*PAPER*/
void main(){
 kind=int(floor(materialId+.5));
 vec3 p=vWorld;
 vec3 v=cameraPosition-p;
 float d=length(v);v/=max(.001,d);
 vec3 n=dot(vNormalW,vNormalW)>1.e-12?normalize(vNormalW):vec3(0.,0.,1.);
 if(dot(v,n)<-.001)n=-n;
 #ifdef ALPINE
   vec3 mantle=texture2D(escarpment,vUV+vec2(.5,.0)).rgb;
   vec2 st=vec2(dot(p.xy,vec2(.033,.023))-.006*p.z,.078*p.z+.013*p.y);
   float crag=texture2D(shale,st).r;
   float scatter=texture2D(frost,st*.386).r;
   float canopy=smoothstep(.363,.837,mantle.g);
   vec3 ambient=vec3(.175,.276,.528)*(.872+.167*polar.y);
   ambient+=vec3(.019,.064,.039)*polar.x+weatherField.y*vec3(.055,.058,.067);
   vec3 slope=mantle.r*mantle.r*ambient+mantle.b*mantle.b*vec3(.627,.771,.942)*polar.y;
   if(dawn>.0){
     vec3 cold=mantle.r*mantle.r*vec3(.364,.473,.78);
     float sunEdge=smoothstep(5.,29.,p.z);
     vec3 warm=mantle.b*mantle.b*vec3(2.582,1.104,.374)*(.497+.568*sunEdge);
     slope=mix(slope,cold+warm,dawn);
   }
   slope*=.923+.137*scatter+.451*(crag-.49)*(1.-.63*canopy);
   slope*=mix(vec3(.697,.736,.831),vec3(.957,.993,1.),canopy);
   float high=smoothstep(8.,25.,p.z);
   float mica=1.-abs(n.z);
   float lift=pow(sat(dot(normalize(n+.339*vec3(.0,.0,1.)),sunlight)),1.717);
   slope+=vec3(.011,.016,.028)*(.541+high*.76);
   slope+=vec3(.021,.034,.069)*mica*high*(.21+lift)*(1.-canopy*.61);
   slope+=vec3(.04,.064,.11)*pow(1.-sat(dot(v,n)),4.)*high;
   gl_FragColor=vec4(fog(slope,p,d),1.);
   return;
 #endif
 vec3 color=vPaint;
 vec3 e=vec3(0.);
 float rough=.82;float gloss=20.;float refl=.034;
 float powder=kind==2?1.:.0;
 float occ=1.;float leaf=0.;float metal=0.;float env=0.;float film=.0;float wet=.0;

#if defined(CABINET)
   vec3 q=vCabPos;
   vec3 l=lampPosition-q;
   vec3 facing=normalize(vCabNormal);
   float lum=dot(l,l);
   l=normalize(l);
   float nl=dot(facing,l);
   float ndl=max(0.,nl);
   float edge=min(.511-abs(q.x),.514-abs(q.z));
   float shadow=.321+.679*smoothstep(-.044,.149,edge);
   float wobble=1.+.022*sin(time*3.3+q.z*7.)+.014*cos(time*5.31+q.x*3.1);
   float sky=vSun.x>.0?vSun.x:1.;
   float visibility=vSun.x>.0?vSun.y:1.;
   vec3 warm=vec3(1.,.577,.254);
   vec3 glow=vec3(.535,.382,.246)*(.85+.21*sky);
   float fall=(.543+1.983*ndl)*wobble*shadow/(.427+lum*4.63);
   vec3 fromWick=taper-q;
   float candleDist=dot(fromWick,fromWick);
   float flicker=.941+.079*sin(time*9.39+vWorld.x)+.051*cos(time*4.33+vWorld.y);
   float flutter=.962+.057*sin(time*6.39+vWorld.x*1.1)+.052*sin(time*11.37+3.36*vWorld.y)+.059*cos(time*3.51+vWorld.y);
   flicker*=flutter;
   float lit=.0514*flicker*(.177+max(.0,dot(normalize(fromWick),facing)))/(.0197+candleDist);
   vec3 light=glow+warm*fall*(.235+.765*visibility)+vec3(1.,.46,.142)*lit;
   vec3 shadeColor=pow(max(color,vec3(0.)),vec3(2.16));
   if(kind==50){
      vec4 plank=texture2D(heartwood,vUV*2.013);
      shadeColor*=.389+1.048*plank.r;
      light*=.837+.347*texture2D(frost,q.xz*1.621).r;
   }
   if(kind==51){
    float transm=(.61+.62*abs(nl))*(.314+shadow)*(.421+.574*sat(q.z+.64));
    float linen=.83+.24*texture2D(frost,q.xz*4.63).r;
    light=(light*.62+vec3(1.,.673,.408)*transm*1.37*(.731+.269*visibility))*linen;
   }
   float ambient=.288+.712*pow(sky,1.279);
   vec3 result=shadeColor*light*ambient;
   result+=shadeColor*vec3(.086,.073,.068)*(1.-visibility);
   if(kind==53){
      vec3 halfVec=normalize(l+normalize(vec3(.33,-1.,.143)));
      result+=vec3(.838,.537,.285)*pow(max(.0001,dot(halfVec,facing)),49.)/(.221+lum)*(.19+.81*visibility);
      vec3 shine=reflect(-v,n);
      vec3 rimLight=min(vec3(2.),textureLod(radiance,shine,1.814).rgb);
      result+=rimLight*(.056+.494*fifth(1.-sat(dot(v,n))))*sky;
      result+=shadeColor*.13;
   }
   if(kind==52)result=shadeColor*vec3(8.7,6.83,4.27)*(q.y<.3?flicker:wobble);
   result+=vec3(.061,.026,.008)*(exp(-4.11*lum)+exp(-24.4*candleDist)*flicker);
   result*=.589+.411*smoothstep(-.011,.092,edge);
   gl_FragColor=vec4(fog(result,p,d),1.);
   return;

#elif defined(CREEK)
   vec2 q=p.xy;
   // Long wavelets reflect the moving sky. Windward capillaries run across the current.
   vec3 eddy=texture2D(frost,q*vec2(.169,.117)+vec2(.031,-.008)*time).rgb;
   vec2 meander=q+.112*(eddy.gb-.5);
   vec3 grains=texture2D(frost,meander*vec2(.497,.68)+vec2(.073,.017)*time).rgb;
   float a=sin(dot(meander,vec2(4.14,11.67))+1.68*time+1.251*sin(6.23*q.x+.91*time));
   float b=sin(dot(meander,vec2(6.54,-21.63))+2.93*time+.77*sin(3.83*q.y+2.406*time));
   float celerity=sin(dot(q,vec2(11.57,42.69))+4.03*time+13.4*eddy.r);
   vec2 slope=.194*(eddy.gb-.5)+.063*(grains.gb-.5)+vec2(.0067*a+.0061*b,.0213*a-.0096*b+.0055*celerity);
   vec3 wn=normalize(vec3(slope,1.));
   vec4 proj=creekSpace*vec4(p,1.);
   vec2 location=proj.xy/max(.012,proj.w)*.5+.5;
   vec2 dp=slope*.133*vec2(.81,1.69);
   vec2 st=clamp(location+dp,.002,.998);
   vec2 footprint=vec2(.00068,.0017)*(.68+.512*abs(a));
   vec3 reflected=.4*texture2D(creek,st).rgb;
   reflected+=.15*(texture2D(creek,st+footprint).rgb+texture2D(creek,st-footprint).rgb);
   footprint.x=-footprint.x;
   reflected+=.15*(texture2D(creek,st+footprint).rgb+texture2D(creek,st-footprint).rgb);
   float fres=.218+.782*pow(1.-sat(dot(v,wn)),3.1);
   vec3 deep=vec3(.008,.04,.063)*(.576+eddy.r*.817);
   vec3 c=mix(deep,reflected*vec3(.835,.939,.979),fres);
   float lit=pow(max(0.,dot(wn,normalize(v+sunlight))),323.);
   c+=lit*mix(vec3(.261,.441,.611),vec3(6.11,3.384,.939),dawn)*sunlightAt(p,.55);
   c+=vec3(.099,.171,.231)*smoothstep(.172,.297,length(slope));
   gl_FragColor=vec4(fog(c,p,d),1.);
   return;

#else
 #if defined(FLAGSTONE)
   vec2 xy=p.xy;
   vec3 ns=texture2D(frost,xy*.336).rgb;
   vec3 cl=texture2D(frost,xy*.121).rgb;
   vec3 gr=texture2D(frost,xy*1.91).rgb;
   float trail=color.r;
   float footprint=trail+.47*(ns.r-.5)+.37*(cl.r-.5)+.102*(gr.r-.5);
   vec2 st=xy*.254+vec2(.181,.291);
   vec4 sc=texture2D(porphyry,st);
   float shift=(1.-smoothstep(4.,13.,d))*.00371;
   if(footprint>.52&&d<13.){
    vec2 slip=v.xy/max(.292,v.z);
    st-=shift*(.735-sc.a)*slip;
    sc=texture2D(porphyry,st);
   }
   float paving=smoothstep(.665,.941,footprint-.051*(.49-sc.a));
   float slush=smoothstep(.11,.47,sc.a+.192*(gr.r-.5)+.34*(footprint-.83));
   paving*=mix(slush,1.,smoothstep(.81,1.035,footprint));
   occ=color.b*(.85+.22*ns.r);
   if(distance(p.xy,elfCenter.xy)<1.12||distance(p.xy,gnomeCenter.xy)<1.12){
    float wide=min(length(elfCenter-p),length(gnomeCenter-p));
    vec3 fall=vec3(1.,1.,1.62);
    float closeD=min(min(length(fall*(p-bootA)),length(fall*(p-bootB))),min(length(fall*(p-bootC)),length(fall*(p-bootD))));
    occ*=(1.-.44*exp(-7.3*wide*wide))*(1.-.741*exp(-54.*closeD*closeD));
   }
   float packed=smoothstep(.39,.89,footprint);
   vec3 snow=mix(vec3(.925,.943,.995),vec3(.614,.645,.692),packed);
   snow*=.82+.22*gr.r+.162*cl.r;
   vec3 stone=mix(vec3(.501,.473,.44),vec3(.572,.54,.508),ns.r);
   wet=smoothstep(.343,.79,.43*ns.r+.51*cl.r+.211*gr.r-.16*(sc.a-.74));
   stone*=(.337+sc.r*1.146)*(.991-.241*wet);
   stone+=vec3(.071,.061,.05)*smoothstep(.587,.763,sc.r);
   // Slush gathers below chipped edges. Iron in the aggregate stains the exposed grain.
   vec4 dirt=texture2D(aging,xy*vec2(.638,.592));
   float pit=smoothstep(.363,.792,dirt.r+.113*(gr.r-.51))*(.36+.64*(1.-sc.a));
   float salt=smoothstep(.561,.779,dirt.b+.431*(gr.r-.5))*(1.-smoothstep(.19,.587,sc.a));
   float seamGrime=1.-smoothstep(.19,.661,sc.a+.198*(dirt.b-.47));
   stone=mix(stone,stone*vec3(.69,.537,.421),.48*seamGrime);
   vec4 shaleBits=texture2D(shale,xy*2.52);
   stone*=1.-.517*pit;
   stone*=.814+.352*shaleBits.r;
   stone+=vec3(.171,.164,.158)*salt;
   wet=clamp(wet+.258*seamGrime+.242*pit,0.,1.);
   color=mix(snow,stone,paving*.968);powder=1.-paving;
   vec2 granular=(gr.gb-.50)*.382+(cl.gb-.5)*.49+(ns.gb-.5)*.433;
   vec2 grit=(sc.gb-.5)*(1.896-.48*wet)+(.193+.37*pit)*granular;
   grit+=(shaleBits.gb-.5)*(.87-.46*wet);
   n=normalize(n+vec3(mix(granular,grit,paving),0.));
   wet*=paving;
   rough=mix(.869,.542,paving)-.245*wet;
   film=.016*paving+.013*wet;
   env=paving*(.357+.475*wet);
   occ*=mix(1.,.747+.299*sc.a,paving);
   if(sleet.y<.5&&d<15.&&paving<.976){
    vec2 uv=xy/52.+.5;
    float mark=texture2D(imprints,uv).r;
    float power=(1.-smoothstep(8.,15.,d))*(1.-paving);
    occ*=1.-power*mark*.417;
    vec2 diff=vec2(dFdx(mark),dFdy(mark));
    n=microNormal(n,uv,diff,1.38*power);
   }
   if(sleet.y>.5){
     vec3 dust=texture2D(frost,xy*7.31).rgb;
     float printDepth=powderMark(xy,v,d,n);
     float flakes=sleet.x*(.97-paving*.41);
     float fresh=1.-smoothstep(.644,.944,footprint-.181*flakes+.076*(sc.a-.391)+.261*(dust.r-.522));
     float loose=1.-(1.-fresh)*paving;powder=loose;
     float marks=printDepth*(.204+.791*loose);
     float edge=smoothstep(.26,.65,fresh)*smoothstep(.057,.491,paving);
     occ*=1.-.156*edge;
     float glaze=smoothstep(.481,.772,.33*ns.r+.581*cl.r+.169*gr.r+.203*(1.-sc.a)+.043*flakes);
     float thaw=(.322+.678*glaze)*paving*(1.-fresh);
     float joint=(1.-smoothstep(.112,.491,sc.a));
     vec3 stoneColor=stone*(.937-.281*thaw+.121*(gr.r-.55));
     vec3 freshColor=mix(snow,vec3(.901,.92,.971)*(.74+.271*gr.r+.138*cl.r),.29+.517*sleet.x);
     freshColor*=.994+.152*(dust.r-.5);
     color=mix(stoneColor,freshColor,loose);
     color=mix(color,vec3(.381,.437,.509),marks*.381);
     occ*=1.-marks*.41;
     float darkRim=joint*paving*(1.-fresh);
     occ*=1.-.136*darkRim;
     n=normalize(mix(n,normalize(vNormalW),thaw*(.386+.479*joint))+vec3((dust.gb-.5)*(.129+.176*loose),.0));
     film=.018*thaw;
     float glossiness=smoothstep(.2,.95,glaze+joint*.413);
     rough=mix(.804,.448-.25*glossiness,thaw);
     env=paving*(.271+.401*glaze)*(1.-fresh);
     float grazing=.031+.481*fifth(1.-sat(dot(n,v)));
     vec2 warp=((sc.gb-.5)*(.374-.247*joint)+(gr.gb-.5)*.237+(ns.gb-.5)*.219)*(1.+.416*(1.-glaze));
     e+=meltwater(p,v,warp*1.73,1.14-glossiness*.927,d)*grazing*(1.09+.732*glossiness)*thaw*(1.-smoothstep(12.,27.,d));
   }
   gloss=mix(13.,47.,paving);
   refl=.025+packed*.089+paving*(.32+.67*(1.-sat(dot(v,n))))*(.62+cl.r*.73);

 #elif defined(CUTOUT)
 if(kind==9||kind==21||kind==27){
   vec4 pin=texture2D(sprays,vUV);
   if(pin.a<.16)discard;
   float powder=smoothstep(.314,.648,min(pin.r,pin.b));
   vec3 tintPin=mix(pin.rgb*vec3(1.025,.946,.933),pin.rgb,powder);
   color*=tintPin*mix(1.474,1.151,powder)/max(.641,pin.a);
   leaf=1.;
   if(n.z<0.)n.z=-n.z;
   n=normalize(n+vec3(0.,0.,.28));
   refl=.021;
 }else if(kind==10){
   vec4 sign=texture2D(leaves,vUV);
   if(sign.a<.25)discard;
   color=sign.rgb;
   e=color*color*(vUV.y>.25&&vUV.y<.5&&vUV.x<.5?.91:.259);rough=.628;
 }
 if(kind==18){
   vec2 co=abs(vUV-.5)*2.;
   if(max(co.x,co.y)+.11*texture2D(frost,vUV*2.).r<.991)discard;
   e=vec3(.44,.271,.131);
 }

 #elif defined(ORNAMENT)
 if(kind==60){
   float radius=length(vCabPos.xy);
   float centre=1.-smoothstep(.006,.153,abs(vCabPos.z+.037));
   float fall=sat(dot(n,v));
   float flicker=.947+.041*sin(2.94*time+p.x)+.026*sin(7.7*time+p.y);
   e=mix(vec3(1.397,.426,.052),vec3(6.31,3.42,.836),centre*fall)*flicker;
   e+=vec3(.503,.245,.052)*texture2D(frost,vUV*2.7).r;
   if(radius>.066&&vCabPos.z>.3)e*=.4;
   color*=.318;rough=.23;
 }else if(kind==61){
   e=pow(color,vec3(2.27))*.688;
 }else if(kind==4||kind==12||kind==16||kind==26){
   vec3 tint=pow(color,vec3(2.65));
   float strength=kind==26?7.3:kind==12?4.7:kind==4?3.54:2.9;
   if(kind==4){
    tint+=vec3(.06,.069,.075);
    float dither=.89+.24*texture2D(frost,(p.xz+vec2(p.y,.1))*2.5).r;
    strength*=dither;
   }
   strength*=.905+.162*cos(p.z*9.34+p.x*2.5+time*2.236);
   if(kind==12||kind==26)strength*=1.+celebrating*1.61;
   if(kind==4)strength+=.25*sin(p.z*3.+p.y+time*6.3);
   e=strength*tint;
 }else if(kind==63){
   float printMark=paperPrint(vUV,color);
   color=mix(color,vec3(.864,.677,.413),printMark*.861);
   color*=.927+.13*texture2D(frost,vUV*5.61).r;
   metal=.52*printMark;
   env=.238+.323*printMark;
   rough=.612-.321*printMark;
 }else if(kind==22||kind==57){
   vec3 cloth=texture2D(frost,(p.xz+vec2(.416,.594)*p.y)*5.83).rgb;
   float rib=sin(438.*(p.x+p.z*.211+p.y*.392)+sin(p.z*91.));
   float silk=kind==57?1.:.28;
   vec2 slope;
   vec2 stitch=(vCabPos.xz+vCabPos.y*vec2(.457,.731));
   color=yarn(stitch,color,kind,slope);
   n=microNormal(n,stitch,slope,.391);
   float rim=pow(1.-sat(dot(v,n)),3.53);
   n=normalize(n+(cloth-.5)*.136);
   color*=.81+.244*cloth.r+.05*rib*(1.-smoothstep(.72,2.,d));
   color=mix(color,vec3(dot(color,vec3(.39,.46,.15))),.091);
   e+=vec3(.42,.285,.232)*silk*rim*.22;
   rough=.662-.217*silk;
   film=.006;
   env=.41;
 }else if(kind==6||kind==7||kind==13||kind==56){
   bool sphere=kind==6&&vUV.x< -9.;
   if(sphere){
    film=.117;rough=.074;env=.976;
   }else if(kind==6||kind==7){
    vec2 metaluv=(p.xy+vec2(.638,.827)*p.z);
    vec3 corrosion=texture2D(frost,metaluv*1.63).rgb;
    vec3 hairline=texture2D(heartwood,vec2(p.x*3.639+p.y*2.7,p.z*13.31)).rgb;
    vec4 aged=texture2D(aging,metaluv*1.911);
    float rim=(1.-smoothstep(.001,.019,toRim()))*(.558+.543*aged.a);
    float buff=smoothstep(.516,.943,.69*rim+aged.a*.64);
    float cut=smoothstep(.116,.477,aged.g);
    float oxide=smoothstep(.512,.921,corrosion.r*.613+hairline.r*.134+.311*aged.b+.353*aged.r)*(1.-.773*buff);
    color=mix(color,kind==6?vec3(.177,.306,.259):vec3(.376,.187,.063),oxide*.756);
    color=mix(color,kind==6?vec3(1.,.817,.494):vec3(.632,.61,.504),.416*buff+.227*cut);
    color*=.82+.272*corrosion.r+.101*hairline.r;
    n=normalize(n+(corrosion-.5)*.13+vec3(hairline.gb-.5,0.)*.078);
    env=kind==6?.901:.548;
    rough=clamp((kind==6?.261:.409)+oxide*.348+(.53-hairline.r)*.274-.11*buff+.064*cut,.147,.891);
    vec2 scratch=hammer(metaluv,aged.r,color,rough);
    n=microNormal(n,metaluv,scratch,.729);
   }else if(kind==56){
    env=.935;film=.118;rough=.127;
    color*=vec3(.71,.81,.912);
   }else rough=.211;
   gloss=kind==13?162.:94.;
   refl=kind==6?1.8:kind==13?2.54:.52;
   metal=kind==6?.815:kind==7?.501:0.;
   vec3 viewR=reflect(-v,n);
   e=pow(1.-sat(dot(n,v)),3.)*vec3(.14,.211,.32)*refl*(kind==13?.47:.19);
   if(sphere){
     int row=int(round(-vUV.x-10.));
     for(int i=0;i<9;i++){
       vec4 bead=texelFetch(bulbs,ivec2(i*2,row),0);
       vec3 ray=bead.xyz-p;
       float r2=dot(ray,ray);
       vec3 aim=ray*inversesqrt(max(.0001,r2));
       float gap=max(.0,1.-dot(viewR,aim));
       float lens=max(.0004,min(.015,.6*bead.w*bead.w/(r2+.002)));
       float aa=min(.041,.000047*pow(d/max(vUV.y,.02),1.32));
       float spread=lens+aa;
       float glint=exp(-gap/spread)*lens/spread;
       vec3 bulbTint=texelFetch(bulbs,ivec2(i*2+1,row),0).rgb;
       e+=bulbTint*bulbTint*glint*3.8*(.91+.091*sin(time*4.+bead.y));
     }
     e+=vec3(.135,.049,.022)*color*pow(1.-sat(dot(v,n)),1.9);
   }
   if(kind==56){
     float internal=pow(1.-sat(dot(v,n)),2.3);
     e+=vec3(.119,.202,.283)*internal+
       vec3(.24,.148,.061)*pow(max(.0,viewR.z),7.);
   }
   if(kind==13)e+=vec3(1.,.979,.862)*pow(max(0.,dot(viewR,normalize(vec3(.462,-.76,.46)))),43.)+.463*vec3(.61,.744,1.)*pow(max(0.,dot(viewR,normalize(vec3(-.68,-.52,.47)))),21.);
 }

 #elif defined(RESIDENT)
 if(kind==80||kind==81){
   vec3 fluff=texture2D(frost,vUV*vec2(4.41,1.129)).rgb;
   float halo=pow(1.-sat(dot(v,n)),3.31);
   float thread;
   if(kind==81){
      float slope=vUV.y*178.+abs(vUV.x)*14.31+fluff.g*3.674;
      vec3 filament=texture2D(frost,vec2(vUV.x*2.88,vUV.y*.136)).rgb;
      float barb=.5+.5*sin(slope);
      float torn=abs(vUV.x)+.31*smoothstep(.689,.971,filament.r);
      if(torn>.96&&barb<.48&&vUV.y>.48)discard;
      thread=.751+.232*filament.r+.131*fluff.r+.101*barb+.048*abs(vUV.x);
      float quill=(1.-smoothstep(.007,.063,abs(vUV.x)));
      thread+=quill*.139;
      if(vUV.y>1.5){
        float barb=vUV.x*32.+(vUV.y-2.)*(2.+vUV.x*1.39);
        float vane=.5+.5*sin(barb+1.314*fluff.r);
        float offset=smoothstep(.316,.968,abs(vUV.x))*.439;
        if(vUV.y-1.773+offset>.714*filament.r+.378*vane+.329)discard;
        thread=.761+.086*fluff.r+.193*filament.r+.194*vane;
      }
   }else{
      vec3 fine=texture2D(frost,vec2(17.191,.763)*vUV).rgb;
      thread=.724+.378*fine.r+.193*fluff.r+.036*sin(vUV.x*1378.+fluff.r*6.79);
   }
   color*=thread;
   n=normalize(n+(fluff-.5)*.216);
   rough=.82;refl=.021;
   e=color*vec3(.385,.402,.446)*(.214+.317*halo)+.041*halo*vec3(.89,.79,.64);
 }else if(kind==82){
   vec2 slope;
   vec2 st=vCabPos.xy+vCabPos.z*vec2(.293,.713);
   color=yarn(st*1.14,color,30,slope);
   n=microNormal(n,st,slope,.631);
   color*=.831+.34*texture2D(frost,st*7.26).r;
   float nap=pow(1.-sat(dot(v,n)),3.);
   e=color*vec3(.066,.081,.099)+nap*vec3(.071,.061,.064);
   refl=.018;
 }else if(kind==77){
   vec3 grain=texture2D(frost,vUV*vec2(4.32,.81)).rgb;
   vec2 locks=vUV+vec2(.0046,.011)*grain.gb;
   vec3 fur=texture2D(frost,locks*vec2(18.14,2.789)).rgb;
   float halo=pow(1.-sat(dot(v,n)),3.);
   color*=.769+.26*grain.r+.217*fur.r;
   n=normalize(n+(fur-.5)*.367);
   gloss=13.;refl=.021;
   e=color*vec3(.39,.412,.527)*(.178+.391*halo)+.093*halo*vec3(.89,.79,.64);
 }else if(kind==30||kind==33){
   vec3 cloth=texture2D(frost,vUV*13.11+p.yz*4.22).rgb;
   float knit=sin(579.*vUV.y+cos(263.*vUV.x)*1.73)*cos(303.*vUV.x);
   float thread=(1.-smoothstep(.59,3.83,d))*.048;
   vec2 slope;
   vec2 stitches=vCabPos.xz+vCabPos.y*vec2(.457,.731);
   color=yarn(stitches,color,kind,slope);
   n=microNormal(n,stitches,slope,.496);
   color*=.874+cloth.r*.26+thread*knit;
   n=normalize(n+(cloth-.5)*(kind==30?.506:.376));
   e=pow(1.-sat(dot(n,v)),3.)*vec3(.113,.143,.176)*.643*color+.034*color;
   refl=.025;
 }else if(kind==31||kind==32){
   vec3 subs=vec3(.234,.124,.092);
   e=color*color*subs*(.82+.31*n.z)+vec3(.089,.033,.014)*pow(1.-sat(dot(n,v)),2.);
   refl=.035;gloss=29.;
 }else if(kind==34){
   e=color*color*.373;refl=.08;
 }else if(kind==35){
   e=vec3(4.66,2.079,.404);
 }

 #else
 if(kind==19){
   vec3 grains=texture2D(frost,p.xy*1.613).rgb;
   vec3 flakes=texture2D(frost,p.xy*.52).rgb;
   float frostLine=smoothstep(.259,.821,(1.-vUV.y)*.71+.473*flakes.r+.223*(grains.r-.5));
   color*=.943+.512*(grains.r-.5);
   color=mix(color,vec3(.815,.901,.99),frostLine*.79);
   n=normalize(n+vec3(.139*(grains.gb-.5)+.391*(flakes.gb-.5),0.));
   vec3 cracks=texture2D(clearice,p.xy*.302+.009*(flakes.gb-.5)).rgb;
   float seam=smoothstep(.03,.54,cracks.r);
   float trapped=cracks.g*(.53+.47*grains.r);
   color=mix(color,vec3(.253,.506,.604),(.874-.461*cracks.b)*(1.-frostLine));
   color+=vec3(.424,.48,.532)*(.691*seam+.451*trapped)*(1.-.77*frostLine);
   e+=vec3(.093,.14,.178)*seam*(1.-frostLine);
   env=.823-.536*frostLine;film=.051;rough=.142+.323*frostLine+.104*seam;
 }else if(kind==2||kind==23||kind==14||kind==55){
   vec2 uv=vec2(p.x-.4*p.z,p.y+.51*p.z);
   vec3 micro=texture2D(frost,uv*1.59).rgb;
   float low=texture2D(frost,uv*.455).r;
   color*=.826+.214*low+.162*micro.r;
   n=normalize(n+vec3(micro.gb-.5,0.)*(kind==2?.59:1.75));
   refl=.08;rough=.873;
   #ifdef DRIFT
   if(vUV.x<.00074+.004*(micro.r-.5))discard;
   float trail=powderMark(p.xy,v,d,n);
   powder*=1.-.672*trail;
   occ*=.937-.36*trail+.061*smoothstep(0.,.057,vUV.x);
   #endif
   if(kind==23){
     vec2 sweep=vec2((p.x+p.y*.319)*.052,(p.y-p.x*.197)*.053)+vec2(.061,.009)*p.z;
     vec2 valley=texture2D(frost,sweep*.43).gb-.5;
     vec2 st=vec2(.16*p.x+.094*p.y+.036*p.z+.114*valley.x,.064*p.z+.021*p.y-.022*p.x);
     vec4 face=texture2D(shale,st+valley*.16);
     vec4 gulley=texture2D(frost,st*vec2(1.047,.298)+.117*(face.gb-.5));
     float edge=.19*face.r+.24*micro.r+.571*gulley.r;
     float ledge=smoothstep(.21,.661,.672*edge+.52*n.z-.177);
     float altitude=smoothstep(4.,19.,p.z);
     float snow=smoothstep(.48,.814,color.b+.204*edge-.143);
     vec3 dust=vec3(.861,.916,.985)*(1.02+.31*(edge-.49));
     color*=mix(.53,1.26,ledge)*(.876+.263*face.r);
     color=mix(color,dust,altitude*ledge*snow*.176);
     n=microNormal(n,st,face.gb-.5,.49+.47*(1.-snow));
     e+=vec3(.014,.028,.039)*altitude*(.243+.69*snow);
   }else if(kind==14||kind==55){
     float st=granite(p);
     vec2 q=vec2(p.x+.4*p.y,p.z+.41*p.y);
     float vein=texture2D(porphyry,q*.736).r;
     vec4 shell=texture2D(shale,q*1.691);
     color*=.82+.321*shell.r+.257*(shell.a-.53);
     n=microNormal(n,q,shell.gb-.5,.791);
     vec4 patina=texture2D(aging,q*.771);
     float cut=smoothstep(.261,.641,patina.r+.31*(low-.496));
     float chip=smoothstep(.228,.741,patina.r+.36*patina.b)*(1.-smoothstep(.001,.033,toRim()));
     color*=mix(.638,1.416,smoothstep(.327,.644,st))*(.787+.423*vein);
     color*=1.-cut*.218-chip*.331;
     n=microNormal(n,q,(texture2D(porphyry,q*1.47).gb-.5)*.371+(micro.gb-.5)*.622,.416+.564*chip);
     float dust=smoothstep(.794,.926,n.z+.119*(st-.53))*smoothstep(.302,.572,low+.312*(micro.r-.5));
     if(kind==55)color=mix(color,vec3(.85,.892,.973),dust*.873);
     rough=.744;env=.187;
     if(kind==14){
       float splash=1.-smoothstep(-.554,-.353,p.z+.127*(st-.53));
       float stratum=.381*p.y+.121*p.x+1.791*p.z+.316*(low-.54);
       float seam=sin(9.727*stratum+1.641*st)+.409*sin(24.4*stratum+1.57*micro.r);
       color*=.894+.156*seam;
       color+=vec3(.237,.216,.204)*smoothstep(1.034,1.299,seam)*st;
       color=mix(color,vec3(.743,.797,.878),.68*dust);
       color*=1.-splash*.358;
       rough-=splash*.521;env+=.646*splash;
       film=.038*splash;
     }
   }
 }else if(kind==1||kind==28||kind==29||kind==11||kind==54||kind==59){
   vec2 uv=vUV;
   if(kind==11){
    uv=vUV.yx*vec2(4.,12.);
    vec3 pigment=texture2D(larch,uv).rgb;
    color*=.408+.937*pigment.r;
    n=microNormal(n,uv,pigment.gb-.5,.726);
    refl=.032;
   }else{
    vec4 wood=texture2D(heartwood,uv*vec2(.81,.928));
    vec4 fiber=texture2D(heartwood,uv*vec2(2.93,2.38)+.148);
    vec2 climateUV=vec2(.156*p.x+.141*p.y,p.z*.211);
    float stain=texture2D(frost,climateUV).r;
    float erosion=texture2D(frost,climateUV*4.141).r;
    float coat=kind==29?.87:kind==54?.71:.309;
    float baseMark=(1.-smoothstep(.123,.847,p.z))*(.419+stain)*smoothstep(.29,.613,erosion);
    float exposed=smoothstep(.581,1.,wood.a*.74+fiber.a*.18+.82*(erosion-.433)+.26*baseMark);
    vec4 wear=texture2D(aging,uv*vec2(1.37,1.13));
    vec4 coarse=texture2D(aging,climateUV*2.489);
    float edgeDistance=toRim();
    float rim=(1.-smoothstep(.0011,.024,edgeDistance))*(1.-smoothstep(8.,13.,d));
    float abrasion=smoothstep(.228,.966,wear.r*.773+.672*coarse.r+.722*rim+.262*(wear.b-.373));
    float scratch=smoothstep(.118,.346,wear.g)*(1.-smoothstep(4.,8.,d));
    float wetFoot=(1.-smoothstep(.079,.731,p.z+.216*(coarse.a-.726)))*(.311+.689*wear.a);
    float silvered=smoothstep(.566,.957,coarse.b*.99+wear.r*.31+.116*coarse.r);
    float peel=smoothstep(.412,.827,abrasion+.37*wood.a+.113*wear.b);
    exposed=max(exposed,peel);
    float check=1.-smoothstep(.161,.369,wood.r);
    float grain=(.311+.904*wood.r+.263*fiber.r)*(.763+.446*stain);
    grain*=1.-.286*check;
    if(kind==59){
     float r=length((uv-.5)*vec2(.864,1.))+.024*(wood.r-.53);
     grain*=.926+.131*sin(218.*r+2.51*erosion);
    }
    float grey=dot(color,vec3(.31,.52,.17));
    color=mix(color,vec3(grey)*vec3(1.09,.98,.90),.116+baseMark*.191);
    vec3 bare=mix(vec3(.329,.221,.142),vec3(.711,.528,.331),clamp(wood.r*.93+.27*stain,.0,1.));
    color=mix(color,bare,exposed*(.391+.461*coat));
    color*=mix(grain,.716+.284*grain,kind==29?.827:.0);
    color*=.97-.369*baseMark;
    float rubbed=smoothstep(.617,.799,wood.r)*smoothstep(.346,.652,erosion);
    color=mix(color,bare,.173*rubbed*coat);
    color=mix(color,vec3(.734,.565,.363)*(.687+.67*wood.r),.373*scratch+.147*abrasion);
    color=mix(color,vec3(.598,.582,.531)*(.56+.719*wood.r),silvered*.472);
    color*=1.-.239*wetFoot-.156*abrasion+.141*rim*(1.-peel)-.164*scratch*wear.r;
    vec2 stress=vec2(dFdx(abrasion),dFdy(abrasion));
    n=microNormal(n,uv,(wood.gb-.5)*1.336+(fiber.gb-.5)*.606,(1.301-.619*coat));
    n=microNormal(n,uv,stress,.186);
    rough=clamp(.723-.305*coat+.203*(.63-wood.r)+.227*exposed-.235*wetFoot+.125*(wear.b-.511)-.061*scratch,.219,.887);
    film+=.026*wetFoot;
    env=.37+.354*coat;
    film+=.012*(1.-exposed)*coat;
    refl=kind==28?.184:.061;
    if(kind==28){
     if(sleet.y>.5){
       float edge=abs(p.x)>10.?abs(p.x-17.)/1.47:abs(p.x)/2.15;
       vec2 xy=p.xy;
       float top=smoothstep(.484,.925,vNormalW.z);
       vec3 mist=texture2D(frost,xy*vec2(.191,.116)+.37).rgb;
       vec3 crystal=texture2D(frost,xy*.69+.71).rgb;
       vec3 crystal2=texture2D(frost,xy*3.23).rgb;
       vec3 fleck=texture2D(frost,xy*11.74+.11).rgb;
       float stepSize=p.x>10.?10.8/45.:10.5/44.;
       float row=(p.y+9.2)/stepSize+(p.x>10.?.5:.0);
       float join=abs(fract(row)-.5);
       float ridge=smoothstep(.383,.498,join);
       float saw=hash(vec2(floor(row),716.));
       float growth=sleet.x;
       float charge=(mist.r-.515)*1.48+(crystal.r-.524)*1.36+(crystal2.r-.514)*1.141+(fleck.r-.564)*.526;
       float toe=powderMark(xy,v,d,n);
       float bank=smoothstep(.199,.957,edge);
       float winter=charge+bank*.788+ridge*.133+growth*.505+.121*saw-.062;
       float cover=smoothstep(.561,.884,winter);
       cover*=1.-toe*(.427+.261*smoothstep(.428,.743,fleck.r));
       float snow=top*cover;powder=snow;
       float grain=(wood.r-.53)*.555+(fiber.r-.55)*.327;
       vec3 knots=texture2D(heartwood,vec2(.577*p.x+12.*saw,fract(row)*.146+.739*saw)).rgb;
       float frostbits=smoothstep(.625,.772,fleck.r*.97+crystal2.r*.181-.058);
       float dust=(.031+growth*.171)*(.569+1.54*frostbits);
       float moisture=(.44*stain+.58*mist.r+.451*crystal.r+grain*.37+.067*saw);
       float damp=smoothstep(.611,.914,moisture);
       color*=.793+.31*knots.r+.121*grain+.077*saw-.114*ridge;
       color*=1.-.361*top*damp;
       color=mix(color,vec3(.659,.717,.765),dust*top*(.31+.93*bank)*(1.-toe));
       vec3 tint=vec3(.861,.899,.964)*(.837+.179*crystal2.r+.091*mist.r+.072*(fleck.r-.5));
       color=mix(color,tint,snow);
       occ*=1.-.062*bank;
       occ*=1.-.259*toe*top;
       occ*=1.-.201*top*(1.-cover)*smoothstep(.448,.654,winter)*(1.-toe);
       vec2 slope=(crystal.gb-.5)*.695+(crystal2.gb-.5)*.463+(fleck.gb-.5)*.246;
       vec2 ripple=(knots.gb-.5)*vec2(.677,.442)+.109*(crystal.gb-.5)+.284*(wood.gb-.5)+vec2(.001,(saw-.5)*.021);
       n=normalize(n+vec3(mix(ripple,slope,snow),0.)*top);
       n=normalize(mix(n,normalize(vNormalW),top*damp*(1.-snow)*.529));
       wet=top*(.37+.63*damp)*(1.-snow)*(1.-toe*.653);
       gloss=58.;refl=.095+.204*fifth(1.-sat(dot(v,n)));
       rough=mix(mix(.436,.212,wet),.858,snow);
       env=(.508+.216*wet)*(1.-snow);
       film=.018*wet;
       float fres=.039+.376*fifth(1.-sat(dot(v,n)));
       float gain=(.493+1.234*damp)*(.86+.244*saw);
       e+=meltwater(p,v,ripple*1.76,.99-.834*damp,d)*fres*wet*gain*(1.-smoothstep(11.,25.,d));
     }else{
     float edge=abs(p.x)>10.?smoothstep(.68,1.44,abs(p.x-17.)):smoothstep(1.21,2.013,abs(p.x));
     float snow=smoothstep(.604,.937,edge*.716+stain*.55+.423*texture2D(frost,p.xy*.57).r-.198)*smoothstep(.42,.91,n.z);
     color=mix(color,vec3(.903,.926,.98),snow);
     wet=smoothstep(.232,.722,stain*.77+erosion*.43)*(1.-snow);
     color*=1.-.143*wet;
     rough=mix(.49-.149*wet,.812,snow);
     env=(.489+.286*wet)*(1.-snow);
     film=.014*wet;gloss=58.;refl=.108+.23*pow(1.-sat(dot(v,n)),2.);
     }
    }
   }
 }
 if(kind==17){
   e=color*color*(.383+bakery*.22);
 }

 #endif
 if(powder>.025&&d<19.&&grade>0){
    // Wind ribs and a second population of fine grains scatter on different scales.
    vec2 p0=p.xy+p.z*vec2(.339,.684);
    vec2 field=mat2(.851,-.525,.525,.851)*p0;
    vec4 snowFlow=texture2D(frost,field*vec2(.294,1.371));
    vec4 crust=texture2D(shale,p0*1.336+.046*snowFlow.gb);
    vec4 freshDust=texture2D(frost,p0*8.17);
    float r=powder*(1.-smoothstep(8.,19.,d));
    float layer=smoothstep(.317,.738,.57*snowFlow.r+.42*crust.r+.063*crust.a);
    float drape=r*smoothstep(-.332,.68,n.z);
    color=mix(color,color*mix(vec3(.84,.898,.944),vec3(1.11,1.097,1.048),layer),drape);
    color*=1.+drape*(freshDust.r-.5)*.216;
    vec2 fluctuation=.367*(crust.gb-.5)+.46*(snowFlow.gb-.5)+.513*(freshDust.gb-.5);
    n=microNormal(n,p0,fluctuation,.673*r);
    rough=mix(rough,.824+.11*freshDust.r,r);
 }
 float nd=max(0.,dot(n,sunlight));
 bool hasLight=vSun.x>.00001&&(kind==8||dot(vNormalW,vNormalW)>.999976);
 vec3 pen=hasLight?texture2D(penumbra,vSun).rgb:vec3(1.);
 float sh=kind==23?1.:(hasLight?pen.b:sunlightAt(p+n*.025,nd));
 if(p.z<5.4&&d<44.&&kind!=23){
   float shadow=movingShadow(p,n,nd)*(1.-smoothstep(33.,44.,d));
   sh*=1.-.91*shadow;
   if(kind==2||kind==8)occ*=1.-.153*shadow*polar.y;
 }
 float skyVisibility=.181+.819*pow(max(pen.r,.01),1.69);
 float tungsten=.096+.904*pen.g;
 if(kind==8)skyVisibility=mix(1.,skyVisibility,.84);
 vec3 light=am*(.51+.468*n.z+.078*n.y)*(.733+.267*sh);
 light+=vec3(.398,.578,.894)*sh*(nd+.163)*polar.y;
 light+=vec3(.001,.043,.039)*polar.x*(.47+.53*n.z);
 light+=vec3(.065,.065,.09)*(1.-max(0.,n.z));
 light=mix(light,light*vec3(.84,.864,.912)+vec3(.058,.071,.089)*(.78+.36*n.z),weatherField.y);
 if(dawn>.0001){
   float upward=.5+.5*n.z;
   vec3 hemisphere=mix(vec3(.352,.221,.199),vec3(.336,.467,.804),upward);
   vec3 diffuse=hemisphere*(.743+.257*sh)*(.797+.17*n.y);
   float transmitted=leaf*.279*max(0.,-dot(n,sunlight));
   diffuse+=vec3(2.181,1.049,.498)*sh*(nd+.071+transmitted);
   light=mix(light,diffuse,dawn);
 }
 light*=skyVisibility;
 if(kind==2||kind==8){light+=vec3(.067,.080,.109)*(.713+.287*n.z)*skyVisibility;}
 if((kind==8||kind==2||kind==28||kind==55||kind==19)&&p.z<2.1){
   vec4 bounce=texture2D(alpenglow,p.xy/72.+.5);
   float height=(1.-smoothstep(.43,2.1,p.z));
   vec3 indirect=bounce.rgb*bounce.rgb;
   float candle=.965+.042*sin(time*4.4+p.x)+.038*sin(time*2.9+p.y);
   float plane=max(.0,.42+.58*n.z);
   light+=min(indirect*2.714,vec3(.71,.397,.291))*height*plane;
   light+=vec3(1.,.473,.169)*1.12*candle*bounce.a*height*plane*(.68+.32*pen.r);
 }
 vec3 baseLinear=pow(max(color,vec3(0.)),vec3(2.17));
 vec3 f0=mix(vec3(.029+film),max(baseLinear,vec3(.061)),metal);
 vec3 highlight=vec3(0.);
 if(d<79.&&kind!=23){
  vec3 bulb=locallight(p,n,v,rough,f0,leaf,highlight);
  light+=bulb*tungsten*(.38+.62*pen.r);
  light+=vec3(1.,.51,.277)*min(bulb.r,.91)*(.149+.137*(1.-pen.g))*skyVisibility;
  highlight*=tungsten;
  if(postPulse>.262&&postPulse<.67){
   float glow=sin(3.14159*(postPulse-.262)/.408);
   vec3 slot=p-vec3(6.75,1.38,1.32);
   light+=glow*vec3(1.,.51,.125)/(1.+dot(slot,slot)*6.84);
  }
 }
 // A parabolic reflector and light escaping through the coach windows.
 if(d<36. && abs(p.z-1.-northbound[2].z)<5.5 && distance(northbound[2].xy,p.xy)<16.){
    vec3 axial=p-beacon.xyz;
    float radial=dot(axial,axial);
    if(radial<111.){
       vec3 axis=normalize(vec3(cos(beacon.w),sin(beacon.w),-.209));
       float r=inversesqrt(max(radial,.004));
       float plume=smoothstep(.796,.941,dot(axis,axial)*r);
       plume*=.421+1.12*smoothstep(.938,.991,dot(axis,axial)*r);
       vec3 intensity=vec3(1.,.634,.263)*plume*22.2*(1.-smoothstep(42.,111.,radial))/(.96+radial);
       light+=intensity*(.139+.861*max(0.,dot(n,-axial*r)));
       highlight+=intensity*microfacet(n,v,-axial*r,f0,rough*rough*rough*rough+.037);
    }
    for(int i=0;i<5;i++){
       vec4 car=northbound[i];
       vec3 delta=p-car.xyz;
       if(dot(delta,delta)>27.)continue;
       vec2 along=vec2(cos(car.w),sin(car.w));
       float u=dot(delta.xy,along),w=dot(delta.xy,vec2(-along.y,along.x));
       if((kind==1||kind==2||kind==7||kind==8)&&delta.z<.165){
          vec2 off=max(vec2(0.),abs(vec2(u,w))-vec2(i==1?.76:1.168,.371));
          occ*=1.-.72*exp(-dot(off,off)*4.41-.804*delta.z*delta.z);
       }
       if(i==1 || i==3)continue;
       vec3 lamp=vec3(along*clamp(u,i==0?-1.03:-.93,i==0?-.852:.93),1.84)-delta;
       float r2=dot(lamp,lamp);
       if(r2>19.)continue;
       vec3 toLamp=lamp*inversesqrt(max(r2,.002));
       float screen=(.84+.16*abs(w))*(1.-smoothstep(2.07,2.41,delta.z));
       vec3 glow=vec3(1.,.447,.101)*screen*(1.-smoothstep(7.,19.,r2))*(i==2?1.417:1.263)/(.592+r2);
       light+=glow*(.267+.733*max(0.,dot(toLamp,n)));
       highlight+=glow*microfacet(n,v,toLamp,f0,rough*rough*rough*rough+.056);
    }
 }
 if(d<31.&&p.z<3.12){
   vec3 head=p-headlamp.xyz;
   if(dot(head,head)<8.6){
    vec3 beam=vec3(cos(headlamp.w),sin(headlamp.w),-.226);
    float along=dot(head,beam);
    float cosTheta=along*inversesqrt(max(.0001,dot(head,head)));
    float broad=smoothstep(.854,1.016,cosTheta);
    float power=broad*(1.-smoothstep(.97,2.411,along))/(.29+dot(head,head));
    light+=vec3(1.,.592,.179)*power*1.122;
   }
   for(int i=0;i<8;i++){
    vec4 g=portals[i],entry=latches[i];
    vec2 shift=p.xy-g.xy;
    if(entry.x<.006||dot(shift,shift)>19.)continue;
    float f=dot(shift,vec2(g.w,-g.z)),across=dot(shift,g.zw);
    if(f<-.24)continue;
    float halfWidth=entry.y*(.518+.212*f);
    float openSide=(entry.x*2.-1.)*halfWidth;
    float blur=.044+.121*f;
    float cut=smoothstep(-openSide-blur,-openSide+blur,across)*(1.-smoothstep(halfWidth-blur,halfWidth+blur,across));
    float throwLight=entry.x*(1.-smoothstep(.84,3.54,f))*cut;
    float reveal=exp(-dot(shift,shift)*1.21)*entry.x;
    light+=vec3(1.,.382,.069)*(throwLight*(2.371+.069*sin(time*6.28))*max(.0,n.z)+reveal*1.14);
   }
 }
 #ifdef FLAGSTONE
 for(int i=0;i<2;++i){
   vec3 q=p-visitors[i].xyz;
   float gap=visitors[i].w;
   float spread=1.+gap*3.;
   float shape=dot(q,q);
   occ*=1.-.674*exp(-(i==0?31.:54.)*shape/spread)/spread;
 }
 #endif
 #if defined(FLAGSTONE) || defined(WOODWORK)
 if(p.x>6.&&p.z<.91)for(int j=0;j<2;++j){
    vec4 r=herdPosition[j];
    vec3 dp=p-r.xyz;
    if(dot(dp,dp)>3.)continue;
    vec2 side=vec2(cos(r.w),sin(r.w));
    vec2 local=vec2(dot(dp.xy,side),dot(dp.xy,vec2(-side.y,side.x)));
    float k=j==0?1.:2.19;
    occ*=1.-.41*exp(-k*(7.1*local.x*local.x+2.7*local.y*local.y+5.*dp.z*dp.z));
    for(int l=0;l<4;l++){
       vec4 foot=hooves[4*j+l];
       vec3 h=p-foot.xyz;
       float a=dot(h,h)*k;
       occ*=1.-(.56*exp(-a*86.)+.36*exp(-a*309.))*(1.-foot.w*.91);
    }
 }
 #endif
 #ifdef FLAGSTONE
 if(p.z<.49&&distance(p.xy,vec2(1.68,6.38))<4.2){
   float baseContact=abs(distance(p.xy,vec2(1.68,6.38))-3.01);
   occ*=.56+.44*smoothstep(.154,.307,baseContact);
   for(int i=0;i<4;i++){
     vec4 car=carriage[i];
     vec2 q=p.xy-car.xy;
     vec2 dir=vec2(cos(car.w),sin(car.w));
     float l=dot(q,dir);
     float j=dot(q,vec2(-dir.y,dir.x));
     occ*=1.-.52*exp(-7.75*l*l-23.*j*j);
   }
 }
 #endif
 vec3 delta=lantern-p;
 float dl=dot(delta,delta);
 if(dl<7.84&&kind!=35){
  vec3 toL=delta*inversesqrt(max(dl,.0001));
  float k=1.-dl/7.84;
  float visibilityWick=lanternVisibility(p,n,toL,sqrt(dl));
  vec3 lume=vec3(1.,.442,.114)*k*k*(1.008+.067*sin(time*4.96)+.047*cos(time*7.26))/(.143+dl);
  lume*=visibilityWick;
  if(kind==8||kind==2)occ*=1.-.199*(1.-visibilityWick)*k;
  light+=lume*(.127+.83*max(0.,dot(n,toL)));
  highlight+=lume*microfacet(n,v,toL,f0,rough*rough*rough*rough+.022);
 }
 if(walkLight.w>0.){
   vec3 path=walkLight.xyz-p;
   float gap=dot(path,path);
   if(gap<28.09){
     float reach=sqrt(max(.0001,gap));
     vec3 toLamp=path/reach;
     float facing=dot(-toLamp,beam);
     float hood=smoothstep(-.032,.502,facing);
     float shade=mix(.135,1.,hood)*travellingShadow(p,n,toLamp,reach);
     float influence=1.-gap/28.09;
     float intensity=walkLight.w*influence*influence/(gap+.362);
     float above=smoothstep(-.82,.05,toLamp.z);
     vec3 honey=vec3(1.,.405,.098)*(3.522-1.727*dawn)*intensity*shade*(.156+.844*above);
     light+=honey*(.099+.927*sat(dot(n,toLamp)));
     highlight+=honey*microfacet(n,v,toLamp,f0,rough*rough*rough*rough+.018);
     if(powder>.03){
       vec2 grid=p.xy*73.9+p.z*vec2(13.71,21.32);
       float crystal=hash(floor(grid));
       float edge=length(fract(grid)-.5);
       float twinkle=sat(1.-16.*abs(crystal-sat(dot(v,toLamp))));
       highlight+=honey*powder*twinkle*(1.-smoothstep(.022,.151,edge))*.831;
     }
   }
 }
 if(kind>=30&&kind<35){
  float key=.244+.402*max(0.,dot(n,normalize(vec3(.64,-.84,.5))));
  light+=vec3(.876,.798,.718)*key;
 }
 float a2=rough*rough;a2*=a2;
 highlight+=sh*polar.y*mix(vec3(.442,.581,.839),vec3(3.43,1.834,.746),dawn)*microfacet(n,v,sunlight,f0,a2+.007);
 if(env>.001){
   float nv=sat(dot(v,n));
   vec3 gain=f0+(max(vec3(1.-rough*.79),f0)-f0)*fifth(1.-nv);
   vec3 lighting=incident(n,v,rough);
   lighting+=dawn*vec3(.371,.316,.291)*(.53+.45*reflect(-v,n).z);
   highlight+=gain*env*skyVisibility*min(vec3(2.841),lighting)*(1.14+.5*metal);
 }
 vec3 lit=baseLinear*light*occ*(1.-.604*metal)+highlight*mix(occ,1.,.28)+e;
 if(powder>.03&&d<14.){
  // Crystals occupy fixed points in the snow. Only the half-vector changes with the observer.
  vec2 ground=p.xy+p.z*vec2(.371,.811);
  float nearWeight=powder*(1.-smoothstep(5.,14.,d));
  float rim=1.-sat(dot(v,n));
  float wrap=sat(dot(-v,sunlight)*.58+.46);
  vec3 air=vec3(.039,.071,.124)*skyVisibility*(.41+.59*sh);
  lit+=air*nearWeight*(.121+rim*rim*.581+pow(wrap,4.)*.767);
  if(grade>0){
    vec2 cell=ground*62.1;
    vec2 other=ground*34.7+vec2(.66,.32);
    for(int k=0;k<2;k++){
      vec2 st=k==0?cell:other;
      vec2 tile=floor(st);
      float seed=hash(tile);
      vec2 jitter=vec2(hash(tile+.583),hash(tile-.183));
      vec2 uv=fract(st)-.5-(jitter-.5)*.72;
      float area=clamp(length(fwidth(st)),.005,.61);
      float dotSize=.033+.663*area;
      float grain=exp(-dot(uv,uv)/(dotSize*dotSize))*.082/max(.082,dotSize);
      vec3 crystal=normalize(n+vec3(jitter-.5,.0)*1.13);
      vec3 beam=reflect(-v,crystal);
      float moon=pow(sat(dot(beam,sunlight)),38.);
      float spark=pow(sat(dot(beam,normalize(vec3(cos(seed*39.),sin(seed*39.),.773)))),39.);
      vec3 glint=mix(vec3(.644,.81,1.),vec3(2.177,1.511,.624),dawn)*moon*(.31+1.31*sh)+min(vec3(1.81),light)*spark;
      lit+=glint*grain*nearWeight*smoothstep(.534,.858,seed);
    }
  }
 }
 if(kind==8||kind==2){
    for(int i=0;i<2;i++){
      vec3 separation=p-visitors[i].xyz;
      float air=visitors[i].w;
      float lens=i==0?22.:34.;
      lit*=1.-.44*exp(-lens*dot(separation,separation)/(1.+air*4.))/(1.+air*3.4);
    }
 }
 gl_FragColor=vec4(fog(lit,p,d),1.);

#endif
}
