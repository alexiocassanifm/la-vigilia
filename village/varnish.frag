uniform mat4 plateBasis;
uniform sampler2D ink;
uniform vec3 deskLamp,plume,axis;
uniform vec4 creases;
uniform float outside;
uniform float dial,inkLine,glint,postage,swell;
varying vec2 mark;
varying vec3 dye,table,normalW,eyeDir;
varying float tag;
const float pi=3.14159265359;
float sat(float v){return clamp(v,0.,1.);}
float grain(vec2 p){
 vec3 t=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
 t+=dot(t,t.yzx+33.33);
 return fract((t.x+t.y)*t.z);
}
float rectDist(vec2 p,vec2 wh){
 vec2 d=abs(p)-wh;
 return min(0.,max(d.x,d.y))+length(max(d,0.));
}
float ruled(float d,float w,float blur){
 return 1.-smoothstep(w,w+blur,abs(d));
}
vec2 vertex(int i) {
 float q=1.570796327-.116-.628318531*float(i);
 float k=(i%2==1?.449:1.)*.01553375;
 return vec2(.060675325,.039168831)+vec2(cos(q),sin(q))*k;
}
float trail(vec2 p){
 float d=.4;
 vec2 a=vertex(0);
 for(int j=0;j<10;j++){
    vec2 b=vertex(j+1),e=b-a;
    vec2 u=p-a;
    float t=clamp(dot(u,e)/dot(e,e),0.,sat(inkLine*10.-float(j)));
    vec2 q=u-t*e;
    if(inkLine*10.>float(j))d=min(d,dot(q,q));
    a=b;
 }
 return sqrt(d);
}
float quillShadow(vec2 offset){
 vec2 a=plume.xy-plume.z*vec2(.781,-.479);
 vec2 corner=offset-a;
 vec2 w=axis.xy-axis.z*vec2(.781,-.479);
 float t=clamp(dot(corner,w)/max(dot(w,w),.00001),0.,.157);
 float height=plume.z+.77*t;
 float d=length(corner-w*t);
 float thick=.00011+.004*smoothstep(0.,.012,t)+.008*smoothstep(.04,.087,t);
 float penumbra=.00025+.156*height;
 float nib=exp(-length(corner)*872.);
 return max(.62*nib,.54*(1.-smoothstep(thick*.19,thick+penumbra,d))*thick/(thick+.68*penumbra))*(1.-smoothstep(1.944,2.38,dial));
}
float foldLight(vec2 p,float carat){
 vec4 shift=sin(creases*pi);
 vec4 d=vec4(.1115+p.x,.1115-p.x,.0715+p.y,.0715-p.y);
 vec4 blur=vec4(.00072)+.022*shift;
 vec4 size=vec4(.112,.111,.076,.088);
 vec4 x=vec4(abs(p.y)/.0715,abs(p.y)/.0715,abs(p.x)/.1115,abs(p.x)/.1115);
 vec4 footprint=max(vec4(0.),-cos(creases*pi)+shift*vec4(-.814,.814,.484,-.484))*size;
 vec4 dist=d-footprint*max(vec4(.048),1.-x*vec4(.962,.962,.803,.978));
 vec4 shadows=smoothstep(-blur,blur,-dist)*(1.-smoothstep(.0,.105,abs(dist)))*smoothstep(vec4(.001),vec4(.037),creases);
 float occ=max(max(shadows.x,shadows.y),max(shadows.z,shadows.w));
 return 1.-carat*occ;
}
void main(){
 int k=int(floor(tag+.5));
 if(k==7){
    float h=max(.0,swell);
    vec2 xy=table.xy+.92*vec2(.778,-.499)*h;
    float w=.0031+h*.394;
    float d=rectDist(xy,vec2(.1115,.0715));
    float ao=.59*(1.-smoothstep(-.68*w,w,d));
    vec4 q=vec4(-table.x,table.x,-table.y,table.y)-vec4(.1115,.1115,.0715,.0715);
    vec4 x=vec4(abs(table.y)/.0715,abs(table.y)/.0715,abs(table.x)/.1115,abs(table.x)/.1115);
    vec4 edge=vec4(.112,.111,.076,.088)*max(vec4(.0),1.-x*vec4(.962,.962,.803,.978))-q;
    vec4 sides=smoothstep(vec4(-.0038),vec4(.0024),edge)*smoothstep(vec4(-.002),vec4(.002),q)*(1.-smoothstep(vec4(0.),vec4(.324),creases));
    ao=max(ao,.54*max(max(sides.x,sides.y),max(sides.z,sides.w)));
    gl_FragColor=vec4(vec3(.032,.009,.002),ao*(1.-.56*smoothstep(0.,.088,h)));
    return;
 }
 if(k==9){
    vec2 a=(mark-.5)*vec2(.033,.175);
    float h=rectDist(a+vec2(.0016,-.00165),vec2(.0031,.071));
    gl_FragColor=vec4(vec3(.017,.003,.001),.69*(1.-smoothstep(-.001,.0083,h)));
    return;
 }
 vec3 P=cameraPosition-eyeDir;
 vec3 n=normalize(normalW)*(gl_FrontFacing?1.:-1.);
 vec3 V=normalize(eyeDir),L=normalize(deskLamp-P),M=normalize(vec3(-.72,.44,.342));
 vec3 H=normalize(V+L);
 float ndl=sat(dot(n,L));
 float nh=sat(dot(n,H));
 float rim=1.-sat(dot(V,n));
 float dust=grain(floor(mark.xy*vec2(2673.,1679.)))-.5;
 float decay=1.-.172*clamp(length(deskLamp-P)-.976,-.42,.651);
 float flash=1.+.014*cos(dial*4.76)+.021*sin(dial*2.83);
 vec3 light=vec3(.283,.211,.176)+vec3(1.069,.811,.542)*ndl*decay*flash+vec3(.161,.197,.238)*sat(dot(n,M));
 if(outside>.5){
   light=vec3(.397,.394,.508)+.791*ndl*vec3(1.,.817,.594)+.157*sat(dot(n,M));
 }
 vec3 outLight=vec3(0.);
 float spec=pow(nh,73.);
 vec3 gold=vec3(1.,.559,.096);
 if(k==2){
    vec3 printed=texture2D(ink,mark).rgb;
    vec2 center=table.xy-vec2(.060675325,.039168831);
    float range=length(center);
    vec3 glow=vec3(0.);
    if(range<.0235){
      float d=trail(table.xy);
      float revealed=(1.-smoothstep(.0141,.0168,range))*(1.-smoothstep(1.763,2.173,dial));
      revealed*=smoothstep(.00022,.0012,d);
      printed=mix(printed,vec3(.911,.797,.578),revealed*.96);
      float fire=(1.-smoothstep(1.941,2.848,dial));
      glow+=gold*(exp(-d*4230.)*4.724+exp(-d*971.)*.83)*fire;
      glow+=gold*(1.381*exp(-range*146.)+.11)*glint*(1.-smoothstep(.016,.023,range));
      glow+=vec3(.938,.433,.051)*glint*exp(-abs(range-.016*sat((dial-1.837)*2.1))*1833.);
    }
    float d=distance(plume.xy,table.xy);
    float nib=exp(-max(0.,plume.z-.0012)*1771.);
    float sparkle=sin(dial*27.)*.317+1.;
    outLight=printed*light*(1.-quillShadow(table.xy))*foldLight(table.xy,.56);
    outLight+=glow+nib*sparkle*(vec3(6.,4.89,2.13)*exp(-d*2705.)+gold*2.038*exp(-278.*d));
    outLight+=vec3(.05,.038,.019)*pow(nh,38.);
 }else if(k==0||k==1){
    vec2 p=table.xy;
    float bend=1.;
    vec3 tint=dye;
    if(k==1){
       float edge=min(min(mark.x,1.-mark.x)*(1.-.94*mark.y),1.-mark.y);
       bend=1.-.172*ruled(mark.y,.001,.04);
       bend*=1.-.167*ruled(edge,0.,.011);
       float thin=ruled(edge-.015,.0016,.0017);
       tint=mix(tint,vec3(.433,.214,.067),thin*.769);
       float border=ruled(edge-.025,.0012,.0015);
       tint=mix(tint,vec3(.573,.321,.117),.582*border);
       bend*=1.-.14*pow(mark.y,2.);
       if(!gl_FrontFacing){
          float d=length(p-vec2(0.,-.0052));
          float occlusion=1.-smoothstep(.012,.022,d);
          bend*=1.-.64*postage*occlusion;
       }
    }else{
       bend*=.714+.286*smoothstep(-.001,.006,rectDist(p,vec2(.096,.066)));
       bend*=foldLight(table.xy,.43);
    }
    if(k==1&&!gl_FrontFacing){
      float top=.0715-abs(p.y);
      float side=.1115-abs(p.x);
      float c=min(top,side);
      float along=top<side?p.x:p.y;
      float aa=max(.000073,fwidth(c)*.67);
      float fade=1.-smoothstep(.00076,.00196,aa);
      float edgeLine=ruled(c-.00291,.00019,aa)+.644*ruled(c-.00819,.000107,aa);
      vec2 pin=vec2(fract((along+.0045)/.009)-.5,(c-.00531)/.005134);
      float star=1.-smoothstep(.556,.558+aa*171.,sqrt(abs(pin.x))+sqrt(.69*abs(pin.y)));
      tint=mix(tint,vec3(.579,.241,.046),fade*.646*sat(edgeLine+star*1.23));
      float edgeWest=p.y-(.0715-.088*(1.-abs(p.x)/.1115));
      float edgeSouth= -p.y-(.0715-.076*(1.-abs(p.x)/.1115));
      if(creases.w>.973&&edgeWest<0.)bend*=1.-.544*exp(edgeWest*442.);
      if(creases.z>.966&&edgeSouth<0.&&edgeWest<0.)bend*=1.-.354*exp(edgeSouth*532.);
      bend*=1.-.179*exp(-abs(c)*386.);
    }
    float tooth=.054*sin((p.x+p.y*.23)*1628.)*cos((p.y-p.x*.23)*1578.);
    outLight=tint*light*bend*(1.+tooth*.353);
    outLight+=.036*spec;
 }else if(k==3||k==8){
    float rib=sin(mark.y*461.)*.194+.265*sin(mark.x*148.);
    float band=sat(n.z*.5+.5);
    vec3 edge=mix(vec3(.19,.084,.043),vec3(.66,.468,.378),band);
    vec3 reflected=reflect(-V,n);
    float window=pow(sat(dot(reflected,M)),17.);
    float stripe=exp(-abs(reflected.z-.18)*21.);
    vec3 shine=vec3(1.56,1.33,.79)*(1.7*pow(nh,57.)+2.724*pow(nh,217.));
    outLight=dye*(.37*light+edge+(.576*spec+.455*stripe+.833*window)*(.964+rib));
    outLight+=shine+(.067+.27*window)*pow(rim,2.);
    if(k==8){
       float edgeLight=ruled(mark.x-.437,.002,.023)*ruled(mark.y-.674,.17,.22);
       outLight*=1.-.53*edgeLight;
       outLight+=gold*2.37*(1.-smoothstep(2.,2.34,dial))*pow(1.-mark.y,5.);
    }
 }else if(k==5){
    float st=sin(648.*mark.y+.42*sin(mark.x*6.28));
    float barbs=sin(mark.y*1612.)+.473*sin(mark.y*2213.);
    vec3 tint=mix(dye,vec3(.136,.323,.34),smoothstep(.43,.88,mark.y));
    tint=mix(tint,vec3(.88,.588,.228),ruled(mark.y-.734,.023,.013));
    outLight=tint*(light+.054+vec3(.21,.158,.09)*pow(abs(dot(n,V)),1.57))*(.913+.07*st+.083*barbs);
    outLight+=vec3(.118,.115,.143)*pow(rim,3.);
 }else{
    float haze=k==6?.392:.083;
    outLight=dye*light+vec3(1.,.689,.449)*(spec*haze+.183*pow(nh,232.));
    if(k==6)outLight+=dye*vec3(.223,.092,.057)*pow(rim,2.);
    if(k==4)outLight*=.988+.041*sin(mark.x*62.+.16*sin(mark.y*23.));
 }
 gl_FragColor=vec4(max(vec3(.0),outLight*(1.+.041*dust)),1.);
}
