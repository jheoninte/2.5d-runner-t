extends SceneTree
var checks:Array=[]
var failed=false
func _initialize():call_deferred('run')
func verify(ok,label):
	checks.append({'name':label,'passed':ok});print(('PASS ' if ok else 'FAIL ')+label)
	if not ok:failed=true
func run():
	var app=load('res://godot/main.tscn').instantiate();root.add_child(app);app.set_process(false);app.set_physics_process(false);app.bypass_focus_pause=true;app.save.muted=true;app.set_mute();app.start_stage(0)
	var view=app.view;var options=app.options();view.update_art(0,options)
	verify(view.painted_layers.size()==4,'stage 01 uses four painted depth planes and retains its live 3D actor')
	var manifest=JSON.parse_string(FileAccess.get_file_as_string('res://godot/assets/observatory/manifest.json'));var positions_match=true
	for i in manifest.sites.size():
		var projected=view.camera.unproject_position(view.mineral_sites[i].root.global_position)
		positions_match=positions_match and projected.distance_to(Vector2(manifest.sites[i].x,manifest.sites[i].y))<.01
	verify(positions_match,'painted crystal root contracts match the actual screen projection')
	var fx=view.contact_fx;var children=view.art.get_child_count();var before=app.world.t
	for i in 100:fx.event(2,1.)
	fx.update(.08,options);var visible=0
	for p in fx.pool:if p.node.visible:visible+=1
	verify(fx.pool.size()==64 and visible<=64 and view.art.get_child_count()==children and app.world.t==before,'effect spam reuses a bounded pool without adding nodes or advancing rules')
	var age=fx.pool[0].age;fx.update(0,options);verify(fx.pool[0].age==age,'zero delta freezes contact particles')
	options.high=false;fx.update(0,options);visible=0
	for p in fx.pool:if p.node.visible:visible+=1
	verify(visible<=24,'balanced mode caps visible contact particles at 24')
	options.reduced=true;fx.update(0,options);visible=0
	for p in fx.pool:if p.node.visible:visible+=1
	verify(visible==0,'reduced motion removes moving contact bursts')
	options.reduced=false;options.high=true;fx.event(4,1.);app.retry();fx.update(0,options);visible=0
	for p in fx.pool:if p.node.visible:visible+=1
	verify(visible==0 and view.arrival_age>1.,'retry clears arrival and particles even when simulation is already at tick zero')
	options.reduced=true;view.camera.position.x=18.;view.update_art(0,options);var still=true
	var reference=view.camera.unproject_position(Vector3(16,7.35,0))
	for entry in view.painted_layers:still=still and view.camera.unproject_position(entry.node.global_position).distance_to(reference)<.01
	verify(still,'reduced motion keeps painted scenery still instead of parallaxing')
	var audio=app.soundscape;audio.set_muted(false);audio.events.clear();app.phase='play';audio.reset_observer()
	for tick in 55:app.advance(2);audio.update_world(app.world,1./60,true)
	verify(audio.events.has('step'),'real source movement produces material footsteps from traveled distance')
	audio.cue('step');var take_a=audio.family_variants.step;audio.cue('jump');audio.cue('land');audio.cue('step');verify(take_a!=audio.family_variants.step,'interleaved event families still avoid immediately repeating footstep takes')
	var count=audio.events.size();audio.set_muted(true);audio.cue('clear');verify(audio.events.size()==count,'mute suppresses new sound cues')
	audio.set_muted(false);var variants=0;var non_silent=true;var bounded=true;var clickless=true
	DirAccess.make_dir_recursive_absolute('res://artifacts/godot/audio')
	for kind in audio.bank:
		for stream in audio.bank[kind]:
			variants+=1;var peak=0
			for i in int(stream.data.size()/2):peak=max(peak,abs(stream.data.decode_s16(i*2)))
			non_silent=non_silent and peak>100;bounded=bounded and peak<22000;clickless=clickless and abs(stream.data.decode_s16(0))<10 and abs(stream.data.decode_s16(stream.data.size()-2))<100
		if kind!='air':audio.bank[kind][0].save_to_wav('res://artifacts/godot/audio/'+kind+'.wav')
	verify(variants==20 and non_silent,'twenty cached material sound takes contain actual non-silent PCM')
	verify(bounded and clickless,'all cached sounds retain headroom and click-free endpoints')
	app.retry();verify(audio.last_tick==-1 and audio.travel==0,'retry resets the audio observer independently of game tick')
	var file=FileAccess.open('res://artifacts/godot/hybrid-report.json',FileAccess.WRITE);file.store_string(JSON.stringify({'checks':checks,'failed':failed},'  '));file.close()
	app.queue_free();await process_frame;await process_frame;quit(1 if failed else 0)
