shader_type canvas_item;
uniform vec2 panel_size=vec2(300.,90.);
uniform float radius=12.;
uniform vec4 glass_tint : source_color=vec4(.13,.18,.25,.48);
void fragment(){
 vec2 p=(UV-.5)*panel_size;vec2 q=abs(p)-panel_size*.5+radius;
 float d=length(max(q,0.))+min(max(q.x,q.y),0.)-radius;
 float body=1.-smoothstep(-.7,.7,d);
 float stroke=smoothstep(-2.5,-1.2,d)*(1.-smoothstep(-.65,.4,d));
 float inner=exp(-abs(d+4.)*1.7)*.1;
 vec3 fill=glass_tint.rgb+vec3(.055,.065,.08)*(1.-UV.y);
 vec3 silver=mix(vec3(.55,.61,.67),vec3(.82,.86,.9),1.-UV.y);
 COLOR=vec4(mix(fill,silver,stroke*.75)+inner,body*mix(glass_tint.a,.74,stroke));
}
