extends RefCounted
## Painted depth planes plus live 3D light and energy. Only stage 01 selects this composition.
const PLATE=preload('res://godot/render/painted_plate.gdshader')
const FX={'core_power':3.4,'core_energy':4.2,'haze_outer':.34,'haze_inner':.22}
var v
func _init(stage):v=stage
func point(x,y,z):return Vector3(x/40.-z*.22,18.-y/40.+z*.3,z)
func build():
	for data in [['atmosphere',-29.,.60],['far-vaults',-24.,.74],['instrument-terraces',-15.,1.],['rooted-foreground',-7.5,1.]]:
		var plane=QuadMesh.new();plane.size=Vector2(38.4,25.6)
		var mat=ShaderMaterial.new();mat.shader=PLATE;mat.set_shader_parameter('artwork',load('res://godot/assets/observatory/'+data[0]+'.png'))
		mat.set_shader_parameter('exposure',.42 if data[0]=='far-vaults' else .48 if data[0]=='rooted-foreground' else .62)
		mat.set_shader_parameter('crystal_response',1. if data[0]=='rooted-foreground' else 0.)
		var pos=point(640,426,data[1]);var node=v.mesh_at(v.art,plane,pos,mat);node.name='Painted_'+data[0];node.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		v.painted_layers.append({'node':node,'origin':pos,'parallax':data[2]})
	var manifest=JSON.parse_string(FileAccess.get_file_as_string('res://godot/assets/observatory/manifest.json'))
	for site in manifest.sites:
		var root=Node3D.new();root.position=point(site.x,site.y,0.);v.art.add_child(root)
		v.mineral_sites.append({'root':root,'top':root.position.y+.075,'penetration':.075,'support_width':site.width/20.,'support_depth':1.7,'setting':'painted rock seam'})
		var light=OmniLight3D.new();light.position=point(site.x,site.y,-7.4)+Vector3(0,.35,1.);light.light_color=Color('#5bddd3');light.light_energy=.45;light.omni_range=2.4;light.light_volumetric_fog_energy=.45;v.art.add_child(light);v.accent_lights.append(light);v.track_depth(light)
	for i in 3:v.monument_states.append({'hero':i==1,'broken':i!=1,'segments':[76,184,81][i]})
	var center=point(647,286,-13.8)
	v.track_depth(v.energy(v.art,Vector2(1.85,1.85),center,'#b59bed',false,FX.core_power))
	v.track_depth(v.add_radiance(v.art,center+Vector3(0,0,.04),Vector2(5.6,5.6),'#9369dc',FX.haze_outer))
	v.track_depth(v.add_radiance(v.art,center+Vector3(0,0,.08),Vector2(2.2,2.2),'#d1b9ff',FX.haze_inner))
	var light=OmniLight3D.new();light.position=center+Vector3(0,0,2.);light.light_color=Color('#ae84e5');light.light_energy=FX.core_energy;light.omni_range=6.;light.light_volumetric_fog_energy=.35;v.art.add_child(light);v.accent_lights.append(light);v.track_depth(light)
	v.god_rays=load('res://godot/render/god_rays.gd').new(v)
	# Broad near-ground bounce joins the painted cool world and the live ivory protagonist.
	var bounce=OmniLight3D.new();bounce.position=point(150,560,3.);bounce.light_color=Color('#d7eee6');bounce.light_energy=.8;bounce.omni_range=7.;v.art.add_child(bounce)
