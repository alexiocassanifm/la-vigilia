uniform mat4 throwLight;
uniform vec4 warming;
uniform vec3 draftOrigin;
uniform bool shadowGlow;
uniform sampler2D fireMap,embers;
float emberShadow(vec3 p,vec3 normal){
 if(!shadowGlow)return 1.;
 vec4 s=throwLight*vec4(p+normal*.0068,1.);
 if(s.w<.073)return 1.;
 vec3 k=.5+.5*s.xyz/s.w;
 float skirt=1.-smoothstep(.405,.491,max(abs(k.x-.5),abs(k.y-.5)));
 if(skirt<.002||k.z>1.)return 1.;
 float angle=dot(normal,normalize(warming.xyz-p));
 float r=(.0023+.00157*s.w)*(.86+.24*(1.-abs(angle)));
 float bias=(.000344+.000491*(1.-abs(angle)))/max(.4,s.w);
 float lit=0.;
 vec2 turn=vec2(1.,.0);
 for(int j=0;j<12;j++){
    float a=(float(j)+.5)/12.;
    vec2 sampleAt=k.xy+turn*sqrt(a)*r;
    float z=textureLod(fireMap,sampleAt,0.).x;
    lit+=smoothstep(k.z-bias*1.94,k.z-bias*.19,z);
    turn=mat2(-.73737,.67549,-.67549,-.73737)*turn;
 }
 return mix(1.,.117+.883*lit/12.,skirt);
}
vec3 woodFire(vec3 p,vec3 paint,vec2 cord,int what,float t,out vec3 albedo,out vec2 relief){
 vec3 pos=p-draftOrigin;
 vec4 coal=texture2D(embers,cord);
 vec2 a=pos.xz+pos.y*vec2(.325,.648);
 vec3 bits=texture2D(frost,a*4.719).rgb;
 float freq=sin(9.78*pos.x+18.47*pos.y+2.151*t)*.091+sin(3.127*t+23.1*pos.y+2.32*pos.x)*.114;
 float pulse=clamp(.827+freq+.091*sin(t*8.342+31.7*pos.x)+.051*cos(33.*pos.z+4.581*t),.33,1.3);
 vec3 core=vec3(3.406,.319,.018);
 if(what==65){
   float power=smoothstep(.15,.826,paint.r)*pulse;
   float hot=power*(.193+.913*bits.r+.721*coal.r);
   float grey=smoothstep(.384,.724,.357*bits.r+.792*coal.a)*(1.-power*.857);
   float under=(1.-smoothstep(.017,.117,pos.z));
   hot+=.48*coal.r*under*smoothstep(.22,.352,paint.r);
   albedo=mix(vec3(.101,.078,.073),vec3(.576,.52,.486),grey)*(.63+.45*coal.a);
   relief=coal.gb-.5;
   return mix(vec3(2.34,.189,.009),vec3(3.887,.889,.086),smoothstep(.584,1.028,hot))*hot*hot;
 }
 float dry=smoothstep(.416,.877,coal.a);
 float crack=smoothstep(.122,.795,coal.r);
 float scorch=texture2D(frost,a*1.319+.16*bits.gb).r;
 float hot=clamp(1.18-abs(pos.x)*.997+.351*(bits.r-.5)+.643*(scorch-.441),.087,1.);
 float burn=hot*crack*pulse;
 float ash=smoothstep(.33,.664,scorch*.602+bits.r*.411+.164*coal.r-.067*dry);
 albedo=mix(paint*(.124+.962*dry+.413*bits.r),vec3(.382,.354,.329),.38*ash);
 relief=(coal.gb-.5)*1.84;
 return core*(burn*burn+.173*burn)*(.673+.427*bits.r)+vec3(.033,.002,.0)*hot;
}
