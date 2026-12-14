attribute vec4 sizePos;
attribute vec4 tintSeed;
uniform float time, scalePx, dawn;
uniform mat4 sunSpace;
uniform sampler2D shade;
uniform vec3 sunlight;
uniform vec4 weatherField;
uniform vec4 current;
uniform sampler2D pools,cover;
uniform vec3 lantern;
uniform vec4 walkLight;
varying vec2 q;
varying vec4 light;
varying vec3 optics;

float sat(float v){return clamp(v,0.,1.);}
vec3 reflectedLight(vec3 p){
  ivec2 cell=ivec2(floor(.5*p.xy+vec2(16.)));
  vec3 radiance=vec3(0.);
  if(all(greaterThanEqual(cell,ivec2(0)))&&all(lessThan(cell,ivec2(32)))){
    for(int i=0;i<4;i++){
      ivec2 id=ivec2(cell.x*28+i*2,cell.y);
      vec4 source=texelFetch(pools,id,0);
      if(source.w<.00001)break;
      vec3 delta=p-source.xyz;
      float rr=dot(delta,delta);
      float atten=max(0.,1.-rr*source.w);
      if(atten>0.){
        vec3 col=texelFetch(pools,id+ivec2(1,0),0).rgb;
        radiance+=col*atten*atten/(.34+rr);
      }
    }
  }
  vec3 local=lantern-p;
  float dd=dot(local,local);
  radiance+=vec3(.826,.427,.167)*sat(1.-dd*.189)/(.423+dd);
  return min(vec3(1.76,1.343,.756),radiance*.587);
}
void main(){
  gl_Position=vec4(3.,3.,3.,1.);
  q=position.xy;light=vec4(0.);optics=vec3(0.);
  float dust=dawn*(1.-smoothstep(.0,.13,weatherField.x));
  float snow=max(weatherField.x,.097*dawn);
  float soft=weatherField.z;
  float span=sizePos.w;
  float phase=tintSeed.x*6.283185;
  float size=tintSeed.y;
  float speed=tintSeed.z;
  float rank=tintSeed.w;
  if(snow<.0001||rank>snow*1.41+.112)return;
  // A periodic volume in world space. Only invisible points at the boundary wrap.
  float a=phase+time*(.79+.86*size);
  float b=phase*5.12+time*(1.368+.693*speed);
  float c=.237*phase+.21*time;
  float carry=.62+.65*size;
  float fall=.371+.427*speed+.244*size;
  if (rank<.203) {
    // Suspended crystals have a lower terminal speed than clustered snowflakes.
    fall*=.276+.419*smoothstep(.011,.203,rank);
    carry*=.741;
  }
  vec3 delta=vec3(current.xy*carry, -time*fall);
  delta+=vec3(.178*sin(a)+.045*sin(b),.209*cos(a*.764+phase)+.087*sin(b*.71),.038*cos(b));
  vec3 relative=mod((sizePos.xyz+.5)*span+delta-cameraPosition,span)-.5*span;
  float d=length(relative);
  if(d>.496*span||d<.201)return;
  vec3 p=relative+cameraPosition;
  if(p.z<-.67)return;
  vec4 v=viewMatrix*vec4(p,1.);
  if(v.z>-.105)return;
  vec4 clip=projectionMatrix*v;
  if(any(greaterThan(abs(clip.xy),vec2(clip.w*1.13))))return;
  // Local pockets of higher density move with the breeze. Each flake fades on
  // a separate threshold rather than blinking when the front passes.
  float swirl=.153*sin(p.x*.637+p.y*.41+p.z*.411-time*.796)+.135*sin(p.y*.977-p.z*.617+time*.489)+.056*cos(c);
  float amount=snow*(.967+swirl);
  float reveal=smoothstep(rank-.115,rank+.058,amount)*smoothstep(.0,.121,snow);
  if(reveal<.001)return;
  vec2 ground=p.xy/100.+.5;
  float top=72.-90.*textureLod(cover,ground,0.).r;
  float elevation=p.z-top;
  if(elevation<.0)return;
  float depth=-v.z;
  float front=mix(.192,1.426,soft);
  float taper=(1.-smoothstep(.339*span,.495*span,d))*smoothstep(front,front+mix(.599,1.53,soft),depth);
  float coverage=taper*reveal*smoothstep(.0,.19,elevation);
  if(coverage<.001)return;
  // Project velocity onto the film plane for a short exposure. In the wind
  // each particle has its own mass and a small crosswise oscillation.
  vec3 velocity=vec3(current.zw*carry, -fall);
  velocity+=vec3(.178*(.79+.86*size)*cos(a)+.045*(1.368+.693*speed)*cos(b),
    -.209*.764*(.79+.86*size)*sin(a*.764+phase)+.06177*(1.368+.693*speed)*cos(.71*b),
    -.038*(1.368+.693*speed)*sin(b));
  vec3 screenVelocity=(viewMatrix*vec4(velocity,0.)).xyz;
  vec2 drift=screenVelocity.xy+v.xy*(screenVelocity.z/depth);
  float pixel=depth/max(1.,scalePx);
  float radius=(.00521+.01041*size*size)*(span<12.?1.012:1.227)*(.852+.194*snow);
  radius*=1.-dust*.542;
  float focus=1.-smoothstep(.61,2.053,depth);
  float feather=.0081*focus*depth;
  float width=max(pixel*1.62,radius+feather);
  float angle=phase*3.+time*(1.+speed);
  float lengthen=min(width*1.76,.0046*length(drift))*mix(1.,.51,soft);
  vec2 down=normalize(drift+vec2(.00003,.000013));
  vec2 across=vec2(down.y,-down.x);
  float shimmy=.86+.14*cos(angle);
  v.xy+=across*(q.x*width*shimmy)+down*(q.y*(width+lengthen));
  gl_Position=projectionMatrix*v;
  float farLight=1.-smoothstep(6.7,23.,depth);
  float fill=mix(.329,1.,smoothstep(.068,1.24,radius/pixel));
  float falloff=coverage*fill*(.597+.374*size)*(.897+.103*farLight);
  float defocus=1.-.424*focus;
  vec3 radiance=mix(vec3(.702,.917,1.183),vec3(.586,.767,.996),weatherField.y);
  vec3 ember=reflectedLight(p);
  radiance+=ember*.79;
  if(walkLight.w>0.){
    vec3 incoming=p-walkLight.xyz;
    float r2=dot(incoming,incoming);
    radiance+=vec3(1.,.51,.157)*walkLight.w*.63*(1.-smoothstep(.42,9.,r2))/(r2+.083);
  }
  if(dust>.0001){
     vec3 proj=(sunSpace*vec4(p,1.)).xyz*.5+.5;
     float sun=step(proj.z-.0004,textureLod(shade,proj.xy,0.).r);
     float shine=pow(.5+.5*cos(angle*1.349+speed*8.796),9.);
     float forward=pow(sat(dot(normalize(relative),sunlight)),2.171);
     vec3 point=vec3(4.752,2.711,.943)*(.617+forward*1.48);
     radiance+=sun*point*(.273+.727*shine)*dust;
     falloff*=mix(1.,(.289+.711*sun)*(.399+.601*shine),dust);
  }
  float tumble=.87+.13*cos(angle*1.59);
  light=vec4(radiance*tumble,falloff*defocus*(1.-soft*.29));
  optics=vec3(lengthen/(width+lengthen),focus,angle);
}
