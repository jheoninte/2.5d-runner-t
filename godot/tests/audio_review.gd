extends SceneTree
func _initialize():call_deferred('run')
func run():
	var app=load('res://godot/main.tscn').instantiate();root.add_child(app);app.set_process(false);app.set_physics_process(false);app.bypass_focus_pause=true;app.save.muted=false;app.set_mute();app.start_stage(0);app.phase='play'
	var recorder=AudioEffectRecord.new();AudioServer.add_bus_effect(0,recorder);recorder.set_recording_active(true)
	var tape=JSON.parse_string(FileAccess.get_file_as_string('res://artifacts/godot/parity.json')).cases[-1]
	for bit in tape.inputs:
		app.advance(int(bit));app.view.update_art(1./60,app.options());app.soundscape.update_world(app.world,1./60,true)
		await create_timer(1./60).timeout
	app.finish()
	for frame in 100:app.soundscape.update_world(app.world,1./60,false);await create_timer(1./60).timeout
	recorder.set_recording_active(false);var recording=recorder.get_recording();DirAccess.make_dir_recursive_absolute('res://artifacts/godot/audio');recording.save_to_wav('res://artifacts/godot/audio/native-mix.wav');AudioServer.remove_bus_effect(0,AudioServer.get_bus_effect_count(0)-1)
	app.queue_free();await process_frame;await process_frame;print('PASS NATIVE_AUDIO_CAPTURE');quit()
