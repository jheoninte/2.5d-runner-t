shader_type spatial;
render_mode blend_add,depth_draw_never,cull_disabled,unshaded,fog_disabled;
uniform vec4 tint : source_color=vec4(.66,.92,1.,1.);
uniform float intensity=1.35;
varying float kind;
void vertex(){kind=INSTANCE_CUSTOM.x;}
void fragment(){
 vec2 p=(UV-.5)*2.;float r=length(p);
 float soft=exp(-r*r*5.)*(1.-smoothstep(.65,1.,r));
 float star=exp(-abs(p.x)*43.-abs(p.y)*4.)+exp(-abs(p.y)*43.-abs(p.x)*4.);
 float shape=kind<.5?exp(-p.y*p.y*6.)*(1.-smoothstep(.6,1.,abs(p.x))):soft+star*(kind>1.5?.20:.35);
 vec3 color=mix(tint.rgb,vec3(.88,.98,1.),kind>1.5?.4:0.)*COLOR.rgb;
 ALBEDO=color*intensity;EMISSION=color*intensity*.6;
 ALPHA=clamp(shape*COLOR.a*tint.a,0.,1.);
}
