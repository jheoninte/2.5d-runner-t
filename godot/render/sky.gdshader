shader_type spatial;
render_mode unshaded,cull_disabled;
void fragment(){
 vec3 lower=vec3(.0025,.008,.017);vec3 upper=vec3(.019,.043,.066);
 vec3 col=mix(upper,lower,smoothstep(.08,.84,UV.y));
 float shafts=exp(-pow((UV.x-.41+UV.y*.09)*19.,2.))*.013+exp(-pow((UV.x-.66+UV.y*.05)*27.,2.))*.018;
 ALBEDO=col+vec3(.45,.75,1.)*shafts*(1.-UV.y);EMISSION=vec3(0.);
}
