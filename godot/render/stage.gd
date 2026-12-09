extends Node3D
const Robot=preload('res://godot/render/robot.gd')
const Energy=preload('res://godot/render/energy.gdshader')
const Shaft=preload('res://godot/render/shaft.gdshader')
const Sanctuary=preload('res://godot/render/sanctuary.gd')
const WeatheredSanctuary=preload('res://godot/render/weathered_sanctuary.gd')
const PaintedSanctuary=preload('res://godot/render/painted_sanctuary.gd')
const ATMOSPHERE={'ambient':.25,'sun':.6,'fog_density':.03,'ssao_radius':1.,'ssao_intensity':2.,'bloom':.20,'fov':35.}
var painted_layers:Array=[]
var projected_decorations:Array=[]
var perspective_camera=false
var clear_fog: FogVolume
var contact_fx
var god_rays
var head_fx
var mineral_sites:Array=[]
var monument_states:Array=[]
var accent_lights:Array=[]
var radiance_materials:Array=[]
var world
var art=Node3D.new()
var actor
var camera:Camera3D
var environment:Environment
var block_mesh:Mesh
var slate:StandardMaterial3D
var pale:StandardMaterial3D
var gold:StandardMaterial3D
var danger:StandardMaterial3D
var cyan:StandardMaterial3D
var dynamic:Dictionary={}
var hidden_spikes:Array=[]
var saws:Array=[]
var flying:Array=[]
var flying_warnings:Array=[]
var belt_marks:Dictionary={}
var lasers:Array=[]
var key_art:Array=[]
var tomb_art:Dictionary={}
var exit_root:Node3D
var portals:Array=[]
var energy_materials:Array=[]
var particles:GPUParticles3D
var sparks:GPUParticles3D
var arrival_rings:Array=[]
var arrival_age=99.0
var elapsed=0.0
var last_tick=0
var high_quality=true
var source_meshes=0
var camera_ready=false
func _ready():
	add_child(art);art.basis=Basis(Vector3.RIGHT,Vector3.UP,Vector3(.22,-.3,1))
	var asset=load('res://godot/assets/models/stone.glb').instantiate()
	block_mesh=first_mesh(asset).mesh;asset.free()
	pale=block_mesh.surface_get_material(0).duplicate();pale.albedo_color=Color('#b7b6a4');pale.roughness=.9;pale.vertex_color_use_as_albedo=true
	slate=pale.duplicate();slate.albedo_color=Color('#586c7d');gold=material('#ac8b4c',.42,.65)
	if world.lv.get('id',1)==1:
		pale.albedo_texture=load('res://godot/assets/observatory/limestone-albedo.png');pale.normal_texture=load('res://godot/assets/observatory/limestone-normal.png');pale.albedo_color=Color('#e4e6d9');pale.normal_scale=.4
		slate.albedo_texture=pale.albedo_texture;slate.normal_texture=pale.normal_texture;slate.albedo_color=Color('#899ca6');slate.normal_scale=.45
	danger=material('#aa5545',.3,.5,'#ec583e',1.5);cyan=material('#7bd1cd',.25,.3,'#3cbbbb',1.7)
	build_lighting();build_ruins();build_board();build_hazards()
	actor=Robot.new();actor.name='Robot';art.add_child(actor)
	build_particles();build_arrival();contact_fx=load('res://godot/render/contact_fx.gd').new(self)
	if perspective_camera:head_fx=load('res://godot/render/head_beacon.gd').new(self)
	print('GODOT_STAGE_READY id=%s board=32x18 native_3d=true monetization=none'%world.lv.get('id',1))
func first_mesh(node):
	if node is MeshInstance3D:return node
	for child in node.get_children():
		var found=first_mesh(child)
		if found:return found
	return null
func material(color,roughness=.8,metal=0.,emission='',strength=1.):
	var m=StandardMaterial3D.new();m.albedo_color=Color(color);m.roughness=roughness;m.metallic=metal
	if emission!='':m.emission_enabled=true;m.emission=Color(emission);m.emission_energy_multiplier=strength
	return m
func mesh_at(parent,mesh,position_value,mat=null,size=Vector3.ONE):
	var m=MeshInstance3D.new();m.mesh=mesh;m.position=position_value;m.scale=size
	if mat:m.material_override=mat
	parent.add_child(m);return m
