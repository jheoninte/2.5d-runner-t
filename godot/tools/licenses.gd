extends SceneTree
func _initialize():
	var file=FileAccess.open('res://public/licenses/godot-MIT.txt',FileAccess.WRITE);file.store_string(Engine.get_license_text());file.close()
	var info=FileAccess.open('res://public/licenses/godot-components.json',FileAccess.WRITE);info.store_string(JSON.stringify(Engine.get_license_info(),'  '));info.close();print('GODOT_LICENSES_RECORDED');quit()
