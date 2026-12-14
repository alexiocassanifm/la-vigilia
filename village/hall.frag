varying vec4 vTrim;
float toRim(){return min(min(vTrim.x,vTrim.y),min(vTrim.z,vTrim.w));}
varying vec3 vWorld,vCabPos,vCabNormal,vPaint,vNormalW;
varying vec2 vUV;
varying vec4 vHearth;
varying float materialId;
uniform sampler2D lampAtlas,heartwood,frost,aging,porphyry;
uniform samplerCube gleam;
uniform bool hasLamp,liveGleam;
uniform vec3 projectionPoint,extent;
uniform vec4 sconces[14],bulbTint[14];
uniform mat3 toRoom;
uniform vec4 weatherField;
uniform float time,dawn;
uniform int grade;
float sat(float v){return clamp(v,0.,1.);}
float fifth(float a){float x=a*a;return a*x*x;}
vec3 bump(vec3 p,vec3 n,vec2 uv,vec2 d,float power){
 vec3 d1=dFdx(p),d2=dFdy(p);
 vec2 a=dFdx(uv),b=dFdy(uv);
 vec3 c=cross(d2,n),e=cross(n,d1);
 vec3 X=c*a.x+e*b.x,Y=c*a.y+e*b.y;
 float g=inversesqrt(max(1.e-16,max(dot(X,X),dot(Y,Y))));
 return normalize(n+power*g*(X*d.x+Y*d.y));
}
float rosette(vec2 p,float width){
 vec2 a=abs(p);
 vec2 b=abs(vec2(a.x+a.y,a.x-a.y)*.7071068);
 float y=max(a.x,a.y),v=max(b.x,b.y);
 float line=min(min(a.x,a.y),min(b.x,b.y));
 float diamond=abs(max(y,v)-.278);
 float ray=min(max(abs(y-.27)+.76*min(a.x,a.y),abs(y-.21)+.58*min(a.x,a.y)),
                 max(abs(v-.27)+.76*min(b.x,b.y),abs(v-.21)+.58*min(b.x,b.y)));
 return 1.-smoothstep(.107-width,.107+width,min(ray,min(.081+line+max(.0,max(v,y)-.424),diamond+.093)));
}
/*HEARTH*/
/*TEXTILES*/
/*LATITUDE*/
uniform vec4 ginger,fingers;
uniform sampler2D glaze,shale,pastry,sprays;
vec3 environment(vec3 p,vec3 N,vec3 V,float rough){
 if(!liveGleam)return vec3(.23,.142,.077);
 vec3 ray=reflect(-V,N);
 vec3 sides=mix(vec3(-extent.x,.0,.237),extent,step(vec3(.0),ray));
 vec3 dist=(sides-p)/(sign(ray)*max(abs(ray),vec3(.0001))+vec3(.000001));
 vec3 q=p+ray*max(.01,min(dist.x,min(dist.y,dist.z)))-projectionPoint;
 return min(vec3(3.21),textureLod(gleam,q,.07+rough*5.3).rgb);
}
void main(){
 int kind=int(floor(materialId+.5));
 vec3 q=vCabPos;
 vec3 v=toRoom*(cameraPosition-vWorld);
 float d=max(.00001,length(v));
 v/=d;
 vec3 n=normalize(vCabNormal);
 #ifdef INSTRUMENT
 q=toRoom*(vWorld-workbench);
 n=normalize(toRoom*vNormalW);
 #endif
 if(dot(v,n)<0.)n=-n;
 float wobble=sin(time*7.319+q.x*.477)*.061+.041*cos(11.62*time)+.029*sin(time*4.76);
 vec2 uv=vUV;
 vec3 col=vPaint;
 vec3 ptn=texture2D(frost,1.39*(q.xz+q.y*vec2(.73,.38))).rgb;
 vec3 grain=texture2D(frost,5.721*(q.xy+vec2(.147,.729)*q.z)).rgb;
 vec4 scar=texture2D(aging,vec2(uv.x*1.6,uv.y*1.619)).rgba;
 float rough=.687,shine=0.,met=.0,pile=.0,clearcoat=.0;
 if(kind==76){
   float h=uv.x+.019*sin(9.*time-3.9*uv.x+uv.y);
   float path=sqrt(sat(dot(v,n)));
   float skirt=smoothstep(.124,.294,h);
   float core=smoothstep(.107,.414,h+.182*(1.-path));
   float collar=exp(-134.*pow(abs(h-.187),2.));
   float light=smoothstep(.084,.258,h)*(1.-.841*smoothstep(.562,1.085,h));
   float blue=collar*(.43+.75*(1.-path));
   vec3 tint=mix(vec3(.051,.042,.113),vec3(7.428,3.719,.901),core);
   float curl=smoothstep(.327,1.,h);
   tint=mix(tint,vec3(3.179,.521,.011),curl*.947);
   tint*=mix(.262,1.016,path)*(.05+.95*light);
   tint+=vec3(.039,.167,.671)*blue;
   tint+=vec3(.391,.091,.012)*(1.-skirt)*(1.-path);
   gl_FragColor=vec4(tint*(1.+wobble),1.);return;
 }
 if(kind==43||kind==52||kind==12||kind==16){
    gl_FragColor=vec4(pow(col,vec3(2.07))*(kind==52?7.932:5.186)*(1.+wobble*(kind==52?.813:.183)),1.);return;
 }
 vec3 incandescent=vec3(.0);
 if(kind==21||kind==9){
   vec4 needles=texture2D(sprays,vUV);
   if(needles.a<.474)discard;
   col*=needles.rgb*vec3(1.047,1.28,1.082);
   n=normalize(n+.264*(grain-.5));
   rough=.712;shine=.246;
 }else if(kind==77){
   vec3 fluff=texture2D(frost,uv*vec2(3.692,1.154)).rgb;
   vec2 fibers=vec2(uv.x+.142*uv.y,uv.y);
   fibers+=.007*(fluff.rg-.5);
   vec3 wisps=texture2D(frost,fibers*vec2(6.483,.69)).rgb;
   col*=.778+.154*fluff.r+.181*wisps.r+.071*grain.r;
   n=normalize(n+.149*(fluff-.49)+.201*(wisps-.5));
   pile=.414;rough=.963;
 }else if(kind==13){
   rough=.195;shine=.695;clearcoat=1.;
 }else if(kind==75){
   col*=.874+.148*ptn.r;
   rough=.572-.349*uv.y;
   shine=.329+.478*uv.y;
   float halo=uv.x*uv.x;
   float melt=smoothstep(.091,.976,uv.y);
   incandescent=vec3(.051,.027,.008)+vec3(.461,.142,.019)*halo*(1.+wobble*.64);
   incandescent+=vec3(.357,.209,.061)*melt;
   col=mix(col,vec3(.838,.529,.149),melt*.453);
 }else if(kind==64||kind==65){
   vec3 baseColour;
   vec2 slope;
   incandescent=woodFire(q,col,uv,kind,time,baseColour,slope);
   col=baseColour;
   n=bump(q,n,uv,slope,1.04);
   rough=.849;
 }else if(kind==1||kind==29||kind==50||kind==54){
   vec4 wood=texture2D(heartwood,uv*vec2(.96,1.133));
   vec4 fibre=texture2D(heartwood,uv*vec2(3.222,3.994)+.123);
   float paint=kind==29?.83:kind==54?.586:.267;
   float rim=1.-smoothstep(.00053,.017,toRim());
   float scratch=(.771*scar.g+.42*scar.r)*smoothstep(.326,.552,wood.r);
   float rubbed=smoothstep(.362,.881,.528*rim+.749*scar.r+.297*scar.b);
   col=mix(col,vec3(.659,.411,.241),.47*rubbed*(.34+.613*paint));
   col*=.954+.101*scar.b+.163*rim*scar.a;
   float patina=smoothstep(.491,.966,scar.r*.63+.52*wood.a+.219*ptn.r);
   float g=.387+.951*wood.r+.254*fibre.r+.113*(grain.r-.517);
   col*=mix(g,.674+.326*g,paint);
   col=mix(col,vec3(.722,.472,.274),sat(.51*patina+.282*scratch)*paint);
   col*=.919+.179*ptn.r;
   n=bump(q,n,uv,(wood.gb-.5)+.37*(fibre.gb-.5),.854-.374*paint);
   rough=.683-.289*paint+.174*(scar.b-.459)-.14*scratch;
   shine=.421+.326*paint;
   if(q.z<.254&&n.z>.56){rough=.427+.223*(wood.r-.523);shine=.873;}
 }else if(kind==67||kind==68||kind==71||kind==72){
   vec2 st=(q.xy+vec2(.424,.673)*q.z)*4.11;
   vec4 food=texture2D(pastry,st);
   vec4 fleck=texture2D(pastry,st*3.48+vec2(.717,.051));
   float ridge=food.r-.442;
   if(kind==67){
     float flour=smoothstep(.601,.956,.591*food.a+.519*fleck.a+.164*max(.0,n.z));
     float crust=smoothstep(.376,.868,.419*ptn.r+.589*food.r+.291*fleck.r);
     col*=mix(vec3(.813,.649,.619),vec3(1.16,1.14,1.03),crust);
     col*=.992+.64*ridge+.261*(fleck.r-.447);
     col=mix(col,vec3(.923,.804,.676),.591*flour);
     n=bump(q,n,st,food.gb-.5+.613*(fleck.gb-.5),1.83);
     rough=.883-.244*crust;
     shine=.261;
   }else if(kind==72){
     float foam=smoothstep(.3,.669,food.a+ridge*.551);
     col*=.938+.147*food.a;
     col=mix(col,vec3(.601,.329,.151),.264*foam);
     n=bump(q,n,st,food.gb-.5,.14);
     rough=.147;
     shine=.965;
     clearcoat=.73;
   }else{
     col*=.961+.121*food.r+.082*ridge;
     n=bump(q,n,st,food.gb-.5,.342);
     rough=kind==71?.692:.339;
     shine=kind==71?.33:.813;
   }
 }else if(kind==6||kind==7){
   vec2 st=q.xz+q.y*vec2(.51,.81);
   float rim=1.-smoothstep(.0,.012,toRim());
   met=kind==6?.853:.731;
   rough=kind==6?.237:.413;
   vec2 slope=hammer(st,scar.r,col,rough);
   n=bump(q,n,st,slope,kind==6?.614:1.074);
   col=mix(col,vec3(.949,.638,.327),.193*rim);
   shine=1.124;
 }else if(kind==53||kind==44||kind==73||kind==78){
   vec2 st=(q.xz+q.y*vec2(.671,.341))*3.781;
   if(abs(n.z)>.752)st=q.xy*3.781;
   vec4 clay=texture2D(glaze,st);
   if(kind==78){
     float paint=1.-smoothstep(.51,4.534,exhibit.w);
     float bound=1.124-exhibit.w*.364+.041*clay.r+.119*sin(uv.y*18.85+.451);
     float ink=smoothstep(bound-.043,bound+.026,uv.x);
     col=mix(slip(col,exhibit.z-1.,uv,clay),slip(col,exhibit.z,uv,clay),max(ink,1.-paint));
     incandescent=vec3(.243,.113,.039)*paint*exp(-abs(bound-uv.x)*73.);
   }
   float pit=smoothstep(.197,.716,clay.a);
   float line=sin(q.z*813.+clay.r*1.173)*.025;
   col*=.996+.38*(clay.r-.518)+line;
   col=mix(col,vec3(.233,.108,.043),pit*(kind==73?.719:.321));
   n=bump(q,n,st,clay.gb-.5,.261);
   rough=.171+.187*clay.a+.081*(clay.r-.5);
   shine=1.08;
   clearcoat=kind==73||kind==78?.621:.326;
 }else if(kind==55||kind==66){
   vec2 st=vec2(q.x+.393*q.y,q.z+.677*q.y);
   if(abs(n.z)>.782)st=q.xy;
   vec4 stone=texture2D(shale,st*1.812);
   vec4 marl=texture2D(shale,st*5.647);
   float chip=1.-smoothstep(.0012,.0123+.009*stone.r,toRim());
   float mica=.366*stone.r+.391*stone.a+.239*marl.r;
   col*=.547+.427*stone.r+.247*marl.r+.231*mica+.121*(grain.r-.527);
   col=mix(col,col*vec3(.681,.592,.551),.831*chip*smoothstep(.133,.622,marl.a));
   col*=.951+.129*ptn.r;
   n=bump(q,n,st,(stone.gb-.5)+.471*(marl.gb-.5),1.413+.547*chip);
   if(draftOrigin.z>.01){
      vec3 delta=q-draftOrigin;
      float soot=(1.-smoothstep(.437,.79,abs(delta.x)))*(1.-smoothstep(.131,.601,abs(delta.y)))*smoothstep(.113,.733,delta.z);
      col*=1.-.732*soot;
      if(kind==66){
         col*=.684+.341*scar.a;
         float fire=exp(-6.7*abs(delta.z-.319)-1.77*abs(delta.x));
         col*=1.-.27*smoothstep(.552,.718,.581*stone.r+.76*marl.a)*mica;
         incandescent+=vec3(.053,.008,.0)*fire;
      }
   }
   rough=.823;
 }else if(kind==69||kind==70||kind==74){
   vec2 slope;
   if(roomNumber==6&&kind==70&&q.y>2.61&&q.y<2.98&&q.z<1.271){
      uv.y+=exhibit.y*.064;
      float dyed=smoothstep(-.191,.191,sin(uv.y*7.7+1.166));
      col=mix(vec3(.171,.389,.325),vec3(.721,.079,.089),dyed);
   }
   col=yarn(uv,col,kind,slope);
   col*=.944+.14*ptn.r+.068*(scar.r-.174);
   n=bump(q,n,uv,slope,kind==74?.831:1.17);
   rough=.934;
   pile=kind==74?.668:.428;
   if(kind==74)col*=1.162;
 }else if(kind==38||kind==51||kind==42||kind==57){
   vec2 st=(q.xz+vec2(.589,.517)*q.y);
   if(abs(n.z)>.802)st=q.xy;
   vec2 slope;
   col=yarn(st,col,kind,slope);
   n=bump(q,n,st,slope,kind==42?.918:.641);
   pile=kind==42?.413:.216;
   float fold=(.33+.67*fifth(1.-sat(dot(v,n))));
   col*=.929+.151*grain.r+.087*fold;
   n=normalize(n+.117*(grain-.5));
   if(kind==42 && q.z>.59 && q.z<1.356 && col.r>.471 && col.g<.392){
     vec2 st=abs(fract(vec2(q.z,.781*q.x+.619*q.y)*6.532+.5)-.5);
     float wide=1.-smoothstep(.1,.176,min(st.x,st.y));
     col*=1.-.337*wide;
     col=mix(col,vec3(.99,.781,.469),.492*(1.-smoothstep(.0,.017,min(abs(st.x-.213),abs(st.y-.213)))));
   }
   if(kind==42&&q.z<.262&&n.z>.39){
     vec2 a=vec2(q.x,q.y-2.308)/.627;
     vec2 t=fract(a+.5)-.5;
     float f=rosette(t,clamp(fwidth(a.x),.008,.107));
     float diamond=abs(dot(abs(t),vec2(1.))-.493);
     float edge=1.-smoothstep(.013,.029,diamond);
     col=mix(col,vec3(.262,.161,.121),.398*edge);
     col=mix(col,vec3(.787,.528,.266)*(.819+.257*ptn.r),.668*f);
     col*=.936+.159*grain.r;
   }
   rough=.93;
 }else if(kind==0){
   col*=.862+.164*ptn.r+.096*grain.r;
   n=normalize(n+.137*(ptn-.5)+.197*(grain-.5));
   if(abs(n.z)<.42&&q.z>1.173&&(abs(q.x)>extent.x-.033||q.y>extent.y-.023)){
     vec2 wp=vec2(abs(q.x)>extent.x-.033?q.y:q.x,q.z)*vec2(4.09,3.67);
     float f=rosette(fract(wp+.5)-.5,.024);
     col*=1.-.161*f;
   }
 }else{col*=.87+.226*ptn.r;}
 vec3 dye=pow(max(vec3(.001),col),vec3(2.17));
 vec2 ao=vec2(1.);
 if(hasLamp){
    ao=vHearth.zw;
    if(vHearth.x>.00004&&dot(vCabNormal,vCabNormal)>.999976)ao=texture2D(lampAtlas,vHearth.xy).rg;
 }
 float occ=.109+.891*pow(ao.r,1.89);
 float vis=.083+.917*pow(ao.g,1.38);
 vec3 diffuse=vec3(.0),spec=vec3(.0);
 float nV=sat(dot(v,n));
 vec3 F=mix(vec3(.046),dye,met);
 float a=rough*rough;
 float a2=max(.003,a*a);
 for(int i=0;i<14;i++){
   vec4 src=sconces[i];
   if(src.w<=0.)break;
   vec4 tint=bulbTint[i];
   bool chimney=tint.w>.955;
   vec3 location=chimney&&warming.z>.01?warming.xyz:src.xyz;
   vec3 L=location-q;
   float dd=dot(L,L);
   float cut=sat(1.-dd*src.w);
   if(cut<=0.)continue;
   L/=max(.001,sqrt(dd));
   float nL=dot(n,L);
   vec3 lum=tint.rgb*(1.+wobble*tint.w)*(cut*cut)/(.238+dd);
   if(chimney){
     float fuelPower=warming.z>.01?warming.w:1.;
     lum*=fuelPower*emberShadow(q,n)/(1.+wobble*tint.w);
     if(kind==38||kind==42||kind==6)lum*=.34+.66*smoothstep(.77,2.1,dd);
     if(kind==64||kind==65)lum*=.428;
   }
   float trans=kind==51?.336*max(.0,-nL):0.;
   diffuse+=lum*(.132+.868*max(.0,nL)+trans);
   if(nL<=0.)continue;
   vec3 h=normalize(L+v);
   float nh=sat(dot(n,h));
   if(pile>.0){
     float nap=pow(sat(1.-nh*nh),1.74)*max(0.,nL);
     vec3 tone=normalize(dye+.008)*.057+.026;
     spec+=lum*nap*pile*tone*(.327+.89*fifth(1.-nV));
   }
   if(clearcoat>.0){
     float coat=nh*nh*(-.9971)+1.;
     spec+=lum*min(.21,.000064/(coat*coat))*clearcoat*nL;
   }
   float lobe=nh*nh*(a2-1.)+1.;
   float ggx=a2/max(.000001,lobe*lobe);
   float mask=nL*sqrt(a2+(1.-a2)*nV*nV)+nV*sqrt(a2+(1.-a2)*nL*nL);
   vec3 fres=F+(1.-F)*fifth(1.-sat(dot(v,h)));
   spec+=lum*fres*min(15.,ggx*nL*.5/max(.001,mask));
 }
 float low=smoothstep(.196,.783,q.z);
 float f=.369+.361*sat(n.z*.5+.5)+.27*low;
 vec3 sky=vec3(.281,.354,.482)*(1.-smoothstep(.0,2.1,q.y))*(.36+.64*max(.0,-n.y));
 sky+=dawn*vec3(1.317,.784,.433)*(.35+.65*max(.0,-n.y))*exp(-.738*max(0.,q.y));
 vec3 bounce=vec3(.473,.288,.169)*f;
 bounce+=min(vec3(.433,.273,.136),.227*diffuse)*(.81+.19*low);
 vec3 lighting=occ*(bounce+sky)+diffuse*vis*mix(.331,1.,occ);
 if(shine>.01){
    vec3 gain=F+(max(vec3(1.-rough*.79),F)-F)*fifth(1.-nV);
    spec+=environment(q,n,v,rough)*gain*shine*(.307+.693*occ);
 }
 vec3 result=dye*lighting*(1.-.611*met)+spec*vis+incandescent;
 if(roomNumber==5&&exhibit.x>.001){
    float power=exhibit.x;
    vec3 slideLight=lanternSlide(q,n,time);
    result*=mix(vec3(1.),vec3(.171,.268,.541),power);
    result+=slideLight*power*mix(vec3(.694),sqrt(dye),.561);
 }
 if(pile>.0)result+=pile*pow(1.-nV,2.1)*(.139*dye+.039)*sqrt(max(vec3(.0),lighting));
 if(roomNumber==4){
   vec3 chair=q-vec3(1.307,3.328,.744);
   vec2 plane=vec2(dot(chair.xy,vec2(.43845,-.89882)),dot(chair.xy,vec2(.89882,.43845)));
   vec2 m=(plane-vec2(.021,-.207))*vec2(3.43,5.07);
   float contact=(1.-smoothstep(.615,1.17,dot(m,m)))*(1.-smoothstep(.013,.083,abs(chair.z)));
   if(kind==74||kind==42||kind==0||kind==69){
      vec2 limbs=(plane-vec2(.122,-.343))*vec2(7.316,11.31);
      vec2 base=(plane-vec2(-.084,-.358))*vec2(5.061,15.92);
      float toes=(1.-smoothstep(.361,1.412,dot(limbs,limbs)))*(1.-smoothstep(.017,.095,abs(chair.z)));
      float tail=(1.-smoothstep(.531,1.53,dot(base,base)))*(1.-smoothstep(.019,.083,abs(chair.z)));
      float cushion=1.-smoothstep(.017,.134,abs(plane.y+.036));
      cushion*=(1.-smoothstep(.072,.253,abs(plane.x)))*(1.-smoothstep(.061,.184,abs(chair.z-.089)));
      result*=1.-.821*max(max(tail,cushion),max(toes,contact));
   }
   if(kind==77||kind==13||kind==38 || kind==7){
      vec3 delta=ginger.xyz-vWorld;
      float support=smoothstep(.008,.088,chair.z);
      float gap=length(delta);
      float shade=(1.-smoothstep(.082,.163,gap))*max(.0,dot(n,toRoom*delta)/max(.001,gap));
      result*=mix(.663,.911,support)*(1.-shade*.696);
      result+=vec3(.019,.014,.006)*support*max(.0,n.z);
      if(fingers.w>.053&&kind==77){
        vec3 glove=(vWorld-fingers.xyz);
        glove.xy*=.921;
        float contact=(1.-smoothstep(.031,.153,length(glove)))*smoothstep(-.037,.048,-glove.z);
        result*=1.-.591*contact;
      }
   }
 }
 if(roomNumber==9&&q.y>5.383&&q.y<5.722&&abs(q.x)<.686){
    if(q.z>1.233&&q.z<1.646&&abs(q.x)<.173&&kind==45)result*=.451;
    #ifdef INSTRUMENT
    if(q.z>.982&&q.z<1.044&&(kind==44||kind==7)){
        float travel=1.023+vCabPos.z-q.z;
        result*=.641;
        float gate=smoothstep(.0022,.0081,travel);
        float edge=1.-smoothstep(.0,.051,q.y-5.451);
        result=mix(result,result*vec3(.87,.41,.154)+vec3(.67,.179,.037),gate);
        result+=vec3(.879,.407,.085)*gate*(.142+edge);
    }
    #endif
 }
 if(kind==51||kind==38)result+=.123*dye*fifth(1.-nV);
 result=mix(result,vec3(.107,.141,.217),1.-exp(-.009*max(.0,d-4.)*(.74+.62*weatherField.x)));
 gl_FragColor=vec4(result,1.);
}