func block(parent,size,at,mat=null):return mesh_at(parent,block_mesh,at,mat if mat else slate,size)
func sphere(parent,radius,at,mat):
	var mesh=SphereMesh.new();mesh.radius=radius;mesh.height=radius*2;mesh.radial_segments=24;mesh.rings=12
	return mesh_at(parent,mesh,at,mat)
func torus(parent,radius,tube,at,mat):
	var mesh=TorusMesh.new();mesh.inner_radius=radius-tube;mesh.outer_radius=radius+tube;mesh.rings=48;mesh.ring_segments=8
	var node=mesh_at(parent,mesh,at,mat);node.rotation.x=PI/2;return node
func energy(parent,size,at,color,is_portal=true,power=1.):
	var plane=QuadMesh.new();plane.size=size
	var mat=ShaderMaterial.new();mat.shader=Energy;mat.set_shader_parameter('tint',Color(color));mat.set_shader_parameter('portal',is_portal);mat.set_shader_parameter('power',power)
	energy_materials.append(mat);return mesh_at(parent,plane,at,mat)
func add_radiance(parent,at,size_value,color,strength):
	var plane=QuadMesh.new();plane.size=size_value
	var mat=ShaderMaterial.new();mat.shader=load('res://godot/render/light_haze.gdshader');mat.set_shader_parameter('tint',Color(color));mat.set_shader_parameter('strength',strength)
	var node=mesh_at(parent,plane,at,mat);node.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	radiance_materials.append({'node':node,'material':mat,'strength':strength});return node
func track_depth(node):
	projected_decorations.append({'node':node,'origin':node.position,'scale':node.scale})
func camera_distance(zoom=1.):
	return 21.3/(zoom*2.*tan(deg_to_rad(ATMOSPHERE.fov)*.5)) if perspective_camera else 42.
func depth_pose(node,origin,base_scale):
	if not perspective_camera:node.position=origin;node.scale=base_scale;return
	var z=origin.z;var factor=(camera.position.z-z)/camera.position.z
	var flat=Vector2(origin.x+z*.22,origin.y-z*.3);var center=Vector2(camera.position.x,camera.position.y)
	var pos=center+(flat-center)*factor
	node.position=Vector3(pos.x-z*.22,pos.y+z*.3,z);node.scale=base_scale*factor
