extends SceneTree
var app
var checks:Array=[]
var failed=false
func _initialize():call_deferred('run')
func verify(condition,label):
	checks.append({'name':label,'passed':condition})
	if not condition:printerr('FAIL '+label);failed=true
	else:print('PASS '+label)
func run():
	app=load('res://godot/main.tscn').instantiate();root.add_child(app);app.set_process(false);app.set_physics_process(false);app.bypass_focus_pause=true;app.save.muted=true
	app.start_stage(0);app.view.update_art(0,app.options());await process_frame
	var v=app.view
	verify(abs(v.actor.performance.scale.y-1.)<.00001,'ready character rests on the floor instead of using an airborne tuck')
	var accurate=true
	for point in [Vector2(0,0),Vector2(40,40),Vector2(640,640),Vector2(1240,680)]:
		var projected=v.camera.unproject_position(Vector3(point.x/40,18-point.y/40,0))
		if projected.distance_to(point)>.01:accurate=false
	verify(accurate,'extended scenery keeps the original collision plane pixel-exact')
	var rooted=v.mineral_sites.size()==6
	for site in v.mineral_sites:
		rooted=rooted and abs(site.root.position.y-site.top+site.penetration)<.00001 and site.penetration>=.05
	verify(rooted,'all six mineral clusters are embedded in authored stone supports')
	verify(v.monument_states.size()==3 and v.monument_states[1].hero and v.monument_states[0].broken and v.monument_states[2].broken and v.monument_states[0].segments!=v.monument_states[2].segments,'one active instrument is framed by unequal broken side remains')
	verify(v.radiance_materials.size()==4 and v.accent_lights.size()==8,'local radiance and light receiver budgets stay bounded')
	var options=app.options();options.effects=false
	var sim_tick=app.world.t;var sim_x=app.world.x;var sim_y=app.world.y
	v.update_art(0,options)
	var disabled=true
	for entry in v.radiance_materials:disabled=disabled and not entry.node.visible
	for light in v.accent_lights:disabled=disabled and light.light_energy==0
	verify(disabled and app.world.t==sim_tick and app.world.x==sim_x and app.world.y==sim_y,'effects disable radiance and local spill without changing simulation')
	options.effects=true;v.update_art(0,options)
	var original_energy=v.accent_lights[0].light_energy
	for tick in 20:v.update_art(0,options)
	verify(original_energy>0 and v.accent_lights[0].light_energy==original_energy,'repeated updates restore base light energy without accumulating brightness')
	var clock=v.elapsed;options.reduced=true;v.update_art(1.,options)
	verify(v.elapsed==clock,'reduced motion freezes the light animation clock');options.reduced=false
	v.update_art(0,options);verify(v.elapsed==clock,'zero delta freezes the light animation clock on pause')
	verify(v.dynamic.has(16*32+15),'staggered static masonry keeps the original collapse tile separate')
	var clear_trap=true
	for node in v.art.get_children():
		if node is MultiMeshInstance3D and node.material_override==v.slate:
			for i in node.multimesh.instance_count:
				var bounds=node.multimesh.get_instance_transform(i)*node.multimesh.mesh.get_aabb()
				if bounds.has_point(Vector3(15.5,1.5,-.86)):clear_trap=false
	verify(clear_trap,'rendered static stone does not remain across the trap opening')
	app.phase='play'
	for tick in 60:app.advance(2|8|(4 if tick==5 else 0));v.update_art(1./60,app.options())
	app.retry();v.update_art(1./60,app.options());verify(typeof(v.actor.head_follow)==TYPE_FLOAT and is_finite(v.actor.head_follow),'animated run and retry preserve floating-point head follow')
	verify(app.viewport.size==Vector2i(1280,852),'world continues behind the translucent lower controls')
	app.save.reduced=true;v.update_art(0,app.options());verify(not v.particles.visible and v.particles.speed_scale==0,'reduced motion removes ambient particle motion');app.save.reduced=false
	verify(app.screen.get_node('HudSettings') is Button and app.screen.get_node('HudMap') is Button and app.screen.get_node('HudPause') is Button,'reference gear/map/pause controls have distinct functions')
	var settings_icon=app.screen.get_node('HudSettings').find_children('*','TextureRect',true,false)[0]
	verify(settings_icon.size.x<40 and settings_icon.position.x>10,'native SVG icons honor their intended inset instead of intrinsic image dimensions')
	verify(app.touch_bit(Vector2(106,780))==1 and app.touch_bit(Vector2(270,780))==2 and app.touch_bit(Vector2(1160,780))==8 and app.touch_bit(Vector2(700,780))==0,'touch targets match the displayed circles and spare the centre prompt')
	app.phase='play';app.screen.get_node('HudSettings').pressed.emit()
	verify(app.phase=='settings' and app.modal.is_ancestor_of(root.gui_get_focus_owner()),'settings opens with keyboard focus inside the modal')
	var tick=app.world.t;app._physics_process(1./60);verify(app.world.t==tick,'settings does not advance the game')
	app.close_modal();app.phase='play';app.screen.get_node('HudPause').pressed.emit()
	verify(app.phase=='paused' and app.modal.is_ancestor_of(root.gui_get_focus_owner()),'pause has focused controls with the same visual system')
	app.toggle_pause();app.screen.get_node('HudMap').pressed.emit();verify(app.phase=='menu' and app.buttons.size()==20,'map button returns to the preserved 5x4 menu')
	app.show_title();verify(app.screen.get_node('TitleLogo').size==Vector2(800,260),'native title artwork fits its assigned frame without clipping')
	var file=FileAccess.open('res://artifacts/godot/polish-report.json',FileAccess.WRITE);file.store_string(JSON.stringify({'checks':checks,'failed':failed},'  '));file.close()
	app.queue_free();await process_frame;await process_frame;quit(1 if failed else 0)
