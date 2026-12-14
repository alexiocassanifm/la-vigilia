varying vec3 dir;
uniform float time,dawn;
uniform vec4 polar;
uniform int grade;
uniform sampler2D frost;
uniform float celebrating,pageant;
uniform vec4 weatherField;
const float tau=6.28318530718;
float H(vec2 p){
 vec3 p3=fract(vec3(p.xyx)*.1031);
 p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
float noise(vec2 p){return texture2D(frost,p).r;}
float stars(vec2 p,float scale,float density){
 vec2 a=p*scale;
 vec2 i=floor(a);float h=H(i);
 vec2 center=vec2(H(i+23.),H(i-11.))*.66+.17;
 float f=length(fract(a)-center);
 float w=min(.62,length(fwidth(a))*.274+.013);
 float peak=exp(-f*f/max(.001,w*w*1.35));
 return peak*smoothstep(density,1.,h)*min(1.0,.046/w);
}
float cirrus(vec2 p){
 // Three wind layers. The inversion keeps the horizon denser than the zenith.
 vec2 q=vec2(p.x*.735,p.y);
 vec2 v=texture2D(frost,q*.261).gb-.5;
 float a=noise(q*.183+v*.046);
 float b=noise(q*.428-v*.078);
 float c=noise(q*1.038);
 float d=noise(q*2.351);
 return .537*a+.267*b+.147*c+.082*d;
}
float mare(vec2 q,vec2 p,vec2 r){
 vec2 d=(q-p)/r;
 return 1.-smoothstep(.616,1.19,dot(d,d));
}
float pits(vec2 p,float scale){
 vec2 uv=p*scale;
 vec2 id=floor(uv);
 float a=H(id);
 vec2 center=vec2(H(id+23.),H(id-13.))*.38+.31;
 vec2 q=(fract(uv)-center)*(.87+1.66*H(id+17.));
 float d=length(q);
 float limb=(1.-smoothstep(.189,.223,d))*smoothstep(.138,.172,d);
 float slope=(1.-smoothstep(.166,.233,d))*dot(q,vec2(.97,-.38));
 return (limb*.278+slope*1.912-(1.-smoothstep(.122,.169,d))*.155)*smoothstep(.311,.634,a);
}
vec3 moonlight(vec3 ray,vec3 moon,float d,float antialias){
 vec3 axis=normalize(cross(moon,vec3(0.,0.,1.)));
 vec3 vert=normalize(cross(axis,moon));
 float radius=mix(.0185,.0327,pageant);
 if(d>radius+antialias*1.14)return vec3(0.);
 vec2 q=vec2(dot(ray,axis),dot(ray,vert))/radius;
 float edge=sqrt(max(0.,1.-dot(q,q)));
 vec3 n=vec3(q,edge);
 float nd=clamp(dot(n,normalize(vec3(-.406,.173,.914))),.0,1.);
 vec3 gran=texture2D(frost,q*.493).rgb;
 vec2 fault=vec2(noise(q*.259+1.796),noise(q*.279-1.719))-.5;
 vec2 uv=q+.312*(gran.gb-.5)+fault*.393*pageant;
 float basalt=mare(uv,vec2(-.42,.253),vec2(.373,.432))+mare(uv,vec2(-.029,.412),vec2(.207,.183));
 basalt+=mare(uv,vec2(.211,.136),vec2(.246,.195))+mare(uv,vec2(.593,.337),vec2(.146,.125));
 basalt+=mare(uv,vec2(.492,-.114),vec2(.189,.223))+mare(uv,vec2(-.294,-.212),vec2(.194,.127));
 float surface=(.745+.47*gran.r+.167*(noise(q*1.812)-.49))*(1.-.399*clamp(basalt,.0,1.));
 if(pageant>.01){
    vec2 arc=q*(1.+.129*(1.-edge));
    float highlands=.57*pits(arc,4.87)+.46*pits(arc+.927,12.12)+.391*pits(arc,23.5);
    float rock=noise(q*.75)-.5;
    float soil=1.-.343*smoothstep(.15,.83,basalt-1.16*rock);
    float detail=.94+1.279*highlands+.318*rock+.429*(gran.b-.5);
    vec2 delta=uv-vec2(-.091,-.61);
    float rho=length(delta);
    float phi=atan(delta.y,delta.x);
    float spray=.164*pow(.5+.5*cos(phi*31.+9.*sin(phi*21.)),5.4)/(1.+5.83*rho);
    float bowl=.354*exp(-746.*rho*rho)-.198*exp(-2641.*rho*rho);
    surface*=mix(1.,soil*max(.31,detail+spray+bowl),pageant);
 }
 float scatter=.27+.71*pow(nd,.436);
 float visible=1.-smoothstep(radius-antialias,radius+antialias,d);
 return mix(vec3(2.17,2.073,1.967),vec3(2.087,1.928,1.741),pageant)*scatter*surface*visible;
}
// A stack of tilted auroral curtains. Each ribbon is integrated from its
// lower green edge towards the broad violet emission at higher altitudes.
vec3 curtain(vec3 ray,float azimuth){
 if(polar.x<.001||ray.z<.085)return vec3(0.);
 float elev=asin(max(.0,min(.9999,ray.z)));
 float t=time*.039;
 float drift=.23*sin(.731*t+1.46);
 float angle=azimuth+.18*cos(t*.728)+drift;
 float yaw=angle+elev*.183*sin(azimuth*2.+t);
 vec2 base=vec2(sin(yaw),cos(yaw));
 float f=noise(base*.544+vec2(.085*t,.1));
 float r=noise(base*1.468+vec2(-.063*t,.24));
 float bank=.479+.142*sin(angle*3.0-1.621+t*.381)+.095*cos(angle*5.0+1.3-.42*t);
 bank+=.124*(f-.5)+.071*(r-.5);
 float energy=mix(.517,1.193,smoothstep(.316,.709,noise(base*.704+.128*t)));
 float fan=cos(azimuth-.19);
 float night=.43+.57*smoothstep(-.96,.68,fan);
 float cutoff=smoothstep(.096,.333,elev)*(1.-smoothstep(1.121,1.512,elev));
 vec3 total=vec3(0.);
 float pin=sin(yaw*8.+t*.831+2.9*sin(3.*yaw-t*.61));
 float fold=sin(yaw*16.-t*.846+1.94*pin+2.*sin(yaw*3.+t*.771));
 float seam=.015*pin+.013*fold;
 float count=grade==0?4.:9.;
 for(int i=0;i<9;i++){
   float k=float(i);
   if(k>=count)break;
   float u=(k+.5)/count;
   float origin=bank+.128*(u-.5)+seam+.041*sin(6.*angle+3.831*u+.64*t);
   float h=elev-origin;
   float lean=-h*.171+.011*(u-.5)+.002*fold+.086*t;
   vec2 magnetic=vec2(sin(yaw+lean),cos(yaw+lean));
   vec2 axis=magnetic*vec2(4.726,3.713);
   float rib=noise(axis+vec2(.02*t,1.711*u*.082));
   float streak=noise(axis*2.479+vec2(.035*t,.026*t));
   float strands=pow(max(.097,1.+2.71*(rib-.5)+1.27*(streak-.5)),1.64);
   float low=smoothstep(-.033,.013,h);
   float high=exp(-max(.0,h)*(6.836+3.*u));
   float curl=exp(-abs(h)*35.2);
   float weight=low*high*(.46+.76*strands)+.64*curl;
   vec3 tint=mix(vec3(.026,.514,.278),vec3(.034,.401,.371),smoothstep(.0,.13,h));
   tint=mix(tint,vec3(.236,.079,.422),smoothstep(.098,.328,h));
   total+=tint*weight*(.92+.19*cos(2.6*pin+3.*u))/count;
 }
 float outer=elev-(bank+.112+.064*sin(4.*yaw+t*.61)+.024*pin);
 float highGlow=exp(-abs(outer)*mix(29.,9.,step(0.,outer)));
 float body=exp(-abs(elev-bank-.091)*5.166);
 total+=vec3(.087,.132,.217)*highGlow*(.452+.59*r);
 total+=vec3(.019,.053,.077)*body;
 return total*(night*energy*polar.x*cutoff);
}
// A cool upper sky and a warm forward lobe scatter behind two sheets of
// wind-sheared ice. Gradients along the light direction pick out their rims.
float cloudSheet(vec2 p){
 vec2 distortion=texture2D(frost,p*.132).gb-.5;
 float mass=noise(p*.109+distortion*.024);
 p+=distortion*.107;
 float run=noise(p*vec2(.297,.461)+.135);
 float breakup=noise(p*vec2(.713,1.947)+distortion*.261);
 float wisps=noise(p*vec2(1.411,4.173));
 return .409*mass+.317*run+.19*breakup+.084*wisps;
}
vec3 firstLight(vec3 ray,vec3 sun,float angle,float pixel,float t){
 float h=max(.0,ray.z);
 float k=exp(-angle*3.976);
 float lobe=exp(-angle*8.637);
 float grazing=exp(-h*3.245);
 float rim=exp(-pow(abs(h-.157)*5.22,2.));
 vec3 base=mix(vec3(.037,.129,.367),vec3(.417,.497,.766),exp(-h*3.47));
 base+=rim*vec3(.929,.255,.039)+grazing*vec3(.36,.148,.037);
 base+=vec3(2.19,.873,.094)*k+vec3(1.923,1.064,.053)*lobe;
 base+=vec3(.427,.064,.023)*pow(max(dot(ray,sun),0.),4.34);
 vec2 p=ray.xy/max(.103,h+.127);
 p=mat2(.844,.536,-.536,.844)*p;
 p+=vec2(.032,-.011)*t;
 float scattered=cirrus(p*vec2(.577,1.558)+.113);
 float veil=smoothstep(.484,.71,scattered)*(.44+.54*grazing);
 vec3 iridescence=vec3(.866,.477,.364)+vec3(2.611,1.273,.213)*k;
 base=mix(base,iridescence+base*.452,veil*.761);
 vec2 bank=p*vec2(1.043,1.464)+vec2(.831,.399);
 vec2 direction=normalize(vec2(-.121,.938)-p+vec2(.0001));
 float mass=cloudSheet(bank);
 float opacity=smoothstep(.448,.627,mass)*smoothstep(.017,.147,h)*(1.-smoothstep(.588,.969,h));
 opacity*=1.-.713*k;
 float distant=cloudSheet(bank+direction*.187+.002);
 float border=smoothstep(-.046,.151,mass-distant);
 float glisten=smoothstep(.134,.587,h);
 float glow=pow(max(0.,dot(ray,sun)),3.);
 vec3 blue=mix(vec3(.684,.392,.413),vec3(.247,.335,.576),glisten);
 vec3 pink=vec3(1.467,.546,.239)*(.616+1.49*glow);
 vec3 cloud=blue+pink*(.183+.817*border+.241*veil)+k*vec3(1.46,1.31,.486);
 cloud+=vec3(.571,.421,.139)*border*border*(.367+glow*1.912);
 base=mix(base,cloud,opacity*.948);
 float disc=1.-smoothstep(.0221-pixel,.0221+pixel,angle);
 vec3 sunlight=vec3(1.,.711,.204);
 base+=sunlight*(disc*(9.871+16.471*dawn)+exp(-angle*24.)*2.152);
 return base;
}
uniform float penAge;
vec2 sparkPoint(float j){
  float a=1.570796327-.116-.628318531*j;
  float radius=mod(j,2.)<.499?.043:.019307;
  return vec2(cos(a),sin(a))*radius;
}
vec2 comet(float t){
  float u=clamp(t/1.716,0.,1.);
  float p=1.-u;
  return p*p*vec2(-.581,.158)+2.*p*u*vec2(-.249,-.147)+u*u*sparkPoint(0.);
}
float raySegment(vec2 p,vec2 a,vec2 b){
  vec2 e=b-a;
  vec2 s=p-a;
  float t=clamp(dot(s,e)/max(1.e-10,dot(e,e)),0.,1.);
  return length(s-t*e);
}
vec3 acrossTheSky(vec3 rd,float pix){
  float t=penAge;
  vec3 target=normalize(vec3(.015,1.,.51));
  float front=dot(target,rd);
  if(front<.712||t<0.||t>17.)return vec3(0.);
  vec3 across=normalize(vec3(1.,-.015,0.));
  vec3 upwards=cross(across,target);
  vec2 p=vec2(dot(rd,across),dot(rd,upwards))/front;
  float point=length(p);
  float track=smoothstep(1.716,4.037,t);
  float h=10.*mix(track,clamp((t-1.716)/2.321,.0,1.),.466);
  float scale=max(.00108,.843*pix);
  float flash=exp(-19.1*(t-4.099)*(t-4.099));
  float live=1.-smoothstep(4.5,6.712,t);
  if(t>2.471&&point>.218)return vec3(0.);
  float tail=0.;
  if(t<2.64){
    vec2 a=comet(t);
    for(int j=1;j<=7;j++){
      float r=float(j)*.1235;
      vec2 b=comet(t-r);
      float d=raySegment(p,a,b);
      float w=(1.-r)*(1.-smoothstep(1.716,1.716+r,t));
      tail=max(tail,w*(1.9*exp(-d/scale)+.33*exp(-d*137.)));
      a=b;
    }
  }
  float d=.4;
  vec2 nib=comet(t);
  if(t>=1.716){
    for(int j=0;j<10;j++){
      float stepNo=float(j);
      if(stepNo>=h)break;
      vec2 a=sparkPoint(stepNo);
      nib=mix(a,sparkPoint(stepNo+1.),min(1.,h-stepNo));
      d=min(d,raySegment(p,a,nib));
    }
  }
  float flare=0.;
  vec2 delta=p-nib;
  float dist=length(delta);
  float hold=1.-smoothstep(4.012,4.47,t);
  vec3 ember=vec3(3.21,1.456,.393);
  float trace=live*(3.14*exp(-d/scale)+.666*exp(-d*163.));
  flare+=(5.2*exp(-dist*212.)+.22*exp(-dist*43.))*hold;
  flare+=hold*exp(-min(abs(delta.x),abs(delta.y))/.0019)*exp(-dist*84.);
  vec3 result=(trace+tail)*vec3(1.814,.829,.139)+flare*ember;
  if(t>1.627&&point<.217){
    float glitter=0.;
    for(int k=0;k<23;k++){
       float j=float(k);
       float a=j*2.399963;
       float w=fract(j*.381964+.619);
       float phase=clamp((t-3.853-w*.265)/(.87+1.317*w),.0,1.);
       vec2 q=vec2(cos(a),sin(a))*(.041+(.144-.061*w)*(1.-(1.-phase)*(1.-phase)));
       q.y-=.0361*phase*phase;
       float radius=length(p-q);
       float twinkle=pow(sin(29.46*phase+j),2.);
       glitter+=4.71*exp(-radius/max(scale,.00118))*sin(3.14159265*phase)*(.107+.881*twinkle);
    }
    float light=exp(-point*29.6)*(.181*live*track+.657*flash);
    float core=smoothstep(3.89,4.384,t)*(1.-smoothstep(9.,17.,t));
    float axes=min(abs(p.x),abs(p.y));
    float rays=exp(-axes/.00194)*exp(-point*49.);
    core*=.891+.109*sin(3.119*t);
    result+=ember*(1.-smoothstep(.162,.215,point))*(glitter+light+core*(4.4*exp(-point*339.)+rays+.112*exp(-point*34.)));
  }
  return result*smoothstep(.08,.81,t);
}


void main(){
 vec3 rd=normalize(dir);
 float a=max(rd.z,0.);
 float horizon=exp(-a*4.44);
 vec3 c=mix(vec3(.006,.013,.043),vec3(.143,.27,.469),horizon);
 c+=vec3(.124,.044,.014)*exp(-a*8.46);
 vec2 q=rd.xy/max(.061,a+.166);
 vec3 mo=normalize(vec3(.493,.949,.461));
 float l=length(rd-mo);
 float halo=exp(-l*5.67);
 float pix=clamp(fwidth(l),.00019,.0046);
 c+=vec3(.115,.157,.21)*halo*(1.-.255*pageant);
 vec2 sp=rd.xy/(.4+max(rd.z,0.));
 c+=vec3(.581,.746,.972)*smoothstep(.089,.539,a)*(stars(sp,127.,.949)*.926+stars(sp,54.,.926)*1.76);
 vec2 uv=vec2(atan(rd.x,rd.y),a);
 float t=time*.039;
 c*=1.-polar.x*vec3(.193,.192,.088)*smoothstep(.16,.56,a);
 c+=curtain(rd,uv.x);
 vec2 layer=q+vec2(t*.026,.392);
 float vapour=cirrus(layer);
 float f=smoothstep(.418,.709,vapour)*(.86-.391*polar.x)*smoothstep(.054,.149,a)*(1.-smoothstep(.38,.856,a));
 c+=moonlight(rd,mo,l,pix)+vec3(.451,.475,.517)*exp(-l*mix(46.,23.,pageant));
 vec3 mist=vec3(.102,.159,.246)*(.43+.746*horizon+.834*halo);
 mist+=vec3(.172,.201,.217)*exp(-l*8.473)*smoothstep(.39,.642,vapour);
 mist+=vec3(.123,.047,.021)*horizon*horizon;
 c=mix(c,mist,f*(1.-pageant*.94));
 float veil=smoothstep(.448,.706,noise(q*.492+vec2(.475,-.038*t)));
 c=mix(c,vec3(.156,.198,.28)*(.47+halo),veil*.271*(1.-a));
 // Thin banks cross the lunar disc. The same envelope dims the moon key.
 vec3 crosswind=normalize(cross(mo,vec3(0.,0.,1.)));
 vec3 vertical=normalize(cross(crosswind,mo));
 float along=dot(rd,crosswind)-polar.z;
 float lift=dot(rd,vertical)+.127*along;
 vec2 eddy=vec2(along*.664,lift*1.957);
 float fibre=.642*noise(eddy*1.482+vec2(.331,.2+t*.044))+.358*noise(eddy*4.68+.72);
 float cloud=exp(-along*along*72.-lift*lift*297.)*smoothstep(.281,.561,fibre);
 cloud*=polar.w*(1.-smoothstep(.49,.75,abs(polar.z)))*smoothstep(.18,.68,dot(rd,mo));
 c=mix(c,vec3(.11,.166,.243)*(.57+fibre)+vec3(.39,.429,.534)*exp(-l*17.),cloud*.914);
 float wash=weatherField.y;
 vec2 wind=vec2(-.076*t,.042*t);
 float deck=cirrus(q*1.19+wind+vec2(.182,.231));
 float billow=clamp(.17+smoothstep(.338,.656,deck)*.74+smoothstep(.445,.834,vapour)*.31,0.,1.);
 float cover=wash*(.496+.469*billow);
 vec3 wool=mix(vec3(.026,.049,.097),vec3(.106,.178,.277),billow);
 wool*=.78+.34*horizon;
 wool+=vec3(.217,.159,.119)*exp(-a*6.66);
 wool+=vec3(.249,.317,.423)*exp(-4.4*l)*(1.36-billow);
 c=mix(c,wool,clamp(cover,0.,.962));
 if(dawn>.0001){
    vec3 day=firstLight(rd,mo,l,pix,t);
    float open=smoothstep(.0,1.,dawn);
    float horizonLift=smoothstep(0.,.86,dawn)*exp(-a*3.71);
    float entering=mix(open,smoothstep(.0,.73,dawn),horizonLift);
    c=mix(c,day,entering);
 }
 if(penAge>=0.&&penAge<17.)c+=acrossTheSky(rd,pix);
 gl_FragColor=vec4(c,1.);
}
