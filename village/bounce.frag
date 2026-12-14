varying vec2 coords;
uniform sampler2D depths,frame;
uniform vec2 pixel,principal,lens;
uniform float nearPlane,farPlane,shutter;
uniform int grade;
uniform bool workshop;

const float pi=3.14159265359;
float interleave(vec2 p){
 return fract(52.982173*fract(dot(vec2(.06711056,.00583715),p)));
}
vec3 reconstruct(vec2 uv) {
 float z=texture2D(depths,uv).r;
 float t=(nearPlane*farPlane)/(farPlane-z*(farPlane-nearPlane));
 return vec3((uv*2.-1.+principal)*lens,-1.)*t;
}
// Reconstruct a tangent on the same side of each depth discontinuity as the centre.
vec3 tangentAt(vec2 uv,vec2 du,vec3 p){
 vec3 a=p-reconstruct(uv-du),b=reconstruct(uv+du)-p;
 return abs(a.z)<abs(b.z)?a:b;
}
float integral(float h,float g,float cg,float sg){
 return .25*(cg-cos(2.*h-g)+2.*h*sg);
}
void main(){
 // The centre always coincides with a full-resolution depth texel.
 vec2 base=(floor(coords/pixel)+.5)*pixel;
 vec3 p=reconstruct(base);
 float z=-p.z;
 gl_FragColor=vec4(1.,0.,0.,z);
 if(z>43. || z<.057)return;
 vec3 tangent=tangentAt(base,vec2(pixel.x,0.),p);
 vec3 vertical=tangentAt(base,vec2(0.,pixel.y),p);
 vec3 n=cross(tangent,vertical);
 if(dot(n,n)<1.e-19)return;
 n=normalize(n);
 vec3 view=normalize(-p);
 vec3 right=normalize(vec3(view.z,0.,-view.x));
 vec3 top=cross(view,right);
 float fPixel=2.*lens.y*pixel.y*z;
 float radius=workshop?.312:mix(.479,.967,smoothstep(.53,6.,z));
 float limit=min(radius,125.*fPixel);
 float first=1.28*fPixel;
 float r=interleave(gl_FragCoord.xy)+shutter*.618034;
 int rings=grade==2?5:3;
 int steps=grade==2?5:4;
 float total=0.;
 float normalizer=0.;
 vec2 color=vec2(0.);
 float samples=0.;
 float plane=max(.00081,z*.00049);
 for(int j=0;j<5;j++){
   if(j>=rings)break;
   float t=(float(j)+fract(r))/float(rings);
   float phi=t*pi;
   vec2 axis=vec2(cos(phi),sin(phi));
   vec3 tangent=right*axis.x+top*axis.y;
   vec2 projected=tangent.xy+tangent.z*p.xy/z;
   float vn=max(.003,dot(n,view));
   float tn=dot(n,tangent);
   float len=length(vec2(vn,tn));
   float gamma=atan(tn,vn);
   float sg=tn/len,cg=vn/len;
   vec2 horizon=vec2(sg,-sg);
   float offset=fract(.376*float(j)+interleave(gl_FragCoord.yx+7.)+.2674*shutter);
   for(int k=0;k<5;k++){
     if(k>=steps)break;
     float f=(float(k)+offset)/float(steps);
     float reach=first+f*f*limit;
     vec2 stride=round(-projected*reach/fPixel)*pixel;
     for(int s=0;s<2;s++){
        vec2 uv=base+(s==0?stride:-stride);
        if(min(uv.x,uv.y)<=.0||max(uv.x,uv.y)>=1.)continue;
        vec3 delta=reconstruct(uv)-p;
        float len2=max(1.e-8,dot(delta,delta));
        float invDist=inversesqrt(len2);
        float above=dot(n,delta)-plane;
        if(above<=.0||len2>radius*radius)continue;
        float fade=1.-smoothstep(.028,.94,len2/(radius*radius));
        float hd=dot(view,delta)*invDist;
        float bias=smoothstep(.0,.239,above*invDist);
        horizon[s]=max(horizon[s],mix(s==0?sg:-sg,hd,fade*bias));
        // Gather broad warm and cool diffuse return. Narrow highlights are bounded.
        float amount=fade*above*invDist/(.891+13.8*len2);
        vec3 energy=texture2D(frame,uv).rgb;
        vec2 irradiance=vec2(max(.0,energy.r-.37*energy.b),max(.0,energy.b-.36*energy.r));
        color+=min(vec2(1.461),irradiance)*amount;
        samples+=amount;
     }
   }
   float plus=acos(clamp(horizon.y,-1.,1.));
   float minus=-acos(clamp(horizon.x,-1.,1.));
   // Positive-side horizon at grazing incidence starts at gamma + pi/2.
   float a=clamp(minus,gamma-pi*.5,.0);
   float b=clamp(plus,.0,gamma+pi*.5);
   total+=len*(integral(a,gamma,cg,sg)+integral(b,gamma,cg,sg));
   normalizer+=len*(cg+gamma*sg);
 }
 float visibility=clamp(total/max(normalizer,.03),.0,1.);
 float horizon=smoothstep(23.,43.,z);
 float ao=clamp(1.-1.164*(1.-visibility),.263,1.);
 vec2 bounce=color/max(float(steps*rings)*.891,samples*1.73+.14);
 gl_FragColor=vec4(mix(ao,1.,horizon),bounce*(1.-horizon),z);
}
