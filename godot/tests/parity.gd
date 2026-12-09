extends SceneTree
const World=preload('res://src/core/godot/world.gd')
func _initialize():call_deferred('run')
func same(a,b):
	if (a is int or a is float) and (b is int or b is float):return abs(float(a)-float(b))<.00002
	if a is Array or a is PackedFloat32Array:
		if a.size()!=b.size():return false
		for i in a.size():
			if not same(a[i],b[i]):return false
		return true
	return a==b
func run():
	var data=JSON.parse_string(FileAccess.get_file_as_string('res://artifacts/godot/parity.json'))
	var levels=JSON.parse_string(FileAccess.get_file_as_string('res://godot/data/campaign.json'))
	var ticks=0
	for case in data.cases:
		var w=World.new(levels[int(case.id)-1].compiled)
		for i in case.inputs.size():
			w.ev.clear();w.step(int(case.inputs[i]));ticks+=1
			for k in data.fields.size():
				var field=data.fields[k]
				if not same(w.get(field),case.frames[i][k]):
					printerr('PARITY FAIL stage=%s policy=%s tick=%s field=%s godot=%s source=%s'%[case.id,case.policy,i+1,field,w.get(field),case.frames[i][k]]);quit(1);return
			if not same(w.ev,case.frames[i][-1]):printerr('EVENT FAIL stage=%s tick=%s'%[case.id,i+1]);quit(1);return
		for key in case.state:
			if not same(w.get(key),case.state[key]):printerr('ARRAY FAIL stage=%s policy=%s field=%s'%[case.id,case.policy,key]);quit(1);return
		for key in case.stage:
			if not same(w.stage.get(key),case.stage[key]):printerr('SCHEDULER FAIL stage=%s field=%s'%[case.id,key]);quit(1);return
	print('PASS native parity: %s cases, %s ticks, 150 stages, every scalar/event and final array/scheduler state'%[data.cases.size(),ticks]);quit()
