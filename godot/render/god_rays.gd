extends RefCounted
const SHADER=preload('res://godot/render/god_ray.gdshader')
const TUNE={'angle':-22.,'intensity':.85,'opacity':.43,'speed':.25}
# Logical source-space centres/sizes; all rays share the same diagonal direction.
const BEAMS=[[262.,242.,82.,580.,-3.,.48,.96],[680.,228.,164.,680.,-12.,1.,.88],[813.,180.,48.,560.,-18.,.42,.80],[1126.,227.,75.,610.,-8.,.44,.92]]
var v
var node:MultiMeshInstance3D
var material:ShaderMaterial
var anchors:Array=[]
var clock=0.0
func _init(stage):
	v=stage
	var mesh=QuadMesh.new();mesh.size=Vector2.ONE
	var mm=MultiMesh.new();mm.transform_format=MultiMesh.TRANSFORM_3D;mm.use_colors=true;mm.mesh=mesh;mm.instance_count=BEAMS.size()
	material=ShaderMaterial.new();material.shader=SHADER;material.set_shader_parameter('ray_color',Color(.45,.78,1.,TUNE.opacity));material.set_shader_parameter('intensity',TUNE.intensity);material.set_shader_parameter('speed',TUNE.speed)
	node=MultiMeshInstance3D.new();node.name='BatchedGodRays';node.multimesh=mm;node.material_override=material;node.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF;v.art.add_child(node)
	for i in BEAMS.size():
		var b=BEAMS[i];var anchor=Node3D.new();anchor.rotation.z=deg_to_rad(TUNE.angle);v.art.add_child(anchor)
		var origin=Vector3(b[0]/40.-b[4]*.22,18.-b[1]/40.+b[4]*.3,b[4])
		anchors.append({'node':anchor,'origin':origin,'scale':Vector3(b[2]/40.,b[3]/40.,1.),'parallax':b[6]})
		mm.set_instance_color(i,Color(.92,1.,.96,b[5]))
func update(dt,options):
	node.visible=options.effects
	if dt>0 and options.effects and options.ambient and not options.reduced:clock+=dt
	material.set_shader_parameter('ray_clock',clock)
	for i in anchors.size():
		var a=anchors[i];var origin=a.origin
		if options.ambient and not options.reduced:origin+=Vector3(v.camera.position.x-16.,v.camera.position.y-7.35,0)*(1.-a.parallax)
		v.depth_pose(a.node,origin,a.scale);node.multimesh.set_instance_transform(i,a.node.transform)
