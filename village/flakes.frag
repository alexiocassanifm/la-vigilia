varying vec2 q;
varying vec4 light;
varying vec3 optics;
void main(){
 vec2 d=abs(q);
 float h=optics.x;
 d.y=max(0.,d.y-h*.78)/(1.-h*.78);
 float r2=dot(d,d);
 if(r2>=1.)discard;
 float wobble=(q.x*q.y*sin(optics.z)+.5*(q.x*q.x-q.y*q.y)*cos(optics.z))*.196;
 float r=clamp(r2+wobble,.0,1.);
 float core=1.-smoothstep(.014,.847,r);
 float halo=1.-smoothstep(.016,.984,r);
 float opacity=mix(core*(.827+.173*core),halo*.647,optics.y);
 gl_FragColor=vec4(light.rgb,light.a*opacity);
}
