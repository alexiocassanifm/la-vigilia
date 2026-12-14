varying vec4 vTrim;
float toRim(){return min(min(vTrim.x,vTrim.y),min(vTrim.z,vTrim.w));}
varying vec3 vWorld;
varying vec3 vNormalW;
varying vec3 vPaint;
varying vec2 vUV;
varying float materialId;
uniform sampler2D aging,heartwood,frost,sprays,porphyry,penumbra,outside,rime;
uniform samplerCube fittings;
varying vec2 vSun;
/*PAPER*/
uniform sampler2D roomDepth;
uniform mat4 roomSpace,glassSpace;
uniform sampler2D glassImage;
uniform vec4 glassPlane;
uniform bool inGlass;
uniform float time;
uniform vec4 weatherField,current;
uniform float dawn;
uniform vec3 handA,handB;
float sat(float v){return clamp(v,0.,1.);}
vec3 bump(vec3 n,vec2 uv,vec2 height,float k){
 vec3 d1=dFdx(vWorld), d2=dFdy(vWorld);
 vec2 a=dFdx(uv),b=dFdy(uv);
 vec3 c=cross(d2,n),d=cross(n,d1);
 vec3 x=c*a.x+d*b.x,y=c*a.y+d*b.y;
 return normalize(n+k*(x*height.x+y*height.y)*inversesqrt(max(1.e-16,max(dot(x,x),dot(y,y)))));
}
float imprint(vec3 delta){
 float gap=max(.0,delta.z-.053);
 vec2 d=(delta.xy+vec2(.007,.017))/(vec2(.114,.129)+.28*gap);
 return .619*exp(-dot(d,d)*1.16-6.8*gap);
}
float visibility(vec3 p,vec3 n,vec3 l){
 vec4 q=roomSpace*vec4(p+n*.0018,1.);
 vec3 uvw=.5+q.xyz/q.w*.5;
 if(q.w<0.||any(greaterThan(abs(uvw.xy-.5),vec2(.497))))return 1.;
 float bias=.000072+.00028*(1.-sat(dot(n,l)));
 float amount=0.;
 for(int i=0;i<10;i++){
  float ph=2.399963*float(i);
  vec2 off=vec2(cos(ph),sin(ph))*(.00036+.00022*float(i));
  amount+=smoothstep(-.00014,.00014,texture2D(roomDepth,uvw.xy+off).r-uvw.z+bias);
 }
 return amount*.1;
}
vec3 n,v,base,scatter,specular;
float gloss,glint,wrapped;
void pointLight(vec3 delta,vec3 radiant,float spread){
 float dd=dot(delta,delta);
 vec3 l=delta*inversesqrt(max(.0001,dd));
 vec3 gain=radiant/(spread+dd);
 float s=pow(max(.00001,dot(n,normalize(l+v))),gloss);
 scatter+=gain*max(0.,(dot(n,l)+wrapped)/(1.+wrapped));
 specular+=gain*(glint*s);
}
float random2(vec2 xy){
 vec3 p=fract(vec3(xy.xyx)*.1031);
 p+=dot(p,p.yzx+33.33);
 return fract((p.x+p.y)*p.z);
}
float flake(vec2 uv,float size,float speed,float number){
 vec2 n=(uv+vec2(-current.x*speed,time*speed))*size;
 n.x+=sin(time*.61+floor(n.y)*3.11+number)*.198;
 vec2 cell=floor(n);
 vec2 center=vec2(.17+.66*random2(cell),.13+.74*random2(cell+8.13));
 float r=length((fract(n)-center)*vec2(1.13,.91));
 float id=random2(cell+4.91);
 float opacity=smoothstep(id-.118,id+.088,weatherField.x)*smoothstep(.0,.11,weatherField.x);
 float soft=clamp(.613*length(fwidth(n)),.019,.134);
 return (1.-smoothstep(.007,.088+soft,r))*opacity*(.413+.586*random2(cell+1.131))*min(1.,.092/soft);
}
vec3 windowView(vec3 p){
 vec3 q=p-cameraPosition;
 vec2 project=q.xz/max(.067,q.y);
 vec2 uv=project/vec2(3.413,2.56)+.5;
 vec2 relief=texture2D(frost,p.xz*.918).gb-.5;
 uv+=relief*.019;
 vec3 c=texture2D(outside,uv).rgb*.47;
 for(int i=0;i<5;++i){
   float a=2.399963*float(i);
   c+=texture2D(outside,uv+vec2(cos(a),sin(a))*.0023).rgb*.106;
 }
 c=c*vec3(.764,1.01,1.29)+vec3(.031,.083,.143);
 c=mix(c,c*.736+vec3(.076,.124,.193),.756*weatherField.y);
 float snowfall=0.;
 if(weatherField.x>.0001){
  // Intersect the view ray with bands of snow at different depths outside.
  snowfall=.68*flake(p.xz+project*5.61+1.711,4.83,.38,1.);
  snowfall+=.866*flake(p.xz+project*2.559+.731,4.16,.517,3.);
  snowfall+=1.03*flake(p.xz+project*.72,3.54,.574,8.);
  snowfall+=.769*flake(p.xz+project*1.593+.456,5.61,.71,2.);
  snowfall*=1.-.427*weatherField.z;
 }
 vec2 edge=min(vUV,1.-vUV);
 vec2 pane=1.-abs(2.*fract(vec2(p.x/.456,(p.z-.915)/.724))-1.);
 float border=min(min(edge.x,edge.y)*2.,min(pane.x,pane.y));
 float ice=1.-smoothstep(.0,.207,border+.61*(texture2D(frost,p.xz*1.713).r-.413));
 vec2 panes=vec2(p.x/.456,(p.z-.915)/.724);
 vec2 field=mix(fract(panes),1.-fract(panes),mod(floor(panes),2.));
 vec4 leaf=texture2D(rime,field);
 float beads=clamp((leaf.a-.53)*2.12,.0,1.);
 ice+=.926*leaf.r;
 c+=vec3(.411,.52,.67)*beads*pow(clamp(.51+leaf.b-.47,.0,1.),5.);
 ice*=.865+.241*weatherField.x+.058*sin(time*.214);
 float blind=smoothstep(.327,.51,max(abs(uv.x-.5),abs(uv.y-.5)));
 c=mix(c,vec3(.147,.257,.397),blind);
 c=mix(c,c*vec3(1.92,1.16,.981)+vec3(.427,.203,.081)+vec3(1.,.63,.367)*max(.0,uv.y-.163),dawn);
 return c+ice*vec3(.20,.214,.338)+snowfall*vec3(.776,.887,1.04)*(1.-.43*min(1.,ice));
}
/*HEARTH*/
/*TEXTILES*/
void main(){
 int kind=int(floor(materialId+.5));
 vec3 p=vWorld;
 if(inGlass&&dot(glassPlane,vec4(p,1.))<.003)discard;
 v=normalize(cameraPosition-p);
 n=normalize(vNormalW);if(dot(v,n)<-.0001)n=-n;

 vec3 dye=vPaint;
 vec3 emit=vec3(0.);
 float glow=.0;
 float fresnel=pow(1.-sat(dot(n,v)),3.);
 gloss=24.;glint=.048;wrapped=.14;
 vec2 uv=p.xz+vec2(.428,.652)*p.y;
 if(kind==1||kind==28||kind==29){
   vec4 pattern=texture2D(heartwood,vUV*.88);
   vec4 knots=texture2D(heartwood,vUV*2.83+.217);
   float dry=texture2D(frost,uv*.661).r;
   vec4 age=texture2D(aging,vUV*1.597);
   float rim=(1.-smoothstep(.0008,.016,toRim()))*age.a;
   float chip=smoothstep(.481,.991,.658*rim+.693*age.r+.276*age.b);
   float line=smoothstep(.144,.416,age.g);
   float patina=max(chip,smoothstep(.621,1.,pattern.a*.69+knots.a*.16+dry*.427));
   float grain=.381+pattern.r*.813+.281*knots.r;
   dye=mix(dye,vec3(.681,.463,.259),patina*.486+line*.278);
   dye*=.924+.144*age.b+.075*rim;
   dye*=mix(.694+.297*grain,grain*(.886+.23*dry),kind==29?.19:.91);
   n=bump(n,vUV,(pattern.gb-.5)+.37*(knots.gb-.5),kind==29?.463:.954);
   gloss=kind==29?61.:39.;glint=kind==29?.119:.044;
   emit+=textureLod(fittings,reflect(-v,n),kind==29?2.16:4.19).rgb*(.021+.102*fresnel);
 }else if(kind==14){
   vec3 aggregate=texture2D(frost,uv*2.714).rgb;
   vec3 stone=texture2D(porphyry,vUV*vec2(.497,.733)+.136).rgb;
   float soot=smoothstep(.41,.607,texture2D(frost,uv*.437).r)*smoothstep(.5,1.61,p.z);
   float shade=.833+.239*(stone.r-.534)+.461*(aggregate.r-.447)+.178*texture2D(frost,uv*.917).r;
   dye*=shade*(1.-.134*soot);
   n=bump(n,uv,(aggregate.gb-.5)+.52*(stone.gb-.5),1.564);
   gloss=14.;glint=.035;
 }else if(kind==63){
   float printMark=paperPrint(vUV,dye);
   dye=mix(dye,vec3(.821,.693,.483),printMark*.872);
   dye*=.932+.127*texture2D(frost,vUV*4.976).r;
   glint=.034+.142*printMark;gloss=42.;
 }else if(kind==57){
   dye*=.927+.137*texture2D(frost,uv*5.247).r;
   gloss=48.;glint=.109;
   glow=.118;
 }else if(kind==13){
   // A translucent limbus, radial fibres and a pair of warm reflected lights.
   float radius=length(vUV);
   float pupil=1.-smoothstep(.0131,.014,radius);
   float limbus=1.-smoothstep(.0219,.02328,radius);
   float angle=atan(vUV.y,vUV.x);
   float grain=sin(angle*73.+sin(angle*11.)*2.+radius*361.);
   float beam=sin(angle*129.+radius*602.+sin(angle*39.)*1.7);
   float sparkle=sin(angle*35.+radius*171.)*.6+grain*.36+beam*.25;
   float fibre=(1.-pupil)*(1.-smoothstep(.019,.0223,radius));
   dye*=1.+fibre*(.116+.228*sparkle);
   dye+=fibre*vec3(.012,.097,.132)*smoothstep(.003,.017,-vUV.y);
   dye=mix(dye,dye*vec3(.81,.914,.949),1.-limbus);
   vec3 r=reflect(-v,n);
   vec3 mirror=textureLod(fittings,r,1.71).rgb;
   emit+=min(vec3(2.),mirror)*(.061+.149*fresnel);
   float shape=dot(r,normalize(vec3(-.57,-1.,.51)));
   emit+=vec3(.89,.76,.53)*1.44*pow(sat(shape),343.);
   float cool=dot(r,normalize(vec3(.54,-1.,.29)));
   emit+=vec3(.135,.226,.312)*pow(sat(cool),76.);
   emit+=vec3(.004,.027,.063)*fibre*(1.-smoothstep(-.003,.009,vUV.y));
   gloss=103.;glint=.208;wrapped=.467;
 }else if(kind==6||kind==7||kind==44){
   gloss=kind==13?88.:52.;glint=kind==6?.85:kind==13?.34:.24;
   vec3 r=reflect(-v,n);
   if(kind==6||kind==7){
     float roughness=kind==6?.263:.416;
     vec2 abrasion=hammer(uv,.37,dye,roughness);
     n=bump(n,uv,abrasion,kind==6?.61:1.01);
     gloss=mix(79.,20.,roughness);
   }
   if(kind==6){
    vec3 bluing=texture2D(frost,uv*2.71).rgb;
    vec4 rub=texture2D(aging,uv*2.91);
    float age=smoothstep(.541,.809,bluing.r*.661+rub.r*.42+rub.b*.362);
    dye=mix(dye,vec3(.909,.696,.396),.36*smoothstep(.13,.41,rub.g));
    dye=mix(dye,vec3(.327,.239,.142),age*.52);
    n=normalize(n+(bluing-.5)*.117);
    vec3 mirror=textureLod(fittings,reflect(-v,n),1.5+2.42*age).rgb;
    emit+=min(vec3(2.51),mirror)*dye*.612+vec3(.261,.13,.048)*fresnel;
    dye*=.9;
   }
   if(kind==44)emit+=textureLod(fittings,r,1.9).rgb*(.052+.41*fresnel);
 }else if(kind==9||kind==21){
   vec4 q=texture2D(sprays,vUV);
   if(q.a<.405)discard;
   dye*=q.rgb*vec3(1.,1.08,1.);wrapped=.67;
 }else if(kind==31||kind==32){
   wrapped=.63;gloss=44.;glint=.061;
   vec2 silk=vUV*vec2(4.28,5.63);
   vec3 grain=texture2D(frost,silk).rgb;
   vec3 detail=texture2D(frost,silk*2.186+.336).rgb;
   n=bump(n,vUV,grain.gb+detail.gb*.526-.763,.093);
   dye*=.961+.068*grain.r+.024*detail.r;
   dye*=mix(vec3(1.,.972,.942),vec3(1.,.796,.788),.28*fresnel);
   emit+=pow(max(vec3(.0),dye),vec3(2.15))*vec3(.074,.042,.034);
 }else if(kind==33||kind==30||kind==36||kind==37||kind==38||kind==42){
   vec3 grain=texture2D(frost,uv*(kind==36?8.:12.)).rgb;
   dye*=.847+.299*grain.r;
   n=bump(n,uv,grain.gb-.5,kind==37?.614:.261);
   glint=.018;
   glow=kind==37?.23:kind==36?.14:.091;
   if(kind==36){
     float root=vUV.x*6.2831853;
     float f=vUV.y;
     float ripple=sin(f*13.+root*11.)*.167+.193*sin(f*24.+root*4.);
     float cut=root+.038*sin(7.*f+2.*root)+.013*sin(13.*f+root*6.)+.012*ripple;
     float fibre=sin(cut*93.+sin(root*14.+f*6.4)*1.6)+.76*cos(cut*152.+f*6.);
     float line=sin(cut*27.+.34*cos(root*13.-f*7.));
     float weight=1.-smoothstep(.48,2.6,fwidth(cut)*79.);
     float streak=sin(cut*6.+1.244*f);
     float strand=.093*weight*fibre+.08*line+.036*streak;
     dye=dye*vec3(1.002,1.042,1.081)*(.972+.835*strand);
     n=bump(n,vec2(cut,f),vec2(weight*(.26*fibre+.232*line),.07*line),.35);
     glint=.062;gloss=28.;wrapped=.38;
   }
   if(kind==37){
     vec3 wool=texture2D(frost,vUV*vec2(4.3,1.3)+.319).rgb;
     dye*=vec3(1.004,1.018,1.047)*(.93+.19*wool.r);
     n=bump(n,vUV,wool.gb-.5,.77);
     wrapped=.446;
     glow=.293;
   }
   if(kind==38||kind==30||kind==42||kind==33){
      vec2 slopes;
      dye=yarn(uv,dye,kind,slopes);
      n=bump(n,uv,slopes,.793);
      glow+=.037;
   }
   if(kind==38)dye*=.86+.25*texture2D(frost,uv*2.9).r;
 }
 if(kind==64||kind==65){
   vec3 baseColour;
   vec2 slope;
   emit=woodFire(p,dye,vUV,kind,time,baseColour,slope);
   dye=baseColour;
   n=bump(n,vUV,slope,1.04);
   glint=.018;
 }
 base=pow(max(dye,vec3(.0)),vec3(2.15));
 float flicker=.997+.069*sin(time*6.84)+.041*sin(time*10.83)+.025*sin(time*32.633);
 float down=1.-.19*smoothstep(2.4,3.8,p.z);
 scatter=(vec3(.134,.127,.189)+n.z*vec3(.058,.061,.079))*down;
 specular=vec3(0.);
 vec3 lamp=vec3(-1.207,-1.207,2.52)-p;
 float shade=visibility(p,n,normalize(lamp));
 pointLight(lamp,vec3(3.88,2.69,2.17)*mix(.095,1.,shade),1.33);
 pointLight(warming.xyz-p,vec3(4.07,1.63,.559)*warming.w*emberShadow(p,n),.59);
 pointLight(vec3(1.37,2.42,2.47)-p,vec3(1.71,3.17,6.12),.75);
 pointLight(vec3(1.17,-.278,1.372)-p,vec3(.67,.367,.196),.225);
 pointLight(vec3(2.47,-2.61,2.48)-p,vec3(1.68,1.16,.83),1.3);
 pointLight(vec3(-3.31,-2.44,2.2)-p,vec3(2.07,1.373,.776),.83);
 pointLight(vec3(2.514,1.861,2.52)-p,vec3(.793,.371,.122),.36);
 pointLight(vec3(-2.87,-.918,1.56)-p,vec3(.812,.409,.097),.397);
 pointLight(vec3(-1.355,-3.76,1.92)-p,vec3(1.51,.731,.313),.31);
 pointLight(vec3(1.353,-3.76,1.92)-p,vec3(1.59,.841,.282),.31);
 float bottom=smoothstep(.02,.42,p.z);
 scatter*=.728+.272*bottom;
 if(p.z<.1){
  float toe=1.-smoothstep(.0,.47,length(max(vec2(.0),abs(p.xy-vec2(0.,-.1))-vec2(1.625,.394))));
  float edge=smoothstep(3.93,4.24,max(abs(p.x),abs(p.y+.81)));
  scatter*=1.-.56*toe-.38*edge;
 }
 if(p.z>.976&&p.z<1.035&&abs(p.x)<1.76&&abs(p.y)<.64){
   float occlusion=imprint(handA-p)+imprint(handB-p);
   occlusion+=.475*exp(-61.*dot(p.xy-vec2(.741,-.187),p.xy-vec2(.741,-.187)));
   occlusion+=.673*exp(-18.*dot(p.xy-vec2(1.194,-.204),p.xy-vec2(1.194,-.204)));
   occlusion+=.526*exp(-87.*dot(p.xy-vec2(-.824,.095),p.xy-vec2(-.824,.095)));
   scatter*=1.-min(.671,occlusion);
 }
 if(vSun.x>.00001&&dot(vNormalW,vNormalW)>.999976){
  vec3 pen=texture2D(penumbra,vSun).rgb;
  scatter*=(.306+.694*pen.r*pen.r)*(.333+.667*pen.g);
  scatter+=vec3(.066,.031,.018)*pen.r;
  specular*=.103+.897*pen.g;
 }
 if(kind==6)specular*=dye;
 if(kind==13){scatter*=.94;specular*=.52;}
 if(kind==34)emit=base*.3;
 if(kind==36||kind==37){
   emit+=base*vec3(.046,.089,.133);
   specular*=vec3(.865,.955,1.096);
 }
 if(kind==36||kind==37||kind==31||kind==32){
   vec3 edge=normalize(vec3(.74,1.,.51));
   float rim=pow(sat(dot(normalize(edge+v*.32),n)),3.);
   emit+=rim*vec3(.195,.29,.437)*(.48+sat(p.z-1.08));
 }
 if(kind==4||kind==12||kind==16||kind==35||kind==43){
   emit=base*(kind==4?4.1:kind==16?2.1:7.8);
   if(kind==43)emit*=.9+.18*sin(time*2.24+p.x*4.+p.y+p.z*8.);
 }
 if(kind==39){
  vec4 q=glassSpace*vec4(p,1.);
  vec2 tex=.5+.5*q.xy/q.w;
  vec3 reflected=texture2D(glassImage,tex).rgb;
  float antique=.917+.126*texture2D(frost,p.xz*1.83).r;
  gl_FragColor=vec4((reflected*antique*vec3(.654,.708,.77)+vec3(.025,.037,.046))*(1.-.24*fresnel),1.);
  return;
 }
 if(kind==40){gl_FragColor=vec4(windowView(p),1.);return;}
 if(kind==48){gl_FragColor=vec4(base,1.);return;}
 if(kind==47)emit+=base*6.*flicker;
 vec3 result=base*scatter+specular+emit;
 result+=glow*fresnel*vec3(1.,.795,.622)+glow*.42*vec3(.51,.68,1.)*pow(sat(dot(normalize(vec3(.74,1.,.61)),n)),2.);
 gl_FragColor=vec4(result,1.);
}
