extends Node3D
const Cape=preload('res://godot/render/cape.gd')
var model:Node3D
var performance:Node3D
var body:Node3D
var head:Node3D
var cape
var arms:Array=[]
var legs:Array=[]
var knees:Array=[]
var jump_age=99.0
var land_age=99.0
var impact=0.0
var head_follow=0.0
var materials:Array=[]
var last_tick=0
func _ready():
	model=load('res://godot/assets/models/robot.glb').instantiate();add_child(model)
	performance=model.find_child('Performance',true,false);body=model.find_child('Body',true,false);head=model.find_child('Head',true,false)
	for i in 2:arms.append(model.find_child('Arm'+str(i),true,false));legs.append(model.find_child('Leg'+str(i),true,false));knees.append(model.find_child('Knee'+str(i),true,false))
	cape=Cape.new();cape.position.y=.4;body.add_child(cape)
	collect_materials(model)
func collect_materials(node):
	if node is MeshInstance3D:
		for i in node.mesh.get_surface_count():
			var m=node.get_active_material(i)
			if m is StandardMaterial3D and m.albedo_color.r>.65 and m.albedo_color.b>.4:
				var own=m.duplicate();node.set_surface_override_material(i,own);materials.append(own)
	for child in node.get_children():collect_materials(child)
func event(code,data):
	if code in [1,19]:jump_age=0
	if code==2:land_age=0;impact=clamp(data,.3,1.)
func update_pose(w,dt,time,animate,arrival):
	if not is_instance_valid(model):return
	if w.t<last_tick:jump_age=99.;land_age=99.;head_follow=0.0
	last_tick=w.t;position=Vector3((w.x+13)/40,(720-w.y-34)/40,0);visible=not w.dead
	if dt>0:jump_age+=dt;land_age+=dt
	var grounded=w.onGround or w.t==0
	var stride=min(1.,abs(w.vx)/300) if grounded else 0.
	var swing=sin(time*14)*.6*stride if animate else 0.
	model.rotation.y=lerp_angle(model.rotation.y,.32*w.face,1.-exp(-dt*15)) if animate else .32*w.face
	model.rotation.z=PI if w.gdir==-1 else 0
	var sy=1.0;var tuck=0.0;var arms_out=0.0
	if animate:
		if not grounded:
			if jump_age<.045:sy=lerp(1.,.85,jump_age/.045)
			elif jump_age<.175:sy=lerp(1.19,1.0,smoothstep(0.,1.,(jump_age-.045)/.13))
			tuck=(1.-smoothstep(0.,210.,abs(w.vy)))*.65;sy-=tuck*.16;arms_out=.25+tuck
		elif land_age<.43:
			var u=land_age/.43;sy=1.-sin(u*PI*2.)*exp(-u*4.)*.4*impact
		body.position.y=.32+sin(time*(28 if stride else 2))*(.012 if stride else .008)
	else:body.position.y=.32
	sy=clamp(sy,.73,1.2);performance.scale=Vector3(1./sqrt(sy),sy,1./sqrt(sy));performance.rotation.z=-w.vx/300*.07 if animate else 0
	head_follow=lerpf(head_follow,(1.-sy)*.3,1.-exp(-dt*13));head.rotation.z=head_follow if animate else 0
	for i in 2:
		var sign_value=1 if i==0 else -1
		legs[i].rotation.x=swing*sign_value+tuck*.5;knees[i].rotation.x=-tuck*.9
		arms[i].rotation.x=-swing*.7*sign_value;arms[i].rotation.z=-sign_value*arms_out*.7
	cape.update_cloth(dt,{'t':w.t,'face':w.face,'vx':w.vx,'vy':w.vy,'onGround':grounded},animate)
	for m in materials:m.emission_enabled=arrival>0;m.emission=Color('#a4ffe0');m.emission_energy_multiplier=arrival*2
