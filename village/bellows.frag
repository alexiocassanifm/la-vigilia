uniform float power,clock;
uniform sampler2D heartwood,alloy,twill,aging,frost;
varying vec3 modelPoint,normalEye,eye,ink;
varying vec2 woven;
varying float pigment;
float directional(vec3 n,vec3 e,vec3 l,float r){
   vec3 halfway=normalize(e+l);
   float h=max(.0,dot(n,halfway));
   float width=r*r;
   float t=max(.00001,1.-h*h*(1.-width));
   return min(29.,width*.19/(t*t))*max(.0,dot(n,l));
}
float inlay(vec2 p){
   float r=length(p);
   float angle=atan(p.y,p.x+.00001);
   float petal=pow(.5+.5*cos(angle*8.),7.);
   float spur=pow(.5+.5*cos(angle*16.),21.);
   float edge=.034+petal*(.026+.009*cos(angle*4.))+.005*spur;
   float w=max(.00032,fwidth(r)*1.12);
   float star=1.-smoothstep(.0008,.0008+w,abs(r-edge));
   float inner=1.-smoothstep(.00048,.00048+w,abs(r-mix(.029,edge,.714)));
   float leaf=1.-smoothstep(.00064,.00064+w,abs(.067-r));
   return max(star,max(inner,.719*leaf*step(.14,-cos(angle*8.))));
}
// A knitted, eight-pointed repeat follows the grain around the sleeve.
float embroidery(vec3 p){
   float d=p.z-.129;
   float width=max(.00001,fwidth(d));
   if(abs(d)>.033)return .0;
   float x=atan(p.y*1.164,p.x)*1.27323954;
   vec2 point=vec2((fract(x+.5)-.5)*.051,d);
   vec2 cell=point*388.;
   vec2 v=abs(floor(cell+.5));
   float r=max(v.x,v.y),s=min(v.x,v.y);
   bool rosette=(r==s&&r<=6.)||(s==.0&&r<=7.)||
       (r<=4.&&s<=4.&&r+s>=5.&&r+s<=6.)||(s==1.&&r==6.);
   bool border=v.y==10.||v.y==11.||(v.y<4.&&abs(v.x-10.)+v.y==2.);
   float shape=rosette?.83:border?.46:.0;
   float thread=1.-.39*smoothstep(.22,.53,length(fract(cell+.5)-.5));
   return shape*mix(thread,.76,smoothstep(.0008,.0021,width))*(1.-smoothstep(.0022,.0052,width));
}
void main(){
   vec3 v=normalize(-eye);
   vec3 q=modelPoint;
   vec3 n=normalize(normalEye);
   vec3 flatN=normalize(cross(dFdx(eye),dFdy(eye)));
   int id=int(floor(pigment+.5));
   if(id==5)n=flatN;
   if(dot(v,n)<.0)n=-n;
   vec3 base=ink*ink;
   float rough=.36,metal=.0,occlusion=1.;
   vec3 sheen=vec3(.0);
   vec2 cord=vec2(q.x+q.z*.19,q.y+q.z*.14);
   vec3 ax=normalize(cross(abs(n.z)>.96?vec3(.0,1.,.0):vec3(.0,.0,1.),n));
   vec3 ay=normalize(cross(n,ax));
   vec2 relief=vec2(.0);
   if(id==1||id==6){
       vec2 p=cord*vec2(4.671,1.718);
       vec4 knots=texture2D(heartwood,p+.535);
       vec4 fibre=texture2D(heartwood,p*3.97+.026);
       vec3 scar=texture2D(aging,p*2.347).rgb;
       base*=.338+knots.r*1.22+.366*fibre.r+.338*scar.g;
       base=mix(base,vec3(.891,.481,.173),.254*smoothstep(.88,1.1,fibre.r+scar.r*.682));
       rough=.234+.137*scar.r;
       relief=.25*(knots.gb-.5)+.193*(fibre.gb-.5);
       if(id==1&&q.z>.023){
          float pattern=inlay(q.xy-vec2(.0,-.153));
          metal=.889*pattern;
          base=mix(base,vec3(.914,.527,.116),pattern);
          occlusion=1.-.451*exp(-abs(length(q.xy+vec2(.0,.153))-.031)*617.);
       }
       if(id==6)occlusion=1.-.78*smoothstep(.247,.323,-q.y);
   }else if(id==2||id==5){
       vec2 p=id==5?vec2(q.x*4.+q.y*.64,q.z*.38):cord*5.;
       vec4 hide=texture2D(aging,p*2.881);
       vec4 grain=texture2D(frost,p*1.741);
       base*=.55+.53*hide.r+.66*grain.r;
       relief=(grain.gb-.5)*.229;
       rough=.366+.31*hide.r;
       if(id==5){
          float rib=abs(fract(q.z*2.+.5)-.5);
          float seam=(1.-smoothstep(.029,.069,rib))*.667;
          base=mix(base,vec3(.494,.216,.087),seam);
          occlusion=(.872-.713*smoothstep(.064,.413,rib))*(.512+.488*smoothstep(.06,.68,abs(q.z)));
       }
   }else if(id==3||id==7){
       vec4 smith=texture2D(alloy,cord*4.811+q.z*.421);
       rough=.149+.199*smith.r;
       relief=(smith.gb-.5)*.22;
       metal=id==7?.479:.976;
       base*=.686+.573*smith.r;
       base=mix(base,vec3(.217,.068,.025),.196*smith.a);
       occlusion=.551+.449*smoothstep(-.088,-.03,q.y);
       if(q.z>.021)occlusion=1.;
   }else if(id==8){
       vec4 stitch=texture2D(twill,woven*1.634);
       vec4 fuzz=texture2D(twill,woven*3.491+.251);
       base*=.634+.472*stitch.r+.214*fuzz.r;
       rough=.821;
       relief=(stitch.gb-.5)*.875+(fuzz.gb-.5)*.312;
       sheen=pow(max(.0,1.-dot(n,v)),2.58)*(.87+fuzz.r)*mix(vec3(.259,.093,.05),ink,.419);
       occlusion=q.y<-.233?.58+.42*smoothstep(.018,.056,abs(q.z)+.54*abs(q.x)):.871+.129*smoothstep(.007,.038,q.z);
       if(ink.g>ink.r){
          float pattern=embroidery(q);
          base=mix(base*.81,vec3(.864,.73,.407)*(.493+.752*stitch.r),.711*pattern);
          occlusion*=.72+.28*smoothstep(.085,.123,q.z);
       }else{
          base*=.86;
          if(q.y<-.233){
             float angle=6.2831853*woven.x;
             float loops=.5+.5*cos(angle*44.+2.5*sin(155.*woven.y));
             base*=.866+.231*loops;
             occlusion*=.82+.18*smoothstep(.034,.089,abs(q.x));
          }
       }
   }else{
       base*=.527;rough=.812;
   }
   n=normalize(n+ax*relief.x+ay*relief.y);
   float f=1.-max(.0,dot(n,v));
   float flutter=.862+.074*sin(clock*11.83)+.066*cos(clock*7.376)+.412*power;
   vec3 flame=normalize(vec3(-.424+.08*sin(clock*9.711),.246+.039*sin(clock*11.436),-.742)-eye*.253);
   vec3 side=normalize(vec3(-.712,.671,.286));
   vec3 ceiling=normalize(vec3(.312,.772,.518));
   vec3 heat=vec3(3.038,1.144,.319)*flutter;
   vec3 light=vec3(.327,.224,.165)+vec3(.27,.183,.141)*(.57+.43*n.y)+vec3(.21,.142,.094)*max(.0,n.x);
   light+=heat*max(.0,.261+.742*dot(n,flame));
   light+=vec3(.451,.349,.203)*max(.0,dot(n,side));
   vec3 gloss=directional(n,v,flame,rough)*heat;
   gloss+=directional(n,v,side,rough)*vec3(1.151,.734,.396)+directional(n,v,ceiling,rough)*vec3(.698,.405,.222);
   vec3 reflection=reflect(-v,n);
   vec3 band=vec3(1.51,.94,.421)*pow(.5+.5*sin(14.362*reflection.z+3.718*reflection.y),5.31);
   vec3 result=base*light*(1.-.644*metal)+gloss*mix(vec3(.054),base*.784,metal);
   result+=base*metal*(.147+band);
   result+=sheen*(.464+.294*flutter)+pow(f,4.43)*vec3(.418,.216,.114)*flutter;
   gl_FragColor=vec4(result*occlusion,1.);
}
