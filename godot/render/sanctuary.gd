extends RefCounted
## Authored scenery composition. Everything is behind or below the original playable plane.
var v
var stone:Array=[]
var buckets:Array=[[],[],[],[],[]]
var crystal_mesh:Mesh
func _init(stage):v=stage
func build():
	for color in ['#22394d','#2f475d','#3b5268','#586c7d','#8f8169']:
		var mat=v.pale.duplicate();mat.albedo_color=Color(color);mat.roughness=.94;stone.append(mat)
	var sky=QuadMesh.new();sky.size=Vector2(62,42);var sm=ShaderMaterial.new();sm.shader=load('res://godot/render/sky.gdshader');v.mesh_at(v.art,sky,Vector3(17,7,-26),sm)
	build_back_wall();build_terraces();build_monuments();build_foundations()
	# Each tuple is x, top of support, depth, width, cluster scale. All supports grow from a foundation.
	for site in [[1.9,6.8,-4.2,1.75,.9],[6.9,10.7,-11.,1.5,.65],[11.9,3.9,-5.8,1.35,1.1],[23.9,7.0,-12.,1.45,.55],[28.,2.2,-2.8,1.25,.8],[32.5,9.0,-4.5,2.,1.05]]:
		mineral_site(site)
	for i in buckets.size():v.multi_blocks(buckets[i],stone[i])
	build_shafts()
func piece(size_value,at,layer=1,turn=0.):
	# Leave real void shafts visually open through the decorative lower foundation.
	if at.y+size_value.y*.5<=0 and at.z> -3.:
		var left=at.x-size_value.x*.5+.22*(at.z-size_value.z*.5)
		var right=at.x+size_value.x*.5+.22*(at.z+size_value.z*.5)
		for col in range(max(0,int(floor(left))),min(31,int(floor(right)))+1):
			if not v.world.lv.kind[17*32+col]:return
	buckets[layer].append(Transform3D(Basis.from_euler(Vector3(0,0,turn))*Basis.from_scale(size_value),at))
func pier(x,top,z,width=1.8,bottom=-4.,layer=1):
	var height=top-bottom;var rows=int(ceil(height/.57));var course_height=height/rows
	var cols=max(1,int(ceil(width/.72)));var cell_width=width/cols
	for r in rows:
		for c in cols:
			var shift=.025*sin((r*7+c*13)*2.3)
			piece(Vector3(cell_width-.026,course_height-.026,1.45+posmod(r+c,3)*.1),Vector3(x-width/2+(c+.5)*cell_width+shift,bottom+(r+.5)*course_height,z),layer+(1 if layer<3 and (r+c)%7==0 else 0))
	piece(Vector3(width+.18,.18,1.8),Vector3(x,top-.09,z+.04),min(3,layer+1))
func build_back_wall():
	# Contiguous ruined walls and tall openings replace the scattered checkerboard holes.
	for r in 31:
		for c in 33:
			var x=-4+c*1.25+(r%2)*.625;var y=-5+r*.72
			var opening=false
			for center in [4.,15.,27.]:
				if abs(x-center)<1.15 and y>3.0 and y<14.-abs(x-center)*.7:opening=true
			if opening:continue
			if y>16. and sin(c*2.1+r*1.7)>.1:continue
			piece(Vector3(1.22,.69,.8),Vector3(x,y,-19.5),0)
	for x in [-.5,10.,21.,33.]:pier(x,18.,-16.5,2.,-5.,0)
	# Broad roof fragments frame the light openings, while the centre remains uncluttered.
	for side in [0,1]:
		for i in 7:
			var x=-1.0+i*1.15 if side==0 else 26.+i*1.15
			var drop=1.+posmod(i*7,5)*.26
			piece(Vector3(1.13,drop,2.1),Vector3(x,17.8-drop*.5,-7.5),1)
func build_terraces():
	# Bridges have piers at both ends and intermediate columns; their stones are bonded.
	for tier in [[-1.,13.,3.5,-11.5],[21.,35.,4.7,-12.5],[4.,30.,1.0,-9.5]]:
		var x0=tier[0];var x1=tier[1];var top=tier[2];var z=tier[3]
		for x in range(int(x0),int(x1)+1):piece(Vector3(.98,.38,1.8),Vector3(x+.5,top-.19,z),1)
		for x in range(int(x0)+1,int(x1),5):pier(x,top-.38,z-.12,1.2,-4.5,0)
	for site in [[3.,4.9,-6.2,2.1],[6.5,3.,-5.8,2.4],[25.1,4.1,-7.,2.0],[31.,5.8,-5.3,2.5]]:pier(site[0],site[1],site[2],site[3],-4.,1)
