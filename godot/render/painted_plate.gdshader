shader_type spatial;
render_mode unshaded,blend_mix,depth_draw_never,cull_disabled;
uniform sampler2D artwork : source_color,filter_linear_mipmap,repeat_disable;
uniform float exposure=.62;
uniform float light_response=0.;
uniform float clock=0.;
uniform float arrival=0.;
uniform float crystal_response=0.;
void fragment(){
 vec4 color=texture(artwork,UV);vec2 pixel=UV*vec2(1536.,1024.)-vec2(128.,86.);
 float d=length(pixel-vec2(647.,286.));
 float violet=exp(-d*d/15000.)*light_response;
 float mint=exp(-dot(pixel-vec2(1178.,600.),pixel-vec2(1178.,600.))/8000.)*light_response*(1.+arrival*.65);
 vec3 illumination=vec3(1.)+vec3(.32,.13,.63)*violet+vec3(.09,.5,.34)*mint;
 float vignette=1.-smoothstep(.29,.72,length((UV-.5)*vec2(1.,.72)))*.22;
 ALBEDO=color.rgb*exposure*illumination*vignette;
 EMISSION=color.rgb*(vec3(.22,.09,.46)*violet+vec3(.05,.30,.18)*mint)*.22;
 float crystal=max(0.,color.g-color.r-.045)*smoothstep(.22,.62,color.g)*crystal_response*light_response;
 EMISSION+=vec3(.10,.9,.73)*crystal*3.5;
 ALPHA=color.a;
}
