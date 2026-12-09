extends SceneTree
func _initialize():
	var script=load('res://godot/main.gd')
	if not script or not script.can_instantiate():printerr('MAIN_SCRIPT_INVALID');quit(1);return
	var control=Control.new();control.name='NeonTrickster';control.set_script(script)
	control.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	var scene=PackedScene.new();scene.pack(control);var error=ResourceSaver.save(scene,'res://godot/main.tscn')
	for key in ['screen','bgm']:control.get(key).free()
	control.free()
	print('MAIN_SCENE_SAVED status=',error);quit(error)
