shader_type spatial;
render_mode unshaded, blend_add, depth_draw_never, cull_disabled;
uniform vec4 tint : source_color = vec4(.28,1.,.68,1.);
uniform float power=1.;
uniform float clock=0.;
uniform bool portal=true;
uniform float arrival=0.;
void fragment(){
 if(portal){
  vec2 q=(UV-.5)*2.;q.y=-q.y;
  float d=max(length(vec2(q.x,max(q.y-.12,0.)))-.74,-q.y-.93);
  float inside=1.-smoothstep(-.035,.035,d);
  float rim=exp(-abs(d)*29.);
  float flow=0.;
  for(int i=0;i<3;i++){
   float strand=q.x-sin(q.y*2.7+clock*.24+float(i)*2.1)*.32;
   flow+=exp(-strand*strand*190.)*.16*inside;
  }
  float veil=(.12+.018*sin(q.y*6.-clock*.3+sin(q.x*4.)))*inside;
  float core=exp(-q.x*q.x*6.)*inside*.22;
  ALBEDO=tint.rgb;EMISSION=mix(tint.rgb,vec3(.83,1.,.93),rim*.25)*(rim*2.2+flow+veil+core)*power*(1.+arrival*.65);
  ALPHA=clamp(rim+veil+flow*.3+core*.45,0.,1.)*tint.a;
 }else{
 vec2 p=(UV-.5)*2.;float r=length(p);float a=atan(p.y,p.x);
 float core=exp(-r*r*65.);
 float mist=exp(-r*r*5.5)*(1.-smoothstep(.7,1.,r));
 float warp=sin(a*3.+clock*.16)*.075+sin(a*7.-clock*.23)*.026;
 float shell=exp(-pow((r-.64-warp)*38.,2.))*(.2+.8*pow(.5+.5*sin(a*3.+clock*.18),2.));
 float arc=exp(-pow((r-.88-warp*.4)*65.,2.))*.27*(.5+.5*sin(a*5.+.8));
 float veins=0.;
 for(int i=0;i<5;i++){
  float t=float(i)*1.2566;float q=a-t-sin(r*13.+float(i)*2.+clock*.35)*.16;
  float dist=abs(atan(sin(q),cos(q)));
  veins+=exp(-dist*dist*1700.)*smoothstep(.06,.2,r)*(1.-smoothstep(.57,.78,r))*.35;
 }
 ALBEDO=tint.rgb;EMISSION=mix(tint.rgb,vec3(.85,.79,1.),core*.6)*(core*4.+mist*.14+shell*.75+arc+veins)*power;
 ALPHA=clamp(core+mist*.22+shell*.6+arc+veins,0.,1.)*tint.a;
 }
}
