extends MeshInstance3D
const ROWS=15
const COLUMNS=5
const STEP=1.0/120
var points=PackedVector3Array()
var previous=PackedVector3Array()
var clock=0.0
var accumulator=0.0
var tick=0
var direction=1
var enabled=false
var last_vy=0.0
func _init():
	mesh=ImmediateMesh.new()
	var fabric=StandardMaterial3D.new();fabric.albedo_color=Color('#e5ac25');fabric.roughness=.77;fabric.cull_mode=BaseMaterial3D.CULL_DISABLED
	fabric.rim_enabled=true;fabric.rim=.3;fabric.rim_tint=.5;material_override=fabric
	reset(1);draw_cloth()
func reset(face):
	direction=face;clock=0;accumulator=0;points.resize(ROWS*COLUMNS)
	for r in ROWS:
		for c in COLUMNS:
			var v=float(r)/(ROWS-1);var u=float(c)/(COLUMNS-1)-.5
			points[r*COLUMNS+c]=Vector3(-face*.68*v*.94,u*.22-.68*v*.34,-.255-sin(v*PI)*.045+u*u*.035)
	previous=points.duplicate()
func update_cloth(dt,w,animate):
	if w.t<tick:reset(w.face);last_vy=w.vy
	tick=w.t
	if not animate:
		if enabled or direction!=w.face:reset(w.face);draw_cloth()
		enabled=false;last_vy=w.vy;return
	enabled=true
	if dt<=0:return
	var acceleration=clamp((w.vy-last_vy)/max(dt,.001)/40*.025,-35.,35.)
	last_vy=w.vy;accumulator+=min(dt,.05)
	while accumulator>=STEP-.000000001:
		accumulator-=STEP;clock+=STEP
		for r in range(1,ROWS):
			for c in COLUMNS:
				var i=r*COLUMNS+c;var v=float(r)/(ROWS-1);var old=points[i]
				var force=Vector3(-w.vx/40*2.1-w.face*3.2,-3.2+w.vy/40*.45+acceleration,sin(clock*6.4-r*.62+c*.7)*.65*v)
				points[i]+=(points[i]-previous[i])*.982+force*STEP*STEP;previous[i]=old
		for iteration in 7:
			for r in ROWS:
				for c in COLUMNS:
					var i=r*COLUMNS+c
					if r+1<ROWS:constrain(i,i+COLUMNS,.68/(ROWS-1))
					if c+1<COLUMNS:constrain(i,i+1,.22/(COLUMNS-1))
			for i in range(COLUMNS,points.size()):
				points[i].z=min(points[i].z,-.255)
				if w.onGround:points[i].y=max(points[i].y,-.62)
	draw_cloth()
func constrain(a,b,rest):
	if b<COLUMNS:return
	var delta=points[b]-points[a];var length=delta.length();var pinned=a<COLUMNS
	var correction=delta*((length-rest)/max(length,.00001))*(1.0 if pinned else .5)
	if not pinned:points[a]+=correction
	points[b]-=correction
func draw_cloth():
	mesh.clear_surfaces();mesh.surface_begin(Mesh.PRIMITIVE_TRIANGLES)
	for r in range(ROWS-1):
		for c in range(COLUMNS-1):
			var i=r*COLUMNS+c
			for triangle in [[i,i+1,i+COLUMNS],[i+1,i+COLUMNS+1,i+COLUMNS]]:
				var normal=(points[triangle[1]]-points[triangle[0]]).cross(points[triangle[2]]-points[triangle[0]]).normalized()
				for index in triangle:mesh.surface_set_normal(normal);mesh.surface_set_uv(Vector2(float(index%COLUMNS)/(COLUMNS-1),float(int(index/COLUMNS))/(ROWS-1)));mesh.surface_add_vertex(points[index])
	mesh.surface_end()
