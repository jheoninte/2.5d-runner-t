extends RefCounted
## One fixed MultiMesh batch: a steady corona, detached light segments and drifting motes.
const SHADER=preload('res://godot/render/beacon_vfx.gdshader')
const OFFSET=Vector3(-.224,.393,-.015)
const TUNE={'segments':32,'motes':12,'balanced_segments':16,'balanced_motes':6,'life':.24,'mote_life':.40,'halo_size':.52,'halo_alpha':.28,'arrival_halo_alpha':.18,'trail_alpha':.48,'mote_alpha':.55,'intensity':1.35,'width':.075,'spacing':.075,'teleport':1.8,'max_segment':.6,'light_energy':.38,'light_range':1.5,'lamp_energy':3.8}
var v
var node:MultiMeshInstance3D
var light:OmniLight3D
var lamp:StandardMaterial3D
var base_lamp_energy=1.0
var previous=Vector3.ZERO
var sample_position=Vector3.ZERO
var initialized=false
var last_tick=-1
var cursor=0
var mote_cursor=0
var serial=0
var segments:Array=[]
var motes:Array=[]
func _init(stage):
	v=stage
	var mesh=QuadMesh.new();mesh.size=Vector2.ONE
	var mm=MultiMesh.new();mm.transform_format=MultiMesh.TRANSFORM_3D;mm.use_colors=true;mm.use_custom_data=true;mm.mesh=mesh;mm.instance_count=1+TUNE.segments+TUNE.motes
	var mat=ShaderMaterial.new();mat.shader=SHADER;mat.set_shader_parameter('intensity',TUNE.intensity)
	node=MultiMeshInstance3D.new();node.name='HeadBeaconTrail';node.multimesh=mm;node.material_override=mat;node.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF;v.art.add_child(node)
	for i in mm.instance_count:
		mm.set_instance_transform(i,Transform3D(Basis.from_scale(Vector3.ZERO),Vector3.ZERO));mm.set_instance_color(i,Color(1,1,1,0));mm.set_instance_custom_data(i,Color(2. if i==0 else 0. if i<=TUNE.segments else 1.,0,0,0))
	for i in TUNE.segments:segments.append({'age':99.,'a':Vector3.ZERO,'b':Vector3.ZERO,'width':TUNE.width})
	for i in TUNE.motes:motes.append({'age':99.,'position':Vector3.ZERO,'velocity':Vector3.ZERO,'size':.06})
	light=OmniLight3D.new();light.light_color=Color('#9ceaff');light.light_energy=TUNE.light_energy;light.omni_range=TUNE.light_range;light.light_volumetric_fog_energy=0.;light.shadow_enabled=false;v.art.add_child(light)
	for child in v.actor.head.get_children():
		if child is MeshInstance3D and child.position.distance_to(OFFSET)<.005:
			var source=child.get_active_material(0)
			if source is StandardMaterial3D:lamp=source.duplicate();base_lamp_energy=lamp.emission_energy_multiplier;child.material_override=lamp
func clear():
	for p in segments:p.age=99.
	for p in motes:p.age=99.
	for i in range(1,node.multimesh.instance_count):node.multimesh.set_instance_color(i,Color(1,1,1,0))
	initialized=false;cursor=0;mote_cursor=0
func beacon_position():return v.art.to_local(v.actor.head.to_global(OFFSET))
func set_instance(i,position_value,size_value,angle,alpha,color=Color.WHITE):
	var basis=Basis.from_euler(Vector3(0,0,angle))*Basis.from_scale(Vector3(size_value.x,size_value.y,1.))
	node.multimesh.set_instance_transform(i,Transform3D(basis,position_value));node.multimesh.set_instance_color(i,Color(color.r,color.g,color.b,alpha))
func update(dt,options):
	var at=beacon_position()+Vector3(0,0,.035)
	if v.world.t<last_tick or (initialized and at.distance_to(previous)>TUNE.teleport):clear()
	last_tick=v.world.t
	var enabled=options.effects and v.actor.visible
	node.visible=enabled;light.visible=enabled;light.position=at
	if lamp:lamp.emission_energy_multiplier=TUNE.lamp_energy if options.effects else base_lamp_energy
	if not enabled:clear();return
	set_instance(0,at,Vector2.ONE*TUNE.halo_size,0.,TUNE.halo_alpha if not v.world.won else TUNE.arrival_halo_alpha)
	if options.reduced:
		clear();previous=at;initialized=true;return
	if not initialized:previous=at;sample_position=at;initialized=true
	var segment_budget=TUNE.segments if options.high else TUNE.balanced_segments
	var mote_budget=TUNE.motes if options.high else TUNE.balanced_motes
	cursor%=segment_budget;mote_cursor%=mote_budget
	var moving=abs(v.world.vx)>24. or (not v.world.onGround and abs(v.world.vy)>35.)
	if dt>0 and moving and not v.world.dead and not v.world.won:
		var delta=at-sample_position
		if delta.length()>=TUNE.spacing and delta.length()<=TUNE.max_segment:
			var p=segments[cursor];p.age=0.;p.a=sample_position;p.b=at;p.width=TUNE.width;cursor=(cursor+1)%segment_budget;serial+=1;sample_position=at
			if serial%2==0:
				var mote=motes[mote_cursor];mote.age=0.;mote.position=at;mote.velocity=Vector3(sin(serial*2.4)*.15,.16+fposmod(serial*.37,.2),0);mote.size=.055+fposmod(serial*.17,.055);mote_cursor=(mote_cursor+1)%mote_budget
		elif delta.length()>TUNE.max_segment:sample_position=at
	elif not moving:sample_position=at
	previous=at
	for i in segments.size():
		var p=segments[i];p.age+=dt;var fade=max(0.,1.-p.age/TUNE.life)
		var d=p.b-p.a;var midpoint=(p.a+p.b)*.5
		set_instance(i+1,midpoint,Vector2(max(d.length()+.045,.045),p.width*(.45+fade*.55)),atan2(d.y,d.x),fade*fade*TUNE.trail_alpha if i<segment_budget else 0.,Color(.82,.94,1.))
	for i in motes.size():
		var p=motes[i];p.age+=dt;p.position+=p.velocity*dt;var fade=max(0.,1.-p.age/TUNE.mote_life)
		set_instance(1+TUNE.segments+i,p.position,Vector2.ONE*p.size*(.5+fade*.5),0.,fade*fade*TUNE.mote_alpha if i<mote_budget else 0.)
