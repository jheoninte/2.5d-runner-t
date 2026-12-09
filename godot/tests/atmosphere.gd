extends SceneTree
var failed=false
var checks:Array=[]
func _initialize():call_deferred('run')
func verify(ok,label):
	checks.append({'name':label,'passed':ok});print(('PASS ' if ok else 'FAIL ')+label)
	if not ok:failed=true
func run():
	var app=load('res://godot/main.tscn').instantiate();root.add_child(app);app.set_process(false);app.set_physics_process(false);app.save.muted=true;app.set_mute();app.start_stage(0)
	var v=app.view;var options=app.options();options.high=true;options.effects=true;v.update_art(0,options)
	verify(v.camera.projection==Camera3D.PROJECTION_PERSPECTIVE and abs(v.camera.fov-35.)<.001,'stage 01 uses the requested 35-degree perspective camera')
	verify(v.environment.tonemap_mode==Environment.TONE_MAPPER_ACES and abs(v.environment.ambient_light_energy-.25)<.001,'ACES and low navy ambient are the persistent stage 01 grade')
	var projected=true
	for point in [Vector2(0,0),Vector2(1280,0),Vector2(0,720),Vector2(1280,720),Vector2(620,640),Vector2(1180,640)]:
		projected=projected and v.camera.unproject_position(Vector3(point.x/40.,18.-point.y/40.,0)).distance_to(point)<.01
	verify(projected,'perspective retains the source collision-plane projection across the full board')
	var aligned=true
	for pose in [[Vector2(16,7.35),1.],[Vector2(13.114754,6.02459),1.22],[Vector2(18.885246,6.02459),1.22]]:
		v.camera.position=Vector3(pose[0].x,pose[0].y,v.camera_distance(pose[1]))
		for entry in v.painted_layers:
			v.depth_pose(entry.node,entry.origin,Vector3.ONE)
			aligned=aligned and v.camera.unproject_position(entry.node.global_position).distance_to(v.camera.unproject_position(Vector3(16,7.35,0)))<.015
		for entry in v.projected_decorations:
			v.depth_pose(entry.node,entry.origin,entry.scale)
			var origin=entry.origin;var reference=Vector3(origin.x+origin.z*.22,origin.y-origin.z*.3,0)
			aligned=aligned and v.camera.unproject_position(entry.node.global_position).distance_to(v.camera.unproject_position(reference))<.015
	verify(aligned,'enlarged depth plates and their energy/light anchors stay aligned at both compact camera bounds')
	v.update_art(0,options)
	var forward=RenderingServer.get_current_rendering_method()=='forward_plus'
	verify(v.environment.volumetric_fog_enabled==forward and v.environment.fog_enabled!=forward,'high quality selects volumetric fog only when the active renderer supports it')
	options.high=false;v.update_art(0,options)
	verify(not v.environment.volumetric_fog_enabled and v.environment.fog_enabled and v.environment.fog_mode==Environment.FOG_MODE_DEPTH,'balanced mode uses the depth-fog fallback')
	options.effects=false;v.update_art(0,options);verify(not v.environment.volumetric_fog_enabled and not v.environment.fog_enabled and not v.environment.glow_enabled,'effects-off removes added fog and bloom')
	var file=FileAccess.open('res://artifacts/godot/atmosphere-report.json',FileAccess.WRITE);file.store_string(JSON.stringify({'checks':checks,'failed':failed,'renderer':RenderingServer.get_current_rendering_method()},'  '));file.close()
	app.queue_free();await process_frame;await process_frame;quit(1 if failed else 0)