func build_monuments():
	var violet=v.material('#7e719f',.6,.15,'#6545c6',1.6)
	for data in [[8.6,8.2,-10.,3.4],[17.4,8.5,-7.,5.1],[28.4,8.2,-11.,3.5]]:
		var center=Vector3(data[0],data[1],data[2]);var radius=data[3]
		pier(center.x,center.y-radius+.15,center.z,1.7 if radius<4 else 2.1,-4.5,1)
		var count=int(ceil(radius*11))
		for course in 4:
			var rr=radius-course*.29
			for i in count:
				var a=(i+(.5 if course%2 else 0.))/count*TAU
				piece(Vector3(rr*TAU/count*.975,.273,.82+course*.04),center+Vector3(cos(a)*rr,sin(a)*rr,-course*.09),2 if i%5 else 3,a+PI/2)
		v.torus(v.art,radius-.68,.018,center+Vector3(0,0,.36),violet)
		v.torus(v.art,radius-1.09,.012,center+Vector3(0,0,.21),violet)
		# Recessed smaller course, radial keystones and articulated central braces.
		for i in 4:
			var a=i*PI/2;var axis=Vector3(cos(a),sin(a),0)
			piece(Vector3(radius*.65,.58,1.04),center+axis*radius*.88+Vector3(0,0,.25),2,a)
			piece(Vector3(radius*.56,.11,.12),center+axis*radius*.88+Vector3(0,0,.84),4,a)
			var mount=center+axis*radius*.62+Vector3(0,0,.86)
			piece(Vector3(.43,.43,.14),mount,4,PI/4)
			piece(Vector3(.25,.25,.1),mount+Vector3(0,0,.12),1,PI/4)
		for i in 48:
			var a=float(i)/48*TAU;var rr=radius-.45
			piece(Vector3(.025,.09+posmod(i,3)*.02,.025),center+Vector3(cos(a)*rr,sin(a)*rr,.48),4,a-PI/2)
		if radius>4:
			v.energy(v.art,Vector2(2.7,2.7),center+Vector3(0,0,.8),'#ae79ff',false,1.7)
			for rr in [.58,.83,1.13]:v.torus(v.art,rr,.018,center+Vector3(0,0,.85),violet)
			v.sphere(v.art,.105,center+Vector3(0,0,.94),v.material('#d6b6ff',.3,0.,'#b082ff',4.))
			var light=OmniLight3D.new();light.position=center+Vector3(0,0,1.8);light.omni_range=6;light.light_energy=2.;light.light_color=Color('#a57ae7');v.art.add_child(light)
		else:v.energy(v.art,Vector2(.7,.7),center+Vector3(0,0,.3),'#8976bd',false,.4)
func build_foundations():
	# Only below-board decoration. The real 32x18 collision grid remains unchanged.
	for x in [1.5,8.,16.,24.,31.]:pier(x,-.02,-1.2,2.2,-6.,1)
	for x in range(-2,35):
		piece(Vector3(.97,.28,2.3),Vector3(x+.5,-.16,-1.),2)
		if x%4==0:piece(Vector3(.4,.8,1.9),Vector3(x+.5,-.69,-1.2),1)
	for x in [8.,16.,24.]:
		piece(Vector3(.7,.7,.22),Vector3(x,-.95,.08),4,PI/4)
		piece(Vector3(.48,.48,.25),Vector3(x,-.95,.22),1,PI/4)
func mineral_site(site):
	var x=site[0];var top=site[1];var z=site[2];var width=site[3];var scale_value=site[4]
	pier(x,top,z,width,-5.,1)
	var root=Node3D.new();root.name='RootedMineral'+str(v.mineral_sites.size());root.position=Vector3(x,top-.075,z+.04);v.art.add_child(root)
	v.mineral_sites.append({'root':root,'top':top,'support_width':width,'support_depth':1.8,'penetration':.075})
	if not crystal_mesh:crystal_mesh=prism()
	for i in 7:
		var side=(i-3)/3.;var height=(.7+posmod(i*7,5)*.27)*scale_value;var radius=(.12+posmod(i,3)*.025)*scale_value
		var mat=ShaderMaterial.new();mat.shader=load('res://godot/render/crystal.gdshader');mat.set_shader_parameter('mineral',Color('#4bafb6') if i%2 else Color('#52c3c7'))
		var n=v.mesh_at(root,crystal_mesh,Vector3(side*width*.29,0,(i%3-1)*.2),mat,Vector3(radius,height,radius));n.rotation.z=-side*.15;n.rotation.y=i*.8
		# Socket stones and dark contact chips conceal the buried base, never the tip.
		for j in 3:
			var a=j*TAU/3+i;var rock=v.block(root,Vector3(.2,.12,.16)*scale_value,n.position+Vector3(cos(a)*radius,.025,sin(a)*radius),stone[1]);rock.rotation=Vector3(.1*j,i*.7,.15*sin(i+j))
	var light=OmniLight3D.new();light.position=Vector3(0,.45,.45);light.omni_range=2.2;light.light_energy=.35;light.light_color=Color('#65c9c6');root.add_child(light)
func prism():
	var st=SurfaceTool.new();st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for face in 6:
		var a=face*TAU/6;var b=(face+1)*TAU/6
		var p0=Vector3(cos(a),0,sin(a));var p1=Vector3(cos(b),0,sin(b));var p2=Vector3(cos(b)*.88,.76,sin(b)*.88);var p3=Vector3(cos(a)*.88,.76,sin(a)*.88);var tip=Vector3(.13,1.,-.08)
		for tri in [[p0,p2,p1],[p0,p3,p2],[p3,tip,p2]]:
			var normal=(tri[1]-tri[0]).cross(tri[2]-tri[0]).normalized()
			for point in tri:st.set_normal(normal);st.set_uv(Vector2(float(face)/6,point.y));st.add_vertex(point)
	return st.commit()
func build_shafts():
	for data in [[5.5,12.,3.2,18.,-.3],[16.,12.,2.8,19.,-.24],[29.,11.,3.6,20.,-.32]]:
		var plane=QuadMesh.new();plane.size=Vector2(data[2],data[3]);var mat=ShaderMaterial.new();mat.shader=load('res://godot/render/shaft.gdshader')
		var node=v.mesh_at(v.art,plane,Vector3(data[0],data[1],-5.5),mat);node.rotation.z=data[4]
