shader_type spatial;
render_mode unshaded,blend_mix,depth_draw_never,cull_disabled;
uniform vec4 tint : source_color=vec4(.6,.64,.64,.5);
uniform float life=1.;
uniform float seed=0.;
uniform bool glint=false;
void fragment(){
 vec2 p=(UV-.5)*2.;float r=length(p);
 float soft=exp(-r*r*4.)*(1.-smoothstep(.55,1.,r));
 float airy=.76+.24*sin(p.x*7.+seed+sin(p.y*9.+seed));
 float star=exp(-abs(p.x)*45.-abs(p.y)*3.)+exp(-abs(p.y)*45.-abs(p.x)*3.);
 ALBEDO=tint.rgb;EMISSION=glint?tint.rgb*(star*.9+soft*.2):vec3(0.);
 ALPHA=(glint?clamp(star+soft*.2,0.,1.):soft*airy)*tint.a*life;
}
