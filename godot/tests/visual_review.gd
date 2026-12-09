extends SceneTree
var app
var suffix=''
func _initialize():call_deferred('run')
func capture(name_value):
	for i in 5:await process_frame
	await RenderingServer.frame_post_draw
	root.get_texture().get_image().save_png('res://artifacts/godot/'+name_value+suffix+'.png')
func run():
	for arg in OS.get_cmdline_user_args():
		if arg.begins_with('--label=') and arg!='--label=':suffix='-'+arg.get_slice('=',1)
	app=load('res://godot/main.tscn').instantiate();root.add_child(app);app.set_process(false);app.set_physics_process(false);app.bypass_focus_pause=true;app.save.muted=true;app.set_mute()
	app.show_title();await capture('polished-title')
	app.start_stage(0);app.view.update_art(0,app.options());await capture('polished-stage')
	app.save.effects=false;app.view.update_art(0,app.options());await capture('polished-effects-off')
	app.save.effects=true;app.save.high=false;app.view.update_art(0,app.options());await capture('polished-balanced')
	app.save.high=true;app.save.reduced=true;app.view.update_art(0,app.options());await capture('polished-reduced')
	app.save.reduced=false;app.view.update_art(0,app.options())
	app.phase='play';app.show_settings();await capture('polished-settings');app.close_modal();app.phase='play'
	app.toggle_pause();await capture('polished-pause');app.toggle_pause()
	var tape=JSON.parse_string(FileAccess.get_file_as_string('res://artifacts/godot/parity.json')).cases[-1]
	for bit in tape.inputs:app.advance(int(bit));app.view.update_art(1./60,app.options())
	app.view.update_art(.1,app.options());await capture('polished-arrival');app.finish();await capture('polished-clear')
	app.show_menu();await capture('polished-menu');app.show_languages();await capture('polished-languages')
	app.close_modal();app.start_stage(0);app.phase='play'
	for tick in 28:app.advance(2);app.view.update_art(1./60,app.options())
	await capture('polished-beacon-run')
	var full=root.get_texture().get_image();var at=app.view.camera.unproject_position(app.view.actor.head.to_global(app.view.head_fx.OFFSET));var ratio=Vector2(full.get_width()/1280.,full.get_height()/852.)
	var corner=Vector2(max(0.,at.x-130.),max(0.,at.y-35.))*ratio;var extent=Vector2(190,120)*ratio
	full.get_region(Rect2i(Vector2i(corner),Vector2i(extent))).save_png('res://artifacts/godot/polished-beacon-detail'+suffix+'.png')
	for tick in 40:app.advance(0);app.view.update_art(1./60,app.options())
	await capture('polished-beacon-idle');app.retry()
	for tick in 30:app.advance(2|8|(4 if tick==5 else 0));app.view.update_art(1./60,app.options())
	await capture('polished-jump')
	app.queue_free();await process_frame;await process_frame;print('PASS VISUAL_REVIEW_CAPTURES');quit()
