shader_type spatial;
render_mode cull_disabled;
uniform vec4 mineral : source_color=vec4(.12,.58,.65,1.);
void fragment(){
 float rim=pow(1.-max(dot(normalize(NORMAL),normalize(VIEW)),0.),3.);
 float vein=pow(max(0.,sin(UV.x*37.+UV.y*6.)),22.);
 float root=smoothstep(0.,.28,UV.y);
 ALBEDO=mineral.rgb*mix(.22,1.,root)*(1.+vein*.1);
 ROUGHNESS=.21;METALLIC=.15;SPECULAR=.7;CLEARCOAT=.65;
 EMISSION=mineral.rgb*(.1+rim*.3+vein*.09)*root;
}
