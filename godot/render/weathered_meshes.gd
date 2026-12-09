extends RefCounted
## Small, deterministic variations shared by scenery instances. No game random source.
static func worn(base:Mesh,seed:int):
	var mesh=ArrayMesh.new()
	for surface in base.get_surface_count():
		var a=base.surface_get_arrays(surface);var vertices=a[Mesh.ARRAY_VERTEX].duplicate()
		for i in vertices.size():
			var p=vertices[i];var bend=sin(p.x*13.+p.y*19.+p.z*17.+seed*4.)
			var corner=max(0.,abs(p.x)+abs(p.y)+abs(p.z)-.8)
			var cut=max(0.,p.x*(1. if seed%2 else -1.)+p.y*.7+p.z*.2-.37)*.18
			p*=1.-corner*(.045+seed*.008);p.x+=bend*.008;p.y-=cut;p.z+=bend*.013
			vertices[i]=p
		a[Mesh.ARRAY_VERTEX]=vertices;mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,a)
	return mesh
static func rock(seed:int):
	var g=(1.+sqrt(5.))/2.
	var points=[Vector3(-1,g,0),Vector3(1,g,0),Vector3(-1,-g,0),Vector3(1,-g,0),Vector3(0,-1,g),Vector3(0,1,g),Vector3(0,-1,-g),Vector3(0,1,-g),Vector3(g,0,-1),Vector3(g,0,1),Vector3(-g,0,-1),Vector3(-g,0,1)]
	var indices=[[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]]
	var triangles=[]
	for face in indices:triangles.append([points[face[0]].normalized(),points[face[1]].normalized(),points[face[2]].normalized()])
	for detail in 2:
		var next=[]
		for tri in triangles:
			var a=tri[0];var b=tri[1];var c=tri[2];var ab=(a+b).normalized();var bc=(b+c).normalized();var ca=(c+a).normalized()
			next.append_array([[a,ab,ca],[ab,b,bc],[ca,bc,c],[ab,bc,ca]])
		triangles=next
	var st=SurfaceTool.new();st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for tri in triangles:
		var vertices=[]
		for p in tri:
			var radius=.45*(1.+.075*sin(p.x*9.+p.y*5.+p.z*7.+seed*3.)+.08*cos(p.x*4.-p.z*8.+seed))
			vertices.append(p*radius)
		var normal=(vertices[1]-vertices[0]).cross(vertices[2]-vertices[0]).normalized()
		# Godot's clockwise front faces face outward; use the outward geometric normal.
		if normal.dot((vertices[0]+vertices[1]+vertices[2])/3.)<0:normal=-normal
		for k in [0,2,1]:
			var p=vertices[k];st.set_normal((normal*.7+p.normalized()*.3).normalized());st.set_uv(Vector2(atan2(p.z,p.x)/TAU+.5,acos(clamp(p.normalized().y,-1.,1.))/PI));st.add_vertex(p)
	return st.commit()
