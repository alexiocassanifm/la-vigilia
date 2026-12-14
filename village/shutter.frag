varying vec2 coords;
uniform sampler2D present,past,geometry;
uniform vec2 pixel;
uniform mat4 previous;
uniform vec2 clipping;
uniform float retention;
vec3 ycocg(vec3 c){
 return vec3(.25*c.r+.5*c.g+.25*c.b,.5*c.r-.5*c.b,-.25*c.r+.5*c.g-.25*c.b);
}
vec3 unpackColor(vec3 c){
 return vec3(c.x+c.y-c.z,c.x+c.z,c.x-c.y-c.z);
}
float linearize(float depth){
 return clipping.x/(clipping.y-depth*(clipping.y-clipping.x));
}
void main(){
 float depth=texture2D(geometry,coords).x;
 vec4 old=previous*vec4(coords*2.-1.,depth*2.-1.,1.);
 vec3 ref=old.xyz/max(.0001,old.w)*.5+.5;
 vec3 current=texture2D(present,coords).rgb;
 // Store logarithmic distance so that an R16F history alpha has enough
 // precision to reject surfaces behind the foreground at every scale.
 float packedZ=log2(max(.041,linearize(depth)*clipping.y));
 if(retention<.001||old.w<=.0||any(lessThan(ref.xy,vec2(.0)))||any(greaterThan(ref.xy,vec2(1.)))){
   gl_FragColor=vec4(current,packedZ);
   return;
 }
 vec4 stored=texture2D(past,ref.xy);
 float predicted=log2(max(.041,linearize(clamp(ref.z,0.,1.))*clipping.y));
 float surface=1.-smoothstep(.021,.164,abs(stored.w-predicted));
 vec3 low=vec3(2.),high=vec3(-2.),average=vec3(0.),squared=vec3(0.);
 vec3 crossFilter=vec3(0.);
 for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){
   vec3 c=ycocg(texture2D(present,coords+vec2(float(x),float(y))*pixel).rgb);
   average+=c;squared+=c*c;
   low=min(low,c);high=max(high,c);
   if(x==0||y==0)crossFilter+=c*.2;
 }
 average/=9.;
 vec3 spread=sqrt(max(vec3(.0),squared/9.-average*average));
 low=max(low,average-1.42*spread)-.0035;
 high=min(high,average+1.42*spread)+.0035;
 vec3 history=ycocg(stored.rgb);
 vec3 c=ycocg(current);
 vec3 centre=.5*(low+high);
 vec3 displacement=history-centre;
 vec3 unit=abs(displacement)/max(vec3(.0001),.5*(high-low));
 vec3 clipped=centre+displacement/max(1.,max(max(unit.x,unit.y),unit.z));
 float motion=length((coords-ref.xy)/pixel);
 float moving=abs(c.x-history.x);
 float stable=1.-smoothstep(.041,.312,moving);
 float reactive=smoothstep(.031,.214,abs(history.x-clipped.x));
 float weight=retention*mix(.64,1.,stable)*(1.-.497*reactive);
 weight*=mix(.18,1.,surface)*(1.-.339*smoothstep(1.23,34.,motion));
 vec3 outColor=mix(c,clipped,weight);
 outColor+=.077*(c-crossFilter);
 gl_FragColor=vec4(clamp(unpackColor(outColor),.0,1.),packedZ);
}
