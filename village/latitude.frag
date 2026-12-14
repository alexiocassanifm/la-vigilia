// The planetarium uses two staggered star densities on three projection planes.
// Blending near a cube edge avoids a seam on the beams and cornices.
uniform vec4 exhibit;
uniform int roomNumber;
uniform vec3 workbench;
vec3 slide(vec2 st){
 vec3 p=fract(vec3(st.xyx)*vec3(.1031,.103,.0973));
 p+=dot(p,p.yzx+33.33);
 return fract((p.xxy+p.yxx)*p.zyx);
}
vec3 skyPrint(vec2 uv,float density,float threshold,float clock){
 vec2 p=uv*density;
 vec2 lo=floor(p);
 vec3 h=slide(lo+vec2(.513,density*3.721));
 vec2 a=fract(p)-.5-(h.xy-.5)*.711;
 float radius=.016+.061*h.y*h.y*h.y;
 float w=min(.17,max(.007,.73*length(fwidth(p))));
 float distance=length(a);
 float mask=1.-smoothstep(max(.001,radius-w),radius+w,distance);
 float bright=pow(sat(1.-distance*3.13),3.);
 vec2 r=abs(a);
 float spikes=exp(-196.*min(r.x,r.y))*sat(1.-4.42*max(r.x,r.y))*h.y*h.y;
 vec3 colour=mix(vec3(.443,.706,1.),vec3(1.,.809,.421),smoothstep(.46,.79,h.x));
 return step(threshold,h.z)*colour*(mask*(1.9+1.98*h.y)+bright*.527+spikes*1.39)*(.87+.13*sin(clock*1.47+31.*h.z));
}
vec3 lanternSlide(vec3 q,vec3 normal,float t){
 vec3 ray=q-vec3(.0,3.432,1.624);
 float len=length(ray);
 vec3 p=ray/max(.001,len);
 float a=.083*t;
 p.xy=mat2(cos(a),-sin(a),sin(a),cos(a))*p.xy;
 p.xz=mat2(.937,-.349,.349,.937)*p.xz;
 vec3 plane=abs(p);
 vec3 w=pow(plane,vec3(7.5));
 w/=max(.0001,w.x+w.y+w.z);
 vec3 result=vec3(0.);
 for(int i=0;i<3;i++){
   vec2 axis=i==0?p.yz:i==1?p.zx:p.xy;
   vec2 st=axis/max(.33,plane[i]);
   if(w[i]>.003){
     result+=w[i]*(skyPrint(st,7.921,.582,t)+.59*skyPrint(st+vec2(.629,.331),15.43,.616,t));
   }
 }
 float patina=texture2D(frost,p.xy*.541+vec2(p.z*.483,.169)).r;
 float cloud=texture2D(frost,p.xz*.169+p.y*.563).r;
 float arc=p.z+.118*sin(3.0*p.y+11.73*p.x+.021*t)+.43*(patina-.57);
 float band=exp(-arc*arc*23.1);
 vec3 haze=mix(vec3(.031,.091,.318),vec3(.027,.621,.768),patina)*band*(.14+.897*cloud*cloud);
 vec3 hue=mix(haze,vec3(.187,.069,.389),.23*patina)+vec3(.007,.029,.107);
 float projection=smoothstep(.647,1.691,len)*(.583+.415*abs(dot(normal,normalize(ray))));
 return (hue+result)*projection;
}

vec3 slip(vec3 base,float band,vec2 a,vec4 clay){
 float g=mod(band+5.,5.);
 vec3 col=g<.5?vec3(.11,.466,.517):g<1.5?vec3(.682,.105,.094):g<2.5?vec3(.118,.283,.571):g<3.5?vec3(.113,.441,.241):vec3(.921,.812,.638);
 vec3 line=g<3.5?vec3(1.,.777,.359):vec3(.189,.296,.543);
 float stripe=a.x*16.+.213*sin(a.y*56.549+.524*g);
 float zw=clamp(fwidth(stripe),.01,.36);
 float thread=1.-smoothstep(.063,.074+zw,abs(fract(stripe)-.5));
 float flower=smoothstep(.391,.446,a.x)*(1.-smoothstep(.566,.642,a.x));
 float wash=smoothstep(.821,.849,a.x-.019*sin(a.y*106.8))*.876;
 col=mix(col,line,.53*thread*(1.-flower));
 col=mix(col,base,wash*.619);
 return col*(.937+.083*clay.r)+vec3(.059,.071,.044)*flower;
}
