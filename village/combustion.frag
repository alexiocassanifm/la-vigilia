precision highp sampler3D;
varying vec2 coords;
uniform sampler2D back,solids,frost;
uniform sampler3D t0,t1,vortices;
uniform vec3 eye;
uniform mat3 rayBasis;
uniform vec2 nearFar;
uniform vec4 optics;
uniform int grade;
uniform float phase,amount,shimmer,height,pulse;
float sat(float x){return clamp(x,0.,1.);}
float depthAt(vec2 uv){
 float z=texture2D(solids,uv).r;
 return nearFar.x*nearFar.y/(nearFar.y-z*(nearFar.y-nearFar.x));
}
vec3 planck(float temp){
 vec3 warm=mix(vec3(.91,.011,.0006),vec3(1.,.312,.013),smoothstep(.084,.639,temp));
 vec3 hot=mix(vec3(1.,.31,.014),vec3(1.,.721,.246),smoothstep(.601,.971,temp));
 return temp<.64?warm:hot;
}
void main(){
 vec3 background=texture2D(back,coords).rgb;
 gl_FragColor=vec4(background,1.);
 vec3 ray=rayBasis*vec3((coords*2.-1.+optics.zw)/optics.xy,-1.);
 float scale=length(ray);
 vec3 dir=ray/scale;
 float tall=height*(.998-.078*shimmer+.123*pulse);
 vec3 lo=vec3(-.651,-.285,-.002),hi=vec3(.651,.275,1.05*tall+.11);
 vec3 inv=1./(dir+vec3(.0000001));
 vec3 s0=(lo-eye)*inv,s1=(hi-eye)*inv;
 vec3 enter=min(s0,s1),leave=max(s0,s1);
 float a=max(.0,max(enter.x,max(enter.y,enter.z)));
 float b=min(leave.x,min(leave.y,leave.z));
 if(a>=b)return;
 float seen=depthAt(coords)*scale;
 b=min(b,seen);
 if(a>=b)return;
 vec3 seed=fract(gl_FragCoord.xyy*vec3(.15315316,.1136947,.112301));
 seed+=dot(seed,seed.zyx+31.827);
 float dither=fract((seed.x+seed.y)*seed.z);
 float spacing=(grade==2?.00511:grade==1?.00754:.0186)*(1.+.38*smoothstep(2.82,5.1,a));
 int steps=min(grade==2?144:grade==1?88:35,int(ceil((b-a)/spacing)));
 float stepLength=(b-a)/float(steps);
 float transmission=1.;
 vec3 colour=vec3(.0);

 vec3 dims=vec3(1./1.26,1./.525,1./(1.05*tall));
 vec3 x=(eye+(a+stepLength*(.289+.422*dither))*dir)*dims+vec3(.5,.5,.0);
 vec3 dx=dir*dims*stepLength;
 for(int k=0;k<144;k++){
   if(k>=steps||transmission<.096)break;
   vec3 q=x;
   x+=dx;
   q.y+=.049*(1.-smoothstep(.138,.52,q.z));
   q.z-=.006*smoothstep(.03,.286,q.z);
   float lift=.44+.56*smoothstep(.061,.471,q.z);
   vec3 drift=vec3(.039*phase,.122*phase,-.573*phase);
   vec3 field=q*vec3(1.307,.406,.509)+drift;
   vec4 pulse1=textureLod(vortices,field,.0)-.5;
   vec4 pulse2=textureLod(vortices,(field-.26*drift).yzx*2.667+.032*pulse1.zxy,.0)-.5;
   vec3 folds=pulse1.xyz+.321*pulse2.zxy;
   q+=folds*vec3(.059,.127,.097)*lift;
   q.x+=q.z*(.013*sin(4.11*phase-q.z*4.)+.016*cos(2.237*phase-q.z*4.));
   float delta=(.007+.031*lift)*smoothstep(.044,.27,q.z);
   // Follow the rising gas backwards and forwards to interpolate in its moving frame.
   float u=textureLod(t0,q-vec3(.0,.0,delta*amount),.0).r;
   float v=textureLod(t1,q+vec3(.0,.0,delta*(1.-amount)),.0).r;
   float volume=mix(u,v,amount);
   if(volume<.091)continue;
   float gain=1.082+.241*pulse1.w+.129*pulse2.w;
   float temp=sat(gain*volume);
   float high=smoothstep(.247,.897,q.z);
   temp*=1.-high*.198;
   float body=smoothstep(.212,.314,temp);
   float oxygen=1.-.782*smoothstep(.571,.913,temp);
   float sheet=1.-smoothstep(.012,.094,abs(temp-.462));
   float tau=stepLength*body*temp*oxygen;
   vec3 tint=planck(temp);
   float inlets=(1.-smoothstep(.115,.257,q.z))*(1.-smoothstep(.24,.536,temp));
   tint=mix(tint,vec3(.183,.216,.637),inlets*.815);
   colour+=transmission*tau*tint*(6.34+53.36*temp+29.164*sheet);

   transmission*=exp(-tau*8.717);
 }
 // Displace only what is behind the hot air. Silhouettes crossing the opening stay still.
 vec3 p=eye+dir*(.53*a+.47*b);
 vec2 uv=vec2(p.x+.39*p.y,p.z-.863*phase);
 vec2 ripple=(textureLod(frost,uv*1.472,.5).gb-.5)*.8+(textureLod(frost,uv*3.781+vec2(.071,.486)*phase,.1).gb-.5)*.32;
 float zone=(1.-smoothstep(.41,.638,abs(p.x)))*smoothstep(.14,.491,p.z)*(1.-smoothstep(.654,1.102,p.z/tall));
 zone*=smoothstep(.04,.31,b-a);
 vec2 shifted=coords+optics.xy*ripple*(.00566*zone/max(.59,a));
 if(depthAt(shifted)*scale>a+.015)background=texture2D(back,shifted).rgb;
 colour*=1.+pulse*.184;
 gl_FragColor=vec4(background*transmission+colour,1.);
}