func build_lighting():
	perspective_camera=world.lv.get('id',1)==1
	camera=Camera3D.new();camera.projection=Camera3D.PROJECTION_PERSPECTIVE if perspective_camera else Camera3D.PROJECTION_ORTHOGONAL;camera.fov=ATMOSPHERE.fov;camera.keep_aspect=Camera3D.KEEP_HEIGHT;camera.size=21.3;camera.position=Vector3(16,7.35,camera_distance());camera.near=.1;camera.far=150;add_child(camera);camera.current=true
	environment=Environment.new();environment.background_mode=Environment.BG_COLOR;environment.background_color=Color('#101f35')
	environment.ambient_light_source=Environment.AMBIENT_SOURCE_COLOR;environment.ambient_light_color=Color('#8ca6c4');environment.ambient_light_energy=.35
	environment.tonemap_mode=Environment.TONE_MAPPER_FILMIC;environment.tonemap_exposure=.95
	var sky=Sky.new();var sky_material=ProceduralSkyMaterial.new();sky_material.sky_top_color=Color('#3e6f94');sky_material.sky_horizon_color=Color('#96aabd');sky_material.ground_bottom_color=Color('#101d2c');sky.sky_material=sky_material;environment.sky=sky;environment.reflected_light_source=1
	environment.glow_enabled=true;environment.glow_intensity=.85;environment.glow_bloom=.08;environment.glow_hdr_threshold=1.25
	environment.fog_enabled=false
	if perspective_camera:
		environment.ambient_light_color=Color('#0d1b2a');environment.ambient_light_energy=ATMOSPHERE.ambient
		environment.tonemap_mode=Environment.TONE_MAPPER_ACES
		environment.glow_blend_mode=Environment.GLOW_BLEND_MODE_SCREEN;environment.glow_hdr_threshold=1.;environment.glow_bloom=ATMOSPHERE.bloom
		environment.fog_mode=Environment.FOG_MODE_DEPTH;environment.fog_light_color=Color('#1a3a4a');environment.fog_light_energy=.7;environment.fog_density=.03;environment.fog_sky_affect=0.
		environment.fog_depth_begin=camera.position.z+2.;environment.fog_depth_end=camera.position.z+37.;environment.fog_depth_curve=1.4
	if RenderingServer.get_current_rendering_method()=='forward_plus':
		environment.ssao_enabled=true;environment.ssao_radius=.3;environment.ssao_intensity=.85
		environment.ssil_enabled=true;environment.ssil_intensity=.35
		environment.volumetric_fog_enabled=true;environment.volumetric_fog_density=.0001;environment.volumetric_fog_albedo=Color('#6f98b5')
		if perspective_camera:
			environment.ssao_radius=ATMOSPHERE.ssao_radius;environment.ssao_intensity=ATMOSPHERE.ssao_intensity
			environment.volumetric_fog_density=ATMOSPHERE.fog_density;environment.volumetric_fog_albedo=Color('#1a3a4a');environment.volumetric_fog_emission=Color('#081826');environment.volumetric_fog_emission_energy=.2;environment.volumetric_fog_length=84.;environment.volumetric_fog_ambient_inject=.15
			clear_fog=FogVolume.new();clear_fog.size=Vector3(80,50,38);clear_fog.position=Vector3(16,7.35,18.5)
			var clear_material=FogMaterial.new();clear_material.density=-ATMOSPHERE.fog_density;clear_fog.material=clear_material;add_child(clear_fog)
		if world.lv.get('id',1)!=1:
			var volume=FogVolume.new();volume.size=Vector3(46,24,18);volume.position=Vector3(16,9,-15)
			var fog=FogMaterial.new();fog.density=.009;fog.albedo=Color('#5480a1');fog.emission=Color(.001,.003,.006);volume.material=fog;add_child(volume)
	var env=WorldEnvironment.new();env.environment=environment;add_child(env)
	var sun=DirectionalLight3D.new();sun.rotation_degrees=Vector3(-43,-28,0);sun.light_color=Color('#e8edf0');sun.light_energy=1.3;sun.light_angular_distance=.65;sun.shadow_enabled=true;sun.directional_shadow_max_distance=72;sun.shadow_normal_bias=2.5;sun.shadow_blur=3.;add_child(sun)
	var rim=DirectionalLight3D.new();rim.rotation_degrees=Vector3(-20,135,0);rim.light_color=Color('#7fc5f7');rim.light_energy=.65;add_child(rim)
	if perspective_camera:sun.light_energy=ATMOSPHERE.sun;rim.light_energy=.3
	for data in [[Vector3(5,6,-1),'#4eb0e2',2.0],[Vector3(17,9,-2),'#9272e9',2.5],[Vector3(28,5,0),'#67d8b3',2.0]]:
		var light=OmniLight3D.new();light.position=data[0];light.light_color=Color(data[1]);light.light_energy=data[2]*(.3 if world.lv.get('id',1)==1 else 1.);light.omni_range=9;art.add_child(light)
func build_ruins():
	if world.lv.get('id',1)==1:PaintedSanctuary.new(self).build()
	else:Sanctuary.new(self).build()
func set_background_shadows(node):
	if node is GeometryInstance3D:node.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF;source_meshes+=1
	for child in node.get_children():set_background_shadows(child)
func multi_blocks(transforms,mat,mesh_override=null):
	if transforms.is_empty():return
	var mm=MultiMesh.new();mm.transform_format=MultiMesh.TRANSFORM_3D;mm.use_colors=true;mm.mesh=mesh_override if mesh_override else block_mesh;mm.instance_count=transforms.size()
	for i in transforms.size():
		mm.set_instance_transform(i,transforms[i]);var at=transforms[i].origin;var shade=.94+sin(at.x*31.+at.y*19.+at.z*7.)*.065;mm.set_instance_color(i,Color(shade,shade,shade))
	var node=MultiMeshInstance3D.new();node.multimesh=mm;node.material_override=mat;art.add_child(node)
