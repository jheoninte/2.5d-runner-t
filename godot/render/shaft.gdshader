shader_type spatial;
render_mode unshaded,blend_add,depth_draw_never,cull_disabled;
uniform vec4 tint : source_color=vec4(.35,.58,.73,.15);
void fragment(){
 float band=pow(max(0.,sin(UV.x*3.14159)),3.);
 float f=band*smoothstep(0.,.32,UV.y)*(1.-smoothstep(.55,1.,UV.y));
 float dust=.88+.12*sin(UV.y*36.+UV.x*19.);
 ALBEDO=tint.rgb;EMISSION=tint.rgb*.28;ALPHA=f*tint.a*dust;
}
