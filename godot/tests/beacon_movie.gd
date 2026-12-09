extends SceneTree
func _initialize():call_deferred('run')
func run():
	var app=load('res://godot/main.tscn').instantiate();root.add_child(app);app.set_process(false);app.set_physics_process(false);app.bypass_focus_pause=true;app.save.muted=true;app.set_mute();app.start_stage(0);app.phase='play'
	DirAccess.make_dir_recursive_absolute('res://artifacts/godot/beacon-frames')
	for frame in 120:
		var bits=2 if frame<28 else 1 if frame<40 else (2|8|(4 if frame==42 else 0)) if frame<85 else 0
		app.advance(bits);app.view.update_art(1./60,app.options())
		await process_frame;await RenderingServer.frame_post_draw
		var image=root.get_texture().get_image();var ratio=Vector2(image.get_width()/1280.,image.get_height()/852.)
		var region=Rect2i(Vector2i(Vector2(40,350)*ratio),Vector2i(Vector2(600,340)*ratio))
		image.get_region(region).save_png('res://artifacts/godot/beacon-frames/frame%04d.png'%frame)
	app.queue_free();await process_frame;await process_frame;print('PASS BEACON_MOVIE_FRAMES count=120');quit()