func build_board():
	var static_blocks=[];var static_tops=[];var boundaries=[]
	for i in 576:
		var k=int(world.lv.kind[i]);var c=i%32;var r=int(i/32)
		if not k:continue
		var at=Vector3(c+.5,17.5-r,-.86);var edge=r==0 or not world.lv.kind[i-32]
		if k==1:
			if r==0 or c==0 or c==31:
				for course in 2:boundaries.append(Transform3D(Basis.from_scale(Vector3(.985,.477,1.72)),at+Vector3(0,course*.49-.245,0)))
			if edge and r>0:static_tops.append(Transform3D(Basis.from_scale(Vector3(.998,.11,1.8)),at+Vector3(0,.445,0)))
		else:
			var node=Node3D.new();node.position=Vector3(c+.5,17.5-r,0);art.add_child(node);dynamic[i]=node
			block(node,Vector3(.985,.95,1.72),Vector3(0,0,-.86),gold if k==11 else slate)
			if edge:block(node,Vector3(.998,.1,1.8),Vector3(0,.45,-.86),gold if k==9 else pale)
			if k==7 or k==8:block(node,Vector3(.023,.012,1.6),Vector3(0,.505,-.8),material('#26343f'))
			if k==2:
				for offset in [-.25,0,.25]:
					var line=block(node,Vector3(.025,.65,.01),Vector3(offset,0,.005),gold);line.rotation.z=.3
			if k==10:
				belt_marks[i]=[]
				for x in [-.3,0,.3]:
					var mark=Node3D.new();mark.position=Vector3(x,.51,-.3);node.add_child(mark);belt_marks[i].append(mark)
					for side in [-1,1]:
						var line=block(mark,Vector3(.15,.03,.035),Vector3(-.04,0,side*.045),gold);line.rotation.y=side*.65
			if k==11:
				for x in [-.3,0,.3]:block(node,Vector3(.035,.8,.035),Vector3(x,0,.02),cyan)
	# Running bond courses stop at every changing/empty cell. The authoritative top never moves.
	for r in range(1,18):
		var c=1
		while c<31:
			if world.lv.kind[r*32+c]!=1:c+=1;continue
			var begin=c
			while c<31 and world.lv.kind[r*32+c]==1:c+=1
			for course in 2:
				var cursor=float(begin)
				while cursor<c-.001:
					var width=min(1.15+fposmod(cursor*2.37+course*.63+r*.31,1.)*.8,c-cursor)
					static_blocks.append(Transform3D(Basis.from_scale(Vector3(width-.022,.477,1.72)),Vector3(cursor+width*.5,17.5-r+course*.49-.245,-.86)));cursor+=width
	multi_blocks(static_blocks,slate);multi_blocks(static_tops,pale)
	var dark_stone=slate.duplicate();dark_stone.albedo_color=Color('#1d3344');multi_blocks(boundaries,dark_stone)
func spike(at,flip=false):
	var group=Node3D.new();group.position=at;art.add_child(group)
	for offset in [-.25,0,.25]:
		var cone=CylinderMesh.new();cone.top_radius=0;cone.bottom_radius=.16;cone.height=.55;cone.radial_segments=4
		var n=mesh_at(group,cone,Vector3(offset,-.16,0),danger)
		if flip:n.rotation.z=PI;n.position.y=.16
	return group
