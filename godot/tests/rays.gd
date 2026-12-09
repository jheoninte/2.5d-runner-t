extends SceneTree
var checks:Array=[]
var failed=false
func _initialize():call_deferred('run')
func verify(ok,label):
	checks.append({'name':label,'passed':ok});print(('PASS ' if ok else 'FAIL ')+label)
	if not ok:failed=true
func active(batch):
	var count=0
	for i in batch.multimesh.instance_count:
		if batch.multimesh.get_instance_color(i).a>.001:count+=1
	return count
func snapshot(batch):
	var data=[]
	for i in batch.multimesh.instance_count:data.append([batch.multimesh.get_instance_transform(i),batch.multimesh.get_instance_color(i)])
	return data
func run():
	var app=load('res://godot/main.tscn').instantiate();root.add_child(app);app.set_process(false);app.set_physics_process(false);app.bypass_focus_pause=true;app.save.muted=true;app.set_mute();app.start_stage(0)
	var v=app.view;var options=app.options();options.effects=true;options.high=true;options.reduced=false;options.ambient=true;v.update_art(0,options)
	verify(v.god_rays.node.multimesh.instance_count==4 and v.god_rays.node.cast_shadow==GeometryInstance3D.SHADOW_CASTING_SETTING_OFF,'four mathematical god rays share one shadow-free MultiMesh')
	var angles=true;var depths=[]
	for a in v.god_rays.anchors:angles=angles and abs(a.node.rotation_degrees.z+22.)<.01;depths.append(a.origin.z)
	verify(angles and depths.min()<=-12. and depths.max()>=-3.,'rays share the authored diagonal and span foreground/background depths')
	verify(v.head_fx.lamp!=null,'head corona follows the actual imported antenna bulb')
	verify(v.head_fx.node.multimesh.instance_count==45 and v.head_fx.node.cast_shadow==GeometryInstance3D.SHADOW_CASTING_SETTING_OFF,'head halo, 32 segments and 12 motes share one fixed shadow-free batch')
	app.phase='play'
	var nodes=v.art.get_child_count()
	for tick in 28:app.advance(2);v.update_art(1./60,options)
	verify(active(v.head_fx.node)>5,'actual source movement produces a visible head-light trail')
	var point=v.head_fx.beacon_position()+Vector3(0,0,.035)
	verify(v.head_fx.node.multimesh.get_instance_transform(0).origin.distance_to(point)<.001,'the light source is attached to the animated head instead of the physics root')
	var before=snapshot(v.head_fx.node);var clock=v.god_rays.clock;var state=[app.world.t,app.world.x,app.world.y,app.world.vx,app.world.vy]
	v.update_art(0,options)
	verify(before==snapshot(v.head_fx.node) and clock==v.god_rays.clock,'zero delta freezes both the beam wave and the entire detached trail')
	verify(state==[app.world.t,app.world.x,app.world.y,app.world.vx,app.world.vy] and v.art.get_child_count()==nodes,'VFX update does not advance game state or allocate scene nodes')
	options.ambient=false;v.update_art(1./60,options);verify(v.god_rays.clock==clock,'still scenery freezes beam animation while character feedback remains available');options.ambient=true
	options.high=false;v.update_art(0,options);verify(active(v.head_fx.node)<=23,'balanced mode caps head feedback at one halo, 16 segments and six motes');options.high=true
	options.reduced=true;v.update_art(1./60,options)
	verify(active(v.head_fx.node)==1 and v.head_fx.light.visible and v.god_rays.clock==clock,'reduced motion keeps steady light and removes moving residue')
	options.effects=false;v.update_art(0,options)
	verify(not v.head_fx.node.visible and not v.head_fx.light.visible and not v.god_rays.node.visible,'effects-off removes all added head and beam rendering')
	options.effects=true;options.reduced=false;app.retry();v.update_art(0,options)
	verify(active(v.head_fx.node)==1,'retry clears every old segment and mote before the first new frame')
	for tick in 25:app.advance(2);v.update_art(1./60,options)
	for tick in 40:app.advance(0);v.update_art(1./60,options)
	verify(active(v.head_fx.node)==1,'stopping movement lets residue dissolve back to a single quiet source')
	options.high=false;app.retry();var continuous=true
	for tick in 65:
		app.advance(2);v.update_art(1./60,options);var count=0
		for i in range(1,33):
			if v.head_fx.node.multimesh.get_instance_color(i).a>.001:count+=1
		if tick>8:continuous=continuous and count>0 and count<=16
	verify(continuous,'balanced trail remains continuous across repeated pool wraps')
	app.show_menu();var backdrop=app.screen.find_child('HeadBeaconTrail',true,false)
	verify(backdrop!=null and not backdrop.visible,'menu backdrop does not retain an orphan head glow')
	var report=JSON.stringify({'checks':checks,'failed':failed,'renderer':RenderingServer.get_current_rendering_method()},'  ')
	for suffix in ['', '-'+RenderingServer.get_current_rendering_method()]:
		var file=FileAccess.open('res://artifacts/godot/rays-report'+suffix+'.json',FileAccess.WRITE);file.store_string(report);file.close()
	app.queue_free();await process_frame;await process_frame;quit(1 if failed else 0)
