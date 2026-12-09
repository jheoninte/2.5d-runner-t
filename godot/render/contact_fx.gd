extends RefCounted
const SHADER=preload('res://godot/render/contact_particle.gdshader')
const TUNE={'capacity':64,'balanced':24,'jump':5,'land':12,'crumble':18,'clear':24,'death':16,'life':.52}
var v
var pool:Array=[]
var cursor=0
var serial=0
var last_tick=-1
func _init(stage):
	v=stage
	var mesh=QuadMesh.new();mesh.size=Vector2.ONE
	for i in TUNE.capacity:
		var mat=ShaderMaterial.new();mat.shader=SHADER;mat.set_shader_parameter('seed',i*1.73)
		var node=v.mesh_at(v.art,mesh,Vector3.ZERO,mat);node.visible=false;node.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		pool.append({'node':node,'material':mat,'age':99.,'duration':TUNE.life,'velocity':Vector3.ZERO,'size':.1,'glint':false})
func clear():
	for p in pool:p.age=99.;p.node.visible=false
func event(code,data):
	var family='jump' if code in [1,19] else 'land' if code==2 else 'crumble' if code in [6,16,20] else 'clear' if code==4 else 'death' if code==3 else ''
	if family=='':return
	var at=Vector3((v.world.x+13)/40.,(720-v.world.y-34)/40.+.04,.4)
	if family=='clear':at=v.exit_root.position+Vector3(0,.9,.5)
	var amount=TUNE[family];var weight=clamp(float(data),.3,1.) if family=='land' else 1.
	for i in int(amount*weight):
		var p=pool[cursor];cursor=(cursor+1)%pool.size();serial+=1
		var a=serial*2.39996;var spread=.25+fposmod(serial*.618,1.)*.85
		p.age=0.;p.duration=TUNE.life*(.7+fposmod(serial*.381,1.)*.7);p.glint=family=='clear'
		p.node.position=at+Vector3(sin(a)*.18,0,0)
		p.velocity=Vector3(cos(a)*spread,abs(sin(a))*(.25 if family=='land' else .8),.03)
		p.size=(.10+fposmod(serial*.371,1.)*.13) if p.glint else (.22+fposmod(serial*.371,1.)*.22)
		p.material.set_shader_parameter('glint',p.glint)
		p.material.set_shader_parameter('tint',Color('#baffdf') if p.glint else Color(.48,.54,.55,.48) if family=='crumble' else Color(.68,.70,.65,.40))
func update(dt,options):
	if v.world.t<last_tick:clear()
	last_tick=v.world.t
	if not options.effects or options.reduced:clear();return
	var budget=TUNE.capacity if options.high else TUNE.balanced
	for i in pool.size():
		var p=pool[i];p.age+=dt
		p.node.visible=i<budget and p.age<p.duration
		if not p.node.visible:continue
		var progress=p.age/p.duration
		p.node.position+=p.velocity*dt;p.velocity.y+=(-.35 if p.glint else .12)*dt
		p.node.scale=Vector3.ONE*p.size*(1.+progress*(.9 if p.glint else 2.6))
		p.material.set_shader_parameter('life',sin(min(progress*4.,1.)*PI*.5)*pow(1.-progress,1.6))