func door(at):
	var group=Node3D.new();group.position=at;art.add_child(group)
	group.scale=Vector3(1.22,1.36,1.)
	for side in [-1,1]:
		for row in 4:block(group,Vector3(.23,.29,.9),Vector3(side*.83,row*.29+.13,-.57),slate)
	for i in 13:
		var a=float(i)/12*PI
		var outer=block(group,Vector3(.22,.23,.92),Vector3(cos(a)*.83,sin(a)*.83+1.,-.55),slate);outer.rotation.z=a-PI/2
	for side in [-1,1]:
		for row in 3:block(group,Vector3(.24,.34,.7),Vector3(side*.61,row*.32+.18,-.25),slate)
	for i in 9:
		var a=float(i)/8*PI
		var n=block(group,Vector3(.25,.28,.72),Vector3(cos(a)*.61,sin(a)*.61+1.,-.25),gold if i==4 else slate);n.rotation.z=a-PI/2
	block(group,Vector3(1.47,.12,1.02),Vector3(0,.01,-.2),pale)
	var glow=material('#93e3d0',.4,.1,'#64d7b4',3.8 if perspective_camera else 2.6)
	for side in [-1,1]:
		for i in 4:
			var rune=block(group,Vector3(.025,.095,.018),Vector3(side*.59,.19+i*.23,.14),glow);rune.rotation.z=side*.28
	energy(group,Vector2(1.13,1.48),Vector3(0,.75,.13),'#75ffd0',true,3.6 if perspective_camera else 2.15)
	add_radiance(group,Vector3(0,.78,.09),Vector2(2.9,3.3),'#6bceb3',.38)
	add_radiance(group,Vector3(0,.7,.2),Vector2(1.65,2.2),'#b6ffe2',.32)
	var light=OmniLight3D.new();light.position=Vector3(0,.8,.65);light.light_color=Color('#7bffd0');light.light_energy=4.2 if perspective_camera else 3.2;light.omni_range=4;light.light_volumetric_fog_energy=.35;group.add_child(light);accent_lights.append(light)
	return group
func build_hazards():
	for i in world.lv.spikes.size():
		var s=world.lv.spikes[i];spike(Vector3(floor(s.x/40)+.5,17.5-floor(s.y/40),0),world.lv.spikeFlip[i])
	for hs in world.lv.hspikes:hidden_spikes.append(spike(Vector3(hs.col+.5,17.5-hs.row,0),hs.flip))
	for m in world.lv.movers:
		var group=Node3D.new();art.add_child(group);saws.append(group)
		torus(group,.31,.055,Vector3.ZERO,gold);sphere(group,.18,Vector3.ZERO,danger)
		for i in 10:
			var a=float(i)/10*TAU;var n=block(group,Vector3(.14,.14,.12),Vector3(cos(a)*.34,sin(a)*.34,0),danger);n.rotation.z=a
	for z in world.lv.zspikes:
		flying.append(spike(Vector3.ZERO))
		var warning=material('#e46b4b');warning.transparency=BaseMaterial3D.TRANSPARENCY_ALPHA;warning.albedo_color.a=.12;warning.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
		flying_warnings.append(block(art,Vector3(30,.035,.015),Vector3(16,17.2-z.row,.16),warning))
	for key in world.lv.keys:
		var root=Node3D.new();root.position=Vector3(key.col+.5,17.5-key.row,0);art.add_child(root);key_art.append(root)
		torus(root,.18,.04,Vector3(0,.1,0),gold);block(root,Vector3(.07,.3,.08),Vector3(0,-.15,0),gold)
	for laser in world.lv.lasers:lasers.append(block(art,Vector3(.15,.86,.12),Vector3(laser.col+.5,17.5-laser.row,.1),danger))
	for p in world.lv.portals:
		var root=Node3D.new();root.position=Vector3(p.col+.5,17.5-p.row,0);art.add_child(root);portals.append(root)
		energy(root,Vector2(.9,1.2),Vector3.ZERO,'#72cfff' if p.id==0 else '#d48cff',true)
	for zone in world.lv.zones:
		var plane=QuadMesh.new();plane.size=Vector2((zone.c1-zone.c0+1),(zone.r1-zone.r0+1))
		var mat=material('#324457');mat.transparency=BaseMaterial3D.TRANSPARENCY_ALPHA;mat.albedo_color.a=.16
		mesh_at(art,plane,Vector3((zone.c0+zone.c1+1)*.5,18-(zone.r0+zone.r1+1)*.5,-.12),mat)
	var e=world.lv.exit;exit_root=door(Vector3(e.x/40+.5,18-e.y/40-1.,0))
	for doors in [world.lv.fakes,world.lv.kdoors,world.lv.backDoors]:
		for d in doors:door(Vector3(d.x/40+.5,18-d.y/40-1.,0))
