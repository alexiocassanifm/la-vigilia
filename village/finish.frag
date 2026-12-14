varying vec2 coords;
uniform sampler2D scattering,frame,depths,haloA,haloB,haloC,haloD;
uniform vec2 pixel;
uniform sampler2D horizons;
uniform bool indirect;
uniform vec2 lens,focalPoint,principal;
uniform float shutter;
uniform float nearPlane,farPlane,time,focusDistance,focusMix;
uniform bool workshop;
uniform int samples,grade;
vec3 cameraPoint(vec2 uv) {
 float z=texture2D(depths,uv).r;
 float t=(nearPlane*farPlane)/(farPlane-z*(farPlane-nearPlane));
 return vec3((uv*2.-1.+principal)*lens,-1.)*t;
}
float hash(vec2 p){
 return fract(52.982*.01*100.*fract(.06711056*p.x+.00583715*p.y));
}
float ambient(vec2 uv,vec3 center,float stable) {
 vec3 n=normalize(cross(dFdx(center),dFdy(center)));
 float scale=1./(max(.147,-center.z)*lens.y*2.);
 if(center.z< -49.||samples<1)return 1.;
 float sum=0.;
 float angle=stable*6.283;
 for(int i=0;i<22;i++){
   if(i>=samples)break;
   vec2 axis=vec2(cos(angle),sin(angle));
   float r=(float(i)+1.)/float(samples);
   float radius=workshop?.0067+r*r*.241:.014+r*r*.891;
   vec2 u=uv+axis*radius*scale*vec2(lens.y/lens.x,1.);
   vec3 v=cameraPoint(u)-center;
   float d=max(.00001,length(v));
   float bias=workshop?.00067-center.z*.000389:.002-center.z*.000454;
   float hemisphere=max(0.,dot(v,n)-bias)/d;
   float range=1.-smoothstep(.72,1.47,d);
   sum+=hemisphere*range*(.832/(1.+6.91*d*d)+.576/(1.+116.*d*d));
   angle+=2.399963;
 }
 return clamp(1.-(workshop?2.341:2.59)*sum/float(samples),.342,1.);
}
vec3 diffuseReturn(vec2 uv,vec3 p){
 float z=-p.z;
 if(z>43.)return vec3(1.,0.,0.);
 ivec2 size=textureSize(horizons,0);
 vec2 center=uv*vec2(size)-.5;
 ivec2 j=ivec2(round(center));
 vec3 estimate=vec3(0.);
 float weights=.000001;
 float slope=min(abs(dFdx(z))+abs(dFdy(z)),.031*z);
 float acceptance=.0033+.0037*z+1.81*slope;
 for(int y=-1;y<2;y++){
   for(int x=-1;x<2;x++){
     ivec2 at=clamp(j+ivec2(x,y),ivec2(0),size-ivec2(1));
     vec4 data=texelFetch(horizons,at,0);
     vec2 offset=vec2(at)-center;
     float dz=(z-data.w)/acceptance;
     float w=exp2(-dot(offset,offset)*.82-dz*dz);
     estimate+=data.xyz*w;
     weights+=w;
   }
 }
 return mix(vec3(1.,0.,0.),estimate/weights,smoothstep(.04,.54,weights));
}
vec3 curve(vec3 x){
 return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),.0,1.);
}
float middle(float a,float b,float c){
 return max(min(a,b),min(max(a,b),c));
}
float lockFocus(){
 vec2 d=pixel*2.7;
 float u=-cameraPoint(focalPoint).z;
 float h=middle(-cameraPoint(focalPoint-vec2(d.x,0.)).z,u,-cameraPoint(focalPoint+vec2(d.x,0.)).z);
 float v=middle(-cameraPoint(focalPoint-vec2(0.,d.y)).z,u,-cameraPoint(focalPoint+vec2(0.,d.y)).z);
 return clamp(middle(u,h,v),.242,120.);
}
vec3 portrait(vec2 uv,vec3 sharp,float dist,float focal,bool photograph){
 float delta=abs(1.-focal/max(.1,dist));
 float blur=photograph?.0169*max(0.,delta-.043)/max(.26,focal):.00636*smoothstep(.096,.55,delta);
 float footprint=min(photograph?.0123/pixel.y:100.,blur/pixel.y);
 if(footprint<.13)return sharp;
 vec3 total=sharp*.67;
 float weight=.67;
 vec2 dir=vec2(cos(.719*shutter),sin(.719*shutter));
 int taps=photograph?(samples>9?49:18):(samples>7?21:8);
 for(int i=1;i<=49;i++){
  if(i>taps)break;
  float r=sqrt((float(i)-.41)/float(taps));
  vec2 q=uv+pixel*(footprint*r)*dir;
  float z=-cameraPoint(q).z;
  float w=smoothstep(focal+.031,focal+.336,z);
  if(dist<focal)w=1.-smoothstep(focal-.254,focal+.042,z);
  vec3 c=texture2D(frame,q).rgb;
  w*=1.+.82*smoothstep(.977,3.,max(c.r,max(c.g,c.b)));
  total+=c*w;weight+=w;
  dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
 }
 return mix(sharp,total/weight,smoothstep(.22,1.63,footprint));
}
void main(){
 vec2 uv=coords;
 vec3 at=cameraPoint(uv);
 float seed=hash(gl_FragCoord.xy+shutter*vec2(.453,3.164));
 vec3 hdr=texture2D(frame,uv).rgb;
 if(grade==0){
   vec3 west=texture2D(frame,uv-vec2(pixel.x,.0)).rgb;
   vec3 east=texture2D(frame,uv+vec2(pixel.x,.0)).rgb;
   vec3 north=texture2D(frame,uv+vec2(.0,pixel.y)).rgb;
   vec3 south=texture2D(frame,uv-vec2(.0,pixel.y)).rgb;
   vec3 luma=vec3(.243,.634,.123);
   vec2 axis=vec2(dot(north-south,luma),dot(west-east,luma));
   float edge=length(axis);
   if(edge>.048){
     vec2 offset=axis/edge*pixel*.63;
     vec3 pair=texture2D(frame,uv-offset).rgb+texture2D(frame,uv+offset).rgb;
     hdr=mix(hdr,.5*pair,.57*smoothstep(.048,.421,edge));
   }
 }
 vec3 diffuse=indirect?diffuseReturn(uv,at):vec3(ambient(uv,at,seed),0.,0.);
 float ao=diffuse.x;
 bool lock=focalPoint.x>=0.;
 if(focusDistance>0.||lock){
   float focal=lock?lockFocus():focusDistance;
   hdr=mix(hdr,portrait(uv,hdr,-at.z,focal,lock),focusMix);
   float lift=lock?.64:1.;
   ao=mix(ao,1.,lift*focusMix*smoothstep(.064,.417,abs(1.-focal/max(.1,-at.z))));
 }
 float bright=max(hdr.x,max(hdr.y,hdr.z));
 float open=smoothstep(.61,1.42,bright);
 vec3 base=hdr*mix(ao,1.,open);
 vec3 flux=vec3(1.,.452,.142)*diffuse.y+vec3(.417,.761,1.)*diffuse.z;
 base+=flux*(.013+.31*sqrt(min(vec3(.823),hdr)))*(1.-open);
 if(!workshop){
   vec4 volume=texture2D(scattering,uv);
   base=base*(1.-clamp(volume.a,.0,.87))+volume.rgb;
 }
 vec3 hl=texture2D(haloA,uv).rgb*.081+texture2D(haloB,uv).rgb*.077+texture2D(haloC,uv).rgb*.117+texture2D(haloD,uv).rgb*.168;
 base+=hl*vec3(1.,.855,.771);
 float vg=dot(uv-.5,uv-.5);
 base*=(workshop?.847:.888)*(1.-(workshop?1.074:.774)*vg);
 float y=dot(base,vec3(.2126,.7152,.0722));
 vec3 m=mix(vec3(y),base,.947-.032*smoothstep(.1,2.7,y));
 if(!workshop){
   vec3 silver=vec3(dot(m,vec3(.267,.647,.086)));
   float hot=smoothstep(.257,1.37,y);
   m=mix(silver,m,.921-.047*hot);
   m*=mix(vec3(.967,1.032,1.06),vec3(1.073,.979,.908),smoothstep(.028,.721,y));
   m+=vec3(.0026,.0048,.0071)*exp(-6.16*y);
 }
 vec3 c=curve(max(vec3(.0),m*.709));
 c=mix(c,vec3(dot(c,vec3(.216,.718,.066))),-.068);
 c+=vec3(.002,.003,.0067);
 c=pow(max(c,vec3(.001)),vec3(.456));
 c+=vec3(workshop?.0066:.0087)*(hash(gl_FragCoord.yx+fract(time)*5.2)-.5);
 gl_FragColor=vec4(c,1.);
}
