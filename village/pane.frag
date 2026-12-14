varying vec3 vWorld;
varying float materialId;
varying vec3 vNormalW;
varying vec3 vPaint;
varying vec2 vUV;
uniform sampler2D frost,rime;
uniform samplerCube radiance;
uniform bool flip;
uniform float time;
uniform vec4 weatherField,polar,silverPane;
uniform float dawn;
uniform sampler2D roomColour,silver;
uniform vec2 glassFoot;
uniform mat4 silverSpace;
uniform bool captureGlass;
uniform vec4 fogCloth[24];
uniform float recent;
float hash(vec2 p){
 vec3 r=fract(p.xyx*vec3(.1031,.1021,.0973));
 r+=dot(r,r.yzx+33.33);
 return fract((r.x+r.y)*r.z);
}
float sat(float v){return clamp(v,0.,1.);}
void main(){
 int kind=int(floor(materialId+.5));
 if(flip&&vWorld.z<-.571)discard;
 vec3 v=cameraPosition-vWorld;
 float d=length(v);
 v/=max(.001,d);
 vec3 n=normalize(vNormalW);
 vec3 across=vec3(-n.y,n.x,0.);
 vec2 uv=vUV;
 if(kind==58){
   vec3 grain=texture2D(frost,uv*1.596).rgb;
   vec2 rim=abs(uv*2.-1.);
   float trapped=1.-smoothstep(.032,.292,1.-max(rim.x,rim.y)+.357*(grain.r-.5));
   vec3 ray=reflect(-v,normalize(n+.051*(grain-.5)));
   vec3 refl=textureCube(radiance,ray).rgb;
   float scatter=.313+.164*grain.r+.217*trapped+.31*pow(1.-sat(dot(v,n)),3.);
   vec3 col=vec3(1.,.518,.149)*(.572+.618*grain.r+.211*uv.y);
   col+=refl*.79;
   gl_FragColor=vec4(col,scatter);
   return;
 }
 if(dot(v,n)<0.)n=-n;
 vec2 grid=uv*vec2(round(4.*vPaint.g),3.);
 vec2 tile=fract(grid);
 vec2 corner=1.-abs(uv*2.-1.);
 float frame=min(corner.x,corner.y);
 vec2 pane=(1.-abs(tile*2.-1.));
 float edge=min(pane.x,pane.y);
 vec2 co=uv+vPaint.b;
 vec3 cloud=texture2D(frost,co*.917).rgb;
 vec3 salt=texture2D(frost,co*2.381).rgb;
 vec3 crys=texture2D(frost,co*6.157).rgb;
 float seed=hash(floor(grid)+vec2(8.531,63.121)*vPaint.b);
 float rim=1.-smoothstep(.0,.433,frame-.724*(cloud.r-.5)-.194*(salt.r-.5));
 float icing=(1.-smoothstep(.02,.23,edge+.44*(salt.r-.5)+.29*(crys.r-.5)));
 vec2 signs=step(vec2(.5,.253),vec2(seed,fract(13.71*seed)))*2.-1.;
 vec2 leaf=(tile-.5)*signs;
 // The putty hides part of each light. Let the ice reach inwards from its visible rim.
 vec2 tangent=vec2(1.032)+vec2(.046+.074*seed,.035+.081*fract(seed*4.77));
 leaf*=tangent+smoothstep(.22,.489,abs(leaf))*.029;
 leaf+=vec2(seed-.5,fract(seed*67.32)-.5)*.038+.037*(salt.gb-.5);
 vec2 u=1.-abs(1.-abs(.5+leaf));
 vec2 ddx=dFdx(grid),ddy=dFdy(grid);
 vec4 dendrite=textureGrad(rime,u,ddx,ddy);
 vec2 bead=grid*vec2(.667,.75)+vec2(seed*3.,.27*seed);
 float slip=fract(.041*time+seed*46.93);
 float settle=smoothstep(.72,.814,slip)*.073+smoothstep(.811,.992,slip)*.017;
 vec4 dew=textureGrad(rime,bead+vec2(.0,settle),.712*ddx,.712*ddy);
 dew.a=mix(.53,dew.a,smoothstep(.03,.179,slip)*(1.-smoothstep(.928,.996,slip)));
 vec2 flow=vec2(uv.x*19.+vPaint.b,uv.y*1.815);
 float streak=texture2D(frost,flow).r;
 float wipe=0.;
 if(d<5.&&recent>.5){
   for(int i=0;i<24;i++){
     vec4 trace=fogCloth[i];
     float age=time-trace.w;
     if(age>31.5)break;
     if(age<-.001)continue;
     vec3 q=vWorld-trace.xyz;
     if(dot(q,q)>.531||abs(dot(n,q))>.018)continue;
     vec2 a=vec2(dot(q,across),q.z);
     float phase=smoothstep(.0,.275,age);
     float end=1.-smoothstep(7.5,26.,age+9.*(cloud.r-.5)+3.6*(salt.r-.5));
     float sweep=clamp(a.x,-.226,min(.223,-.226+.451*phase));
     a-=vec2(sweep,.056-2.51*sweep*sweep);
     float cloth=length(a*vec2(.94,1.))+.019*(crys.r-.53);
     float velvet=.953+.034*sin(591.*cloth)+.021*sin(1017.*cloth);
     wipe=max(wipe,(1.-smoothstep(.147,.192,cloth))*end*velvet);
   }
 }
 float chilly=sat(.67+.237*weatherField.x+.11*weatherField.y+.152*seed-.043*vPaint.r);
 float feather=smoothstep(.034,.709,dendrite.r);
 float frostLine=sat(.704+.51*(.666*rim+.471*icing+.026)-.313*smoothstep(.157,.489,edge));
 float frostMask=feather*frostLine*chilly*(1.-wipe*.817);
 float breath=sat(.341+.834*(cloud.r-.5)+.671*(salt.r-.514)+.23*(crys.r-.5)+.48*rim+.25*icing-.167*uv.y);
 float mist=(.036+.437*breath*breath+.103*icing+.062*rim+.124*max(.0,streak-.516))*chilly*(1.-.979*wipe);
 float drops=sat((.839*dew.a+.63*dendrite.a-.779)/.464)*sat(breath+.336)*(1.-wipe*.91);
 float near=1.-smoothstep(2.7,7.92,d);
 vec2 slope=(dendrite.gb-.5)*signs;
 vec2 meniscus=(dew.gb-.5)*drops;
 vec2 waviness=vec2(sin(uv.y*18.+vPaint.b*11.),cos(uv.x*26.+seed*.717));
 vec2 ripple=.0073*(tile-.5)+.0049*waviness+.013*(cloud.gb-.5);
 ripple+=.178*slope*frostMask+.243*meniscus+.025*(salt.gb-.5)*mist;
 vec3 bent=normalize(n+across*ripple.x+vec3(0.,0.,ripple.y));
 vec3 r=reflect(-v,bent);
 float fres=.081+.718*pow(1.-sat(dot(v,bent)),4.36);
 vec3 reflected=textureCube(radiance,r,.36+1.6*rim).rgb*.663;
 vec3 toPane=vWorld-silverPane.xyz;
 if(silverPane.w>.0&&abs(dot(toPane,n))<.021&&dot(toPane,toPane)<1.399){
   vec4 q=silverSpace*vec4(vWorld,1.);
   vec2 lookup=.5+.5*q.xy/max(.01,q.w)+vec2(-1.,1.)*ripple*.783;
   float valid=1.-smoothstep(.46,.498,max(abs(lookup.x-.5),abs(lookup.y-.5)));
   vec3 real=textureLod(silver,lookup,.11+3.717*mist+1.456*frostMask).rgb;
   reflected=mix(reflected,real,valid*silverPane.w);
 }
 float glint=pow(sat(dot(normalize(vec3(.29,.418,.86)),normalize(vec3(slope,1.)))),35.);
 float dropletLight=smoothstep(.128,.472,meniscus.y+.31*meniscus.x);
 vec3 cool=vec3(.479,.649,.822)+vec3(.033,.127,.089)*polar.x;
 vec3 warm=vec3(1.,.559,.249);
 cool+=dawn*vec3(.497,.207,.061);
 vec3 hue=mix(cool,warm,vPaint.r*(.245+.311*(1.-rim))*(gl_FrontFacing?1.:.34));
 vec3 frosted=hue*(.318+.279*salt.r+.184*crys.r+.282*frostMask)+vec3(.152,.199,.261)*glint;
 float veil=sat(mist+.836*frostMask);
 fres=sat(fres*(1.-.569*veil)+.084*drops);
 vec3 spec=min(vec3(2.79),reflected)*fres;
 spec+=vec3(.696,.861,1.0)*near*(.645*glint*frostMask+.756*dropletLight+.092*drops);
 vec3 colour=spec+frosted*veil;
 float alpha=sat(fres+veil);
 if(captureGlass&&near>.001){
   vec2 at=gl_FragCoord.xy*glassFoot;
   vec2 pixel=vec2(glassFoot.x/glassFoot.y,1.);
   vec2 delta=pixel*(ripple*.061*near+(.00117*streak-.0005)*vec2(.611,.422));
   vec2 offset=delta*min(1.,edge*15.);
   vec3 light=texture2D(roomColour,at+offset).rgb;
   if(veil>.026||drops>.035){
     float radius=(.0009+.0098*veil+.0007*drops)*near;
     vec2 a=radius*pixel;
     vec3 scatter=light*1.518;
     for(int i=0;i<8;i++){
       float phi=float(i)*2.39996+seed;
       vec2 tap=vec2(cos(phi),sin(phi))*sqrt((float(i)+.5)/8.);
       scatter+=texture2D(roomColour,at+offset+a*tap).rgb;
     }
     light=mix(light,scatter/9.518,min(.972,.046+1.66*veil));
   }
   vec3 filtered=light*vec3(.988,.996,1.)*(1.-alpha)+colour;
   float outAlpha=mix(alpha,1.,near);
   vec3 mixed=mix(colour,filtered,near);
   gl_FragColor=vec4(mixed/max(.001,outAlpha),outAlpha);
 }else gl_FragColor=vec4(colour/max(.001,alpha),alpha*(1.-smoothstep(20.,57.,d)*.5));
}