func build_particles():
	particles=GPUParticles3D.new();particles.amount=96;particles.lifetime=14;particles.preprocess=14;particles.visibility_aabb=AABB(Vector3(-3,0,-10),Vector3(38,19,14))
	var p=ParticleProcessMaterial.new();p.emission_shape=ParticleProcessMaterial.EMISSION_SHAPE_BOX;p.emission_box_extents=Vector3(17,8,4);p.gravity=Vector3(0,.015,0);p.initial_velocity_min=.01;p.initial_velocity_max=.04;p.scale_min=.02;p.scale_max=.045;p.color=Color(.4,.65,.7,.4)
	particles.process_material=p;var quad=QuadMesh.new();quad.size=Vector2(.045,.045);var mat=material('#9fe5df',1.,0.,'#5caaa2',.7);mat.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED;mat.billboard_mode=BaseMaterial3D.BILLBOARD_ENABLED;mat.vertex_color_use_as_albedo=true;quad.material=mat;particles.draw_pass_1=quad;particles.position=Vector3(16,9,-3);art.add_child(particles)
	sparks=GPUParticles3D.new();sparks.amount=32;sparks.lifetime=.55;sparks.one_shot=true;sparks.explosiveness=.95;sparks.emitting=false
	var sp=ParticleProcessMaterial.new();sp.direction=Vector3(0,1,0);sp.spread=80;sp.gravity=Vector3(0,-4,0);sp.initial_velocity_min=.4;sp.initial_velocity_max=2.;sp.scale_min=.025;sp.scale_max=.055;sp.color=Color('#c2ddcb');sparks.process_material=sp;sparks.draw_pass_1=quad;art.add_child(sparks)
func build_arrival():
	for i in 3:
		var ring=torus(art,.45,.014,Vector3.ZERO,cyan);ring.visible=false;arrival_rings.append(ring)
func reset_feedback():
	arrival_age=99.;sparks.emitting=false
	if contact_fx:contact_fx.clear()
	if head_fx:head_fx.clear()
	for ring in arrival_rings:ring.visible=false
	if actor:actor.jump_age=99.;actor.land_age=99.
func event(code,data,effects):
	actor.event(code,data)
	if code==4:arrival_age=0
	if effects and world.lv.get('id',1)==1:contact_fx.event(code,data)
	elif effects and code in [1,2,3,4,6,16,19,20]:
		sparks.position=Vector3((world.x+13)/40,(720-world.y-34)/40+.05,.25);sparks.restart()
