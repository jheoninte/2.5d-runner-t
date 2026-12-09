shader_type spatial;
render_mode unshaded,blend_add,depth_draw_never,cull_disabled,fog_disabled;
uniform vec4 tint : source_color=vec4(.3,.15,.65,1.);
uniform float strength=.55;
uniform float clock=0.;
void fragment(){
 vec2 p=(UV-.5)*2.;float r=length(p);
 float falloff=exp(-r*r*4.8)*(1.-smoothstep(.55,1.,r));
 float uneven=.94+.06*sin(p.x*5.+p.y*3.+clock*.24);
 ALBEDO=tint.rgb;EMISSION=tint.rgb*strength;
 ALPHA=falloff*strength*uneven*tint.a;
}
