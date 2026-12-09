shader_type spatial;
render_mode blend_add,depth_draw_never,cull_disabled,unshaded,fog_disabled;
uniform vec4 ray_color : source_color=vec4(.45,.78,1.,.45);
uniform float intensity : hint_range(0.,5.)=.85;
uniform float top_fade : hint_range(.01,1.)=.15;
uniform float bottom_fade : hint_range(.01,1.)=.65;
uniform float edge_fade : hint_range(.01,.5)=.35;
uniform float speed : hint_range(0.,2.)=.25;
uniform float ray_density : hint_range(1.,20.)=5.;
// The application clock freezes under pause, reduced motion and still-scenery settings.
uniform float ray_clock=0.;
void fragment(){
 float vertical=smoothstep(0.,top_fade,UV.y)*(1.-smoothstep(1.-bottom_fade,1.,UV.y));
 float horizontal=smoothstep(0.,edge_fade,UV.x)*(1.-smoothstep(1.-edge_fade,1.,UV.x));
 float wave1=sin(UV.x*ray_density*3.14159265+ray_clock*speed)*.5+.5;
 float wave2=sin(UV.x*ray_density*1.6*3.14159265-ray_clock*speed*.7)*.5+.5;
 float streaks=mix(.6,1.,wave1*wave2);
 ALBEDO=ray_color.rgb*COLOR.rgb*intensity;
 ALPHA=clamp(vertical*horizontal*streaks*ray_color.a*COLOR.a,0.,1.);
}
