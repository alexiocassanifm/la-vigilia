uniform sampler2D twill,alloy;
float between(float x,float edge,float w){
 return 1.-smoothstep(edge-.5*w,edge+.5*w,abs(x));
}
vec3 sett(vec2 p,vec3 tint){
 vec2 uv=mat2(.997,-.064,.064,.997)*p*vec2(4.829,4.87);
 vec2 a=abs(fract(uv+.5)-.5);
 float w=clamp(length(fwidth(uv)),.003,.131);
 float x=between(a.x,.159,w),y=between(a.y,.159,w);
 vec3 navy=vec3(.136,.191,.187);
 float line=between(a.x-.22,.026,w)+between(a.y-.22,.026,w);
 float broad=between(a.x-.397,.043,w)+between(a.y-.397,.043,w);
 vec3 col=mix(tint,navy,.49*(x+y));
 col*=1.-.527*min(.974,line);
 col=mix(col,vec3(.956,.829,.629),sat(broad*.43));
 float pin=between(a.x,.008,w)+between(a.y,.008,w);
 float gold=between(a.x-.312,.012,w)+between(a.y-.312,.012,w);
 return mix(col,vec3(.98,.693,.23),sat(.74*gold+.49*pin));
}
vec3 jacquard(vec2 uv,vec3 base){
 float w=clamp(fwidth(uv.y),.00041,.011);
 vec2 repeat=vec2(uv.x*10.,uv.y*5.91+.177);
 vec2 a=abs(fract(repeat+.5)-.5);
 float dist=abs(fract((uv.y-.077)*2.527+.5)-.5);
 float hem=between(dist,.219,w*3.);
 float ring=between(dist-.291,.024,w*3.)+between(dist-.376,.01,w*3.);
 vec3 c=mix(base,vec3(.216,.361,.322),hem);
 c=mix(c,vec3(.977,.816,.518),.834*ring);
 vec2 shape=vec2(a.x,dist*2.35);
 vec2 diam=abs(shape);
 float r=diam.x+diam.y;
 float border=between(r-.422,.039,w*8.);
 float center=between(r,.153,w*8.);
 float side=between(diam.x,.03,w*8.)*between(diam.y-.32,.121,w*8.);
 float star=between(diam.y,.032,w*8.)*between(diam.x-.32,.118,w*8.);
 c=mix(c,vec3(.952,.838,.639),.927*sat(border+center+star+side));
 float thread=between(abs(fract(uv.x*2.54+.5)-.5)-.43,.009,w*3.);
 return mix(c,vec3(.849,.684,.412),thread);
}
vec3 yarn(vec2 metre,vec3 col,int id,out vec2 slope){
 vec4 wool=texture2D(twill,metre*4.498);
 vec4 knit=texture2D(twill,metre*1.713+.456);
 if(id==69)col=sett(metre,col);
 if(id==70)col=jacquard(metre,col);
 float lint=smoothstep(.417,.88,wool.a*.649+knit.a*.437);
 slope=(wool.gb-.5)*1.31+(knit.gb-.5)*.331;
 float detail=.978+1.052*(wool.r-.53)+.441*(knit.r-.536);
 return col*detail*(1.+.118*lint)+.021*knit.a;
}
vec2 hammer(vec2 u,float wear,inout vec3 col,inout float rough){
 vec4 brushed=texture2D(alloy,u*2.812);
 vec4 base=texture2D(alloy,u*.953);
 float stain=smoothstep(.261,.816,.576*brushed.a+.731*base.a+.171*wear);
 float raw=smoothstep(.661,.853,base.r+.317*brushed.a);
 vec3 tarnish=mix(vec3(.407,.189,.084),vec3(.221,.362,.301),raw);
 col=mix(col,tarnish,.684*stain);
 col*=.914+.197*base.r+.137*(brushed.r-.414);
 rough=clamp(rough+.217*(base.r-.421)+.183*(brushed.r-.421)+.157*stain,.128,.84);
 return (brushed.gb-.5)*.154+(base.gb-.5)*.204;
}