func update_art(dt,options):
	if not actor:return
	var animate=options.effects and not options.reduced
	if world.t<last_tick:arrival_age=99
	last_tick=world.t
	if dt>0 and not options.reduced:elapsed+=dt
	if world.won:arrival_age+=dt
	var arrival=sin(clamp(arrival_age/.9,0.,1.)*PI) if world.won and options.effects else 0.
	var zoom=1.22 if DisplayServer.get_name()!='headless' and get_window().size.x<1100 else 1.0
	camera.size=21.3/zoom
	var target=Vector3(clamp((world.x+13)/40,16/zoom,32-16/zoom),clamp((720-world.y-17)/40,9/zoom,18-9/zoom),camera_distance(zoom))
	if zoom==1.:target=Vector3(16,9,camera_distance(zoom))
	target.y-=1.65/zoom
	if not camera_ready:camera.position=target;camera_ready=true
	else:camera.position=camera.position.lerp(target,1. if options.reduced else 1.-pow(.88,dt*60))
	camera.position.z=target.z
	actor.update_pose(world,dt,elapsed,animate,arrival)
	contact_fx.update(dt,options)
	if head_fx:head_fx.update(dt,options)
	for entry in painted_layers:
		var origin=entry.origin
		if options.ambient and not options.reduced:origin+=Vector3(camera.position.x-16,camera.position.y-7.35,0)*(1.-entry.parallax)
		depth_pose(entry.node,origin,Vector3.ONE)
		entry.node.material_override.set_shader_parameter('light_response',1. if options.effects else 0.)
		entry.node.material_override.set_shader_parameter('arrival',arrival)
	for entry in projected_decorations:depth_pose(entry.node,entry.origin,entry.scale)
	if god_rays:god_rays.update(dt,options)
	for i in dynamic:
		var node=dynamic[i];var k=int(world.lv.kind[i]);var visible_now=world.solid(i%32,int(i/32)) and not world.tomb[i]
		if k==3:visible_now=true
		if k==4:visible_now=bool(world.revealed[i])
		if k==6:
			var f=int(world.lv.fallerAt[i]);node.position.y=17.5-int(i/32)-world.fy[f]/40;visible_now=world.fstate[f]<2
		node.visible=visible_now
	for i in hidden_spikes.size():hidden_spikes[i].visible=world.hspike[i]>=0
	for i in saws.size():
		var m=world.lv.movers[i];saws[i].position=Vector3((world.moverX(m.col,world.t)+14)/40,17.35-m.row,0);saws[i].rotation.z=elapsed*5 if animate else 0
	for i in flying.size():
		var z=world.lv.zspikes[i];var age=world.zt[i];flying[i].visible=age>=0
		flying[i].position=Vector3((world.zX(z.dir,max(age,24))+18)/40,17.4-z.row,0);flying[i].scale=Vector3.ONE*(1. if age>=24 else .4)
		flying_warnings[i].visible=age>=0 and age<24
	for cell in belt_marks:
		var binding=int(world.lv.stage.bindingAt[cell]);var direction=world.stage.belts[binding] if binding>=0 and world.stage.belts[binding] else world.lv.belt[cell]
		for mark in belt_marks[cell]:mark.rotation.y=PI if direction<0 else 0
	for i in lasers.size():lasers[i].visible=world.laserActiveAt(i) or (world.laserEnabledAt(i) and world.laserPhaseAt(i)>=world.laserSafeAt(i)-world.laserWarningAt(i));lasers[i].scale.x=1. if world.laserActiveAt(i) else .15
	for i in key_art.size():key_art[i].visible=not bool(world.keyMask&(1<<i));key_art[i].rotation.y=elapsed*.8 if animate else 0
	for i in 576:
		if world.tomb[i] and not tomb_art.has(i):tomb_art[i]=block(art,Vector3(.99,.99,.9),Vector3(i%32+.5,17.5-int(i/32),-.1),gold)
		if tomb_art.has(i):tomb_art[i].visible=bool(world.tomb[i])
	if world.runStage>0:
		var from=world.lv.exit if world.runStage==1 else world.lv.runDest[world.runStage-2];var to=world.lv.runDest[world.runStage-1]
		var blend=smoothstep(0.,1.,float(world.runT)/24);exit_root.position=Vector3(lerp(from.x,to.x,blend)/40+.5,18-lerp(from.y,to.y,blend)/40-1,0)
	for mat in energy_materials:mat.set_shader_parameter('clock',elapsed);mat.set_shader_parameter('arrival',arrival)
	for entry in radiance_materials:
		entry.node.visible=options.effects;entry.material.set_shader_parameter('clock',elapsed)
	for light in accent_lights:
		if not light.has_meta('base_energy'):light.set_meta('base_energy',light.light_energy)
		light.light_energy=float(light.get_meta('base_energy'))*(1.+arrival*.55 if light.get_parent()==exit_root else 1.) if options.effects else 0.
	for i in arrival_rings.size():
		var ring=arrival_rings[i];ring.visible=arrival>0 and animate
		ring.position=exit_root.position+Vector3(0,.65,.3+i*.03);ring.scale=Vector3.ONE*(1.+clamp(arrival_age/.9,0.,1.)*(2.+i*.4))
	particles.emitting=animate and options.ambient;particles.visible=animate and options.ambient;particles.speed_scale=1 if dt>0 else 0;sparks.speed_scale=1 if dt>0 else 0
	if options.high!=high_quality:high_quality=options.high;environment.glow_enabled=high_quality and options.effects
	if RenderingServer.get_current_rendering_method()=='forward_plus':environment.ssao_enabled=options.high;environment.ssil_enabled=options.high;environment.volumetric_fog_enabled=options.high
	if perspective_camera:
		var volumetric=RenderingServer.get_current_rendering_method()=='forward_plus' and options.high and options.effects
		environment.volumetric_fog_enabled=volumetric;environment.fog_enabled=options.effects and not volumetric
		environment.fog_depth_begin=camera.position.z+2.;environment.fog_depth_end=camera.position.z+37.
		if clear_fog:clear_fog.visible=volumetric
	if not options.effects:environment.glow_enabled=false
	elif high_quality:environment.glow_enabled=true

