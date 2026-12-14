varying vec3 worldPoint;
flat varying vec4 source,windowData,bounds;
uniform sampler2D solids,frost;
uniform vec2 invSize,nearFar;
uniform vec4 current,weatherField,polar;
uniform float time,dawn;
#ifdef SUNSHAFTS
uniform mat4 sunSpace;
uniform sampler2D shade;
uniform vec3 sunlight;
#endif
uniform int grade;

vec2 advection(float t){
 return vec2(.164*t-1.23*cos(.263*t)+.243*sin(.719*t-.37)+.112*sin(1.389*t+.376),
             .049*t+.74*sin(.311*t)+.208*cos(.921*t-.281));
}
float parcel(vec3 p){
 vec2 a=p.xy+vec2(.367,-.834)*p.z;
 vec2 b=p.yz+vec2(.667,.379)*p.x;
 return .567*textureLod(frost,a*.169,.74).r+.433*textureLod(frost,b*.273,.54).r;
}
float clarity(float z){
 return nearFar.x*nearFar.y/(nearFar.y-z*(nearFar.y-nearFar.x));
}
void main(){
 vec3 rd=normalize(worldPoint-cameraPosition);
 vec3 inv=sign(rd)/max(abs(rd),vec3(.00001));
 vec3 origin=cameraPosition-source.xyz;
 vec3 ta=(-bounds.xyz-origin)*inv,tb=(bounds.xyz-origin)*inv;
 vec3 start=min(ta,tb),stop=max(ta,tb);
 float t0=max(.032,max(start.x,max(start.y,start.z)));
 float t1=min(stop.x,min(stop.y,stop.z));
 vec2 uv=gl_FragCoord.xy*invSize;
 float z=texture2D(solids,uv).r;
 float limit=clarity(z)/max(.04,-(mat3(viewMatrix)*rd).z);
 t1=min(limit,t1);
 if(t1<=t0)discard;
 float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 vec3 illumination=vec3(0.);
 float density=0.;
 #ifdef SUNSHAFTS
 // Integrate forward scattering in low mist up to the nearest surface.
 // This uses the same orthographic projection as the shadows on the snow.
 t1=min(t1,t0+41.);
 float alignment=max(.0,dot(rd,sunlight));
 float kernel=.063+.347*pow(alignment,4.7)+2.50*pow(alignment,37.);
 if(kernel<.092&&rd.z>.14)discard;
 float steps=grade==2?41.:24.;
 float delta=(t1-t0)/steps;
 vec3 offset=cameraPosition+rd*(t0+jitter*delta);
 vec3 stride=rd*delta;
 vec3 proj=(sunSpace*vec4(offset,1.)).xyz*.5+.5;
 vec3 advance=(sunSpace*vec4(stride,0.)).xyz*.5;
 float amount=0.;
 for(int j=0;j<41;j++){
    if(float(j)>=steps)break;
    vec3 at=offset+float(j)*stride;
    vec3 coord=proj+float(j)*advance;
    float margin=max(abs(coord.x-.5),abs(coord.y-.5));
    float light=smoothstep(-.00021,.00058,textureLod(shade,coord.xy,0.).r-coord.z);
    float h=max(.0,at.z);
    float mass=exp(-h*.248-.024*float(j)*delta);
    vec2 sampleAt=at.xy*.037+vec2(.041,-.027)*at.z-current.xy*.021;
    float mist=textureLod(frost,sampleAt,1.3).r;
    amount+=light*mass*(.216+mist*1.637)*(1.-smoothstep(.418,.496,margin));
 }
 illumination=vec3(1.,.516,.183)*kernel*amount*delta*dawn*.042;
 #elif defined(SMOKE)
 float steps=grade==2?29.:grade==1?21.:12.;
 float delta=(t1-t0)/steps;
 float tilt=windowData.x*1.879+windowData.y*.369;
 vec3 vapour=mix(vec3(.372,.448,.553),vec3(.937,.746,.687),dawn)*(.89+.11*polar.y);
 for(int j=0;j<29;j++){
   if(float(j)>=steps)break;
   vec3 q=cameraPosition+rd*(t0+delta*(float(j)+jitter))-windowData.xyz;
   if(q.z<=-.094||q.z>5.47)continue;
   float t=max(.0,q.z/5.458);
   float age=5.1*t;
   vec2 drift=(current.xy-advection(time-age))*(.513+.523*weatherField.x)+vec2(1.986,.461)*t*t;
   vec2 swirl=vec2(sin(tilt+time*.657-4.771*t),cos(.624*time-7.37*t+.77*tilt));
   vec2 gap=q.xy-drift-swirl*(.042+.379*t);
   float spread=(.137+.042*source.w+1.018*t)*(.932+.18*sin(tilt+time*1.93-9.71*t));
   float r=dot(gap,gap)/(spread*spread);
   if(r>3.74)continue;
   vec3 parcelAt=vec3(gap,q.z-time*.736);
   float grain=parcel(parcelAt+tilt);
   float billow=parcel(parcelAt*1.713-vec3(time*.07,0.,.0));
   float mass=.187+.923*smoothstep(.306,.681,grain*.636+billow*.364);
   float absorb=exp(-r*1.311)*delta*mass*source.w*.604;
   absorb*=smoothstep(-.097,.161,q.z)*(1.-smoothstep(.021,.969,t));
   vec3 dye=mix(vec3(.544,.369,.286),vapour,smoothstep(.0,.27,t));
   illumination+=dye*absorb*(1.-density);
   density+=absorb*(1.-density);
 }
 #else
 if(t0>38.)discard;
 float steps=grade==2?17.:11.;
 float delta=(t1-t0)/steps;
 float beam=.0;
 for(int j=0;j<17;j++){
    if(float(j)>=steps)break;
    vec3 at=cameraPosition+rd*(t0+delta*(float(j)+jitter));
    float strength=.0;
    #ifdef SHAFT
     vec3 q=at-source.xyz;
     float f=1.747+dot(q.xy,vec2(windowData.y,-windowData.x));
     if(f<.0||f>4.65)continue;
     float proj=1.48/(1.48+f);
     vec2 gate=vec2(dot(q.xy,windowData.xy)*proj/windowData.z,
          ((q.z-.62)*proj/windowData.w)+.382*(1.-proj))+.5;
     float d=min(min(gate.x,gate.y),min(1.-gate.x,1.-gate.y));
     if(d<-.071)continue;
     vec2 tile=fract(gate*vec2(bounds.w,3.));
     vec2 bead=1.-abs(tile*2.-1.);
     float clear=smoothstep(.029,.247,min(bead.x,bead.y));
     strength=smoothstep(-.062,.121,d)*(.14+.86*clear)*exp(-f*.845);
     strength*=smoothstep(.04,.319,f)*smoothstep(-.124,.197,at.z);
     strength*=source.w*.088*max(.0,1.51-.516*(gate.y+.51));
    #else
     vec3 q=at-windowData.xyz;
     float f=-q.z;
     if(f<-.133||f>2.48)continue;
     float r=length(q.xy),w=max(.13,.161+f*.542);
     if(r>1.27*w)continue;
     float lobe=1.-smoothstep(.21,1.214,r/w);
     float rib=abs(q.x*q.y)/max(.001,r*r);
     strength=lobe*source.w*.055*(.42+.58*smoothstep(.019,.206,rib));
     strength*=smoothstep(-.136,.037,f)*(1.-smoothstep(1.07,2.48,f))/(.671+f*f);
    #endif
    if(strength>0.){
      float g=parcel(at*.783-vec3(current.xy*.34,time*.048));
      beam+=strength*delta*(.37+1.421*g);
    }
 }
 float twinkle=.96+.047*cos(time*3.1+source.y)+.043*sin(time*6.831+source.x*1.617);
 illumination=vec3(.974,.53,.204)*beam*twinkle*(.692+.89*weatherField.y)*(1.-dawn*.51);
 #endif
 gl_FragColor=vec4(illumination,density);
}
