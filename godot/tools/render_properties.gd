extends SceneTree
func _initialize():
	for object in [Environment.new(),FogMaterial.new(),Camera3D.new(),OmniLight3D.new()]:
		var result=[]
		for property in object.get_property_list():
			var key=String(property.name)
			if 'fog' in key or 'tonemap' in key or 'glow' in key or 'ssao' in key or key in ['density','light_volumetric_fog_energy','projection','fov','keep_aspect']:
				result.append({'name':key,'range':property.hint_string})
		print(object.get_class(),' ',JSON.stringify(result))
		if object is Node:object.free()
	quit()
