extends SceneTree
var app
var checks:Array=[]
var failed=false
func _initialize():call_deferred('run')
func verify(condition,label):
	if not condition:printerr('FAIL '+label);failed=true
	else:print('PASS '+label);checks.append(label)
func run():
	app=load('res://godot/main.tscn').instantiate();root.add_child(app);app.set_process(false);app.set_physics_process(false);app.bypass_focus_pause=true;app.save.muted=true;app.set_mute()
	app.save.unlocked=0;app.show_menu()
	verify(app.buttons.size()==20 and not app.buttons[0].disabled and app.buttons[1].disabled,'original 5x4 selection and progression locks')
	app.change_page(7);verify(app.buttons.size()==10 and app.page==7,'all 150 levels, final page 141–150')
	app.start_stage(0);app.phase='play'
	for i in 20:app.advance(2)
	verify(app.world.x>100,'native controls reach original fixed-step simulation')
	app.toggle_pause();var tick=app.world.t;app._physics_process(1./60)
	verify(app.world.t==tick and app.phase=='paused','pause freezes rules')
	app.toggle_pause();verify(app.phase=='play','resume restores play')
	app.retry();verify(app.world.t==0 and not app.world.dead,'retry clears transient state')
	var a=InputEventScreenTouch.new();a.index=0;a.position=Vector2(270,780);a.pressed=true;app._input(a)
	var b=InputEventScreenTouch.new();b.index=1;b.position=Vector2(1160,780);b.pressed=true;app._input(b)
	verify(app.touches[0]==2 and app.touches[1]==8 and app.queued_jump,'simultaneous touch movement and jump')
	app.reset_inputs();verify(app.touches.is_empty() and not app.queued_jump,'touch state clears on lifecycle boundary')
	var tape=JSON.parse_string(FileAccess.get_file_as_string('res://artifacts/godot/parity.json')).cases[-1]
	app.retry()
	for input in tape.inputs:app.advance(int(input))
	verify(app.world.won and app.world.t==214 and app.phase=='win','clean source witness wins in the native game at tick 214')
	app._process(.96);verify(app.phase=='panel' and app.save.unlocked==1,'original clear ceremony unlocks next stage')
	app.close_modal();app.start_stage(0);app.phase='play';app.save.reduced=true
	app.view.update_art(1./60,app.options());var before=app.view.actor.cape.points.duplicate();app.view.update_art(1./60,app.options())
	verify(app.view.actor.cape.points==before,'reduce motion holds native cloth still')
	app.save.reduced=false;app.retry();var seam=app.view.actor.cape.points.slice(0,5)
	for i in 120:app.advance(2|8|(4 if i%50==5 else 0));app.view.update_art(1./60,app.options())
	verify(app.view.actor.cape.points.slice(0,5)==seam,'native cape seam stays pinned through movement')
	var bounded=true
	for p in app.view.actor.cape.points:
		if not p.is_finite() or p.length()>=1.3:bounded=false
	verify(bounded,'all native cloth particles are finite and bounded')
	# Sample every vocabulary-bearing stage, including the source's late overlay content.
	for index in range(150):
		app.start_stage(index);app.view.update_art(1./60,app.options())
		var expected=0
		for kind in app.world.lv.kind:
			if kind!=0 and kind!=1:expected+=1
		verify(app.view.dynamic.size()==expected and app.view.actor!=null,'native art builds stage '+str(index+1));await process_frame
	app.show_menu();verify(app.phase=='menu' and app.buttons.size()>0,'menu return tears down native stage')
	var file=FileAccess.open('res://artifacts/godot/runtime-report.json',FileAccess.WRITE);file.store_string(JSON.stringify({'passed':checks,'failed':failed},'  '));file.close()
	app.bgm.stop();app.soundscape.stop_transients();app.queue_free();await process_frame;await process_frame
	quit(1 if failed else 0)
