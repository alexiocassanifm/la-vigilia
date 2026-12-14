// Silk-screened wrapping paper. UVs are in metres on each individual panel.
float paperPrint(vec2 uv,vec3 ink){
 vec2 cell=uv*10.61;
 cell.x+=.5*mod(floor(cell.y),2.);
 vec2 q=fract(cell)-.5;
 float line=max(.015,min(.3,length(fwidth(uv))*7.43));
 float r=length(q);
 float angle=atan(q.y,q.x);
 float leaf;
 if(ink.g>ink.r){
  vec2 p=abs(q);
  leaf=1.-smoothstep(.0,line,abs(p.x+p.y-.411)-.021);
  leaf+=1.-smoothstep(.117,.128+line,r*(1.63-.43*cos(4.*angle)));
 }else if(ink.r>1.91*ink.g){
  float n=mod(angle+.523598,1.047197)-.523598;
  vec2 t=r*vec2(cos(n),abs(sin(n)));
  float stem=max(t.x-.313,t.y-.016);
  float branch=max(max(abs(t.y+.72*(.156-t.x))-.019,t.y-.078),t.x-.254);
  leaf=1.-smoothstep(.0,line,min(stem,branch));
 }else{
  leaf=1.-smoothstep(.077,.087+line,r*(1.3-.518*cos(6.*angle)));
  leaf+=1.-smoothstep(.0,line,abs(length(q)-.266)-.012);
 }
 return min(1.,leaf)*(1.-smoothstep(.081,.279,line));
}
