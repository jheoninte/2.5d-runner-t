shader_type spatial;
uniform vec4 stone_color : source_color=vec4(.2,.29,.36,1.);
uniform sampler2D mineral_grain : source_color,repeat_enable,filter_linear_mipmap;
uniform sampler2D detail_normal : hint_normal,repeat_enable,filter_linear_mipmap;
uniform float weather=1.;
varying vec3 world_position;
varying vec3 world_normal;
float hash(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float noise3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
void vertex(){world_position=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;world_normal=MODEL_NORMAL_MATRIX*NORMAL;}
void fragment(){
 vec3 p=world_position;vec3 w=pow(abs(normalize(world_normal)),vec3(4.));w/=max(dot(w,vec3(1.)),.001);
 vec3 grain=texture(mineral_grain,p.yz*.6).rgb*w.x+texture(mineral_grain,p.xz*.6).rgb*w.y+texture(mineral_grain,p.xy*.6).rgb*w.z;
 float erosion=noise3(p*1.8)*.7+noise3(p*7.7)*.3;
 float stain=smoothstep(.53,.78,noise3(p*vec3(1.4,.14,1.3)));
 vec3 color=stone_color.rgb*(.75+erosion*.42)*mix(vec3(1.),grain,weather*.4)*COLOR.rgb;
 float moss=smoothstep(.61,.78,noise3(p*2.1))*smoothstep(.25,.8,normalize(world_normal).y)*weather;
 float depth_haze=(1.-smoothstep(-24.,-3.,world_position.z))*.30;
 ALBEDO=mix(color,vec3(.055,.085,.064),moss*.25)*(1.-stain*.13*weather)*(1.-depth_haze);
 EMISSION=vec3(.026,.052,.075)*depth_haze;
 ROUGHNESS=.88+erosion*.1;METALLIC=.025;
 NORMAL_MAP=texture(detail_normal,UV*1.7).rgb;NORMAL_MAP_DEPTH=.18*weather;
}
