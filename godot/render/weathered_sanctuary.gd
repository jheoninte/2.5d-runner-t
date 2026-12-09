extends RefCounted
const Meshes=preload('res://godot/render/weathered_meshes.gd')
const LIGHT={'core_power':1.6,'core_energy':7.,'haze_outer':.28,'haze_inner':.25,'mineral_energy':.3,'shaft_alpha':.24}
var v
var stone:Array=[]
var variants:Array=[]
var rocks:Array=[]
var buckets:Dictionary={}
var rock_buckets:Dictionary={}
var crystal_mesh:Mesh
func _init(stage):v=stage
func build():
	for color in ['#243b4a','#354e5b','#4a626c','#697b7e','#887b61']:
		var mat=ShaderMaterial.new();mat.shader=load('res://godot/render/stone_weather.gdshader');mat.set_shader_parameter('stone_color',Color(color));mat.set_shader_parameter('mineral_grain',v.pale.albedo_texture);mat.set_shader_parameter('detail_normal',v.pale.normal_texture);stone.append(mat)
	for seed in 4:variants.append(Meshes.worn(v.block_mesh,seed));rocks.append(Meshes.rock(seed))
	var sky=QuadMesh.new();sky.size=Vector2(80,52);var sm=ShaderMaterial.new();sm.shader=load('res://godot/render/sky.gdshader');v.mesh_at(v.art,sky,Vector3(16,6,-38),sm)
	walls();terraces();mechanisms();foundation()
	# Roots are bedded into rock shelves and fallen masonry, with deliberately different silhouettes.
	for site in [[3.4,6.4,-4.6,3.8,.78],[7.0,9.5,-13.,2.8,.5],[11.3,3.6,-5.8,3.1,1.05],[23.,5.0,-14.,4.1,.45],[28.,2.15,-2.8,2.6,.68],[32.3,8.3,-7.2,3.8,.85]]:mineral(site)
	for key in buckets:v.multi_blocks(buckets[key],stone[int(key/4)],variants[key%4])
	for key in rock_buckets:v.multi_blocks(rock_buckets[key],stone[int(key/4)],rocks[key%4])
	shafts()
func piece(size_value,at,layer=1,turn=0.,yaw=0.):
	if at.y+size_value.y*.5<=0 and at.z> -3.:
		for col in range(max(0,int(floor(at.x-size_value.x*.5-.6))),min(31,int(floor(at.x+size_value.x*.5)))+1):
			if not v.world.lv.kind[17*32+col]:return
	var variant=posmod(int(at.x*13+at.y*17),4);var key=layer*4+variant
	if not buckets.has(key):buckets[key]=[]
	buckets[key].append(Transform3D(Basis.from_euler(Vector3(0,yaw,turn))*Basis.from_scale(size_value),at))
func boulder(size_value,at,layer=1,seed=0,turn=0.):
	var key=layer*4+posmod(seed,4)
	if not rock_buckets.has(key):rock_buckets[key]=[]
	rock_buckets[key].append(Transform3D(Basis.from_euler(Vector3(seed*.17,seed*.8,turn))*Basis.from_scale(size_value),at))
func masonry(x,width,bottom,top,z,layer=1,ruined=false):
	var row=0;var y=bottom
	# Recessed continuous cores support chipped edge courses; no isolated floating bricks.
	if ruined:piece(Vector3(max(.65,width-1.4),top-bottom,1.3),Vector3(x,(top+bottom)*.5,z-.65),layer)
	while y<top-.01:
		var height=min(.48+posmod(row*7,4)*.075,top-y);var cursor=x-width*.5
		while cursor<x+width*.5-.01:
			var w=min(.65+fposmod(cursor*5.7+row*.8,1.)*.75,x+width*.5-cursor)
			var edge=cursor<x-width*.5+1. or cursor+w>x+width*.5-1.
			var missing=ruined and edge and (sin(row*2.7+cursor*8.)>.37)
			if not missing:piece(Vector3(w-.025,height-.024,1.3+posmod(row,3)*.16),Vector3(cursor+w*.5,y+height*.5,z),layer,0,.018*sin(row+cursor))
			cursor+=w
		y+=height;row+=1
func walls():
	for x in [6.,19.,31.,39.]:
		masonry(x,2.8,-5.,22.,-32.,0)
	for span in [[6.,19.],[19.,31.],[31.,39.]]:
		for y in [4.,11.,17.]:piece(Vector3(span[1]-span[0],.5,1.5),Vector3((span[0]+span[1])*.5,y,-32.),0)
	for mass in [[-3.,8.0,19.,-21.],[9.5,7.4,22.,-22.],[23.,6.1,17.4,-22.],[35.3,8.0,21.,-20.]]:
		masonry(mass[0],mass[1],-5.,mass[2],mass[3],0,true)
	for x in [-1.,12.7,30.9]:
		masonry(x,2.2,-4.,19.,-17.,0)
		for i in 5:boulder(Vector3(2.4,2.0,2.1),Vector3(x+.3*sin(i),-3+i*1.6,-16.),0,i)
	# Ragged cliff edges, rather than a uniformly tiled border.
	for side in [0,1]:
		for i in 8:
			var x=-1.0+i*.84 if side==0 else 28.5+i*.9
			var h=1.5+sin(i*1.6)*.6;boulder(Vector3(1.65,h,2.8),Vector3(x,18.1-h*.25,-6.8),1,i+side*3,.1*sin(i))
func terraces():
	for tier in [[-.5,12.4,3.15,-12.5],[21.,35.,4.15,-13.],[2.,30.,.7,-10.8]]:
		var cursor=tier[0]
		while cursor<tier[1]:
			var w=min(1.+fposmod(cursor*1.7,1.)*.65,tier[1]-cursor)
			piece(Vector3(w-.035,.48,1.75),Vector3(cursor+w*.5,tier[2]-.24,tier[3]),1,.012*sin(cursor));cursor+=w
		for x in range(int(tier[0])+2,int(tier[1]),6):masonry(x,1.4,-4.,tier[2]-.48,tier[3]-.3,0)
	for data in [[3.8,2.5,-6.7,3.8],[6.3,1.1,-7.,2.6],[25.,2.9,-8.,3.5],[31.4,4.4,-6.,3.6]]:
		masonry(data[0],data[3],-3.5,data[1],data[2],1)
		for i in 6:
			boulder(Vector3(1.3,.65,1.3),Vector3(data[0]+sin(i*3.)*data[3]*.35,data[1]-.1+(i%2)*.1,data[2]+.2*cos(i)),1,i)
func mechanisms():
	# The side remains are broken and subdued; only the central instrument is still awake.
	for index in 3:
		var center=[Vector3(8.6,8.0,-11.8),Vector3(17.4,8.8,-7.2),Vector3(29.3,8.7,-17.)][index]
		var radius=[3.45,4.85,3.8][index];var tilt=[-.16,.025,.12][index];var count=int(ceil(radius*11))
		var remaining=0
		for course in 3:
			var rr=radius-course*.31
			for i in count:
				var a=(i+(.5 if course%2 else 0.))/count*TAU+tilt
				if index==0 and (a>.05 and a<.77 or a>3.8 and a<4.48):continue
				if index==2 and (a>2.0 and a<3.7 or a>4.7 and a<5.8):continue
				if index==1 and course==0 and i in [7,8,32]:continue
				var offset=.035*sin(i*4.+course*3.)
				piece(Vector3(rr*TAU/count*.97,.30,.92+course*.09),center+Vector3(cos(a)*(rr+offset),sin(a)*(rr+offset),-.08*course),2 if index==1 else 1,a+PI/2,.03*sin(i))
				remaining+=1
		v.monument_states.append({'hero':index==1,'segments':remaining,'broken':index!=1,'center':center})
		masonry(center.x,2.0,-3.8,center.y-radius+.3,center.z,1)
		for i in 4:
			var a=i*PI/2+tilt
			if index==0 and i==0 or index==2 and i in [1,2]:continue
			var axis=Vector3(cos(a),sin(a),0);var at=center+axis*radius*.84+Vector3(0,0,.3)
			piece(Vector3(radius*.62,.58,1.15),at,2 if index==1 else 1,a)
			piece(Vector3(radius*.48,.075,.13),at+Vector3(0,0,.65),4,a)
			piece(Vector3(.36,.36,.18),center+axis*radius*.54+Vector3(0,0,.78),4,a+PI/4)
		if index==1:hero_core(center,radius)
		else:
			for i in 7:
				var a=i*.73+index;var at=center+Vector3(sin(a)*1.7,-radius+.15+i*.025,1.0)
				piece(Vector3(.7,.35,.65),at,1,a*.35);boulder(Vector3(1.4,.7,1.1),at+Vector3(.2,-.25,-.1),1,i)
func hero_core(center,radius):
	var brass=v.material('#80765f',.6,.45)
	var recess=v.material('#23323f',.73,.25)
	# Two bonded inner courses give the outer wheel a carved, load-bearing connection to its hub.
	for course in 2:
		var rr=radius*.66-course*.29
		for i in 34:
			var a=(i+course*.5)*TAU/34
			piece(Vector3(rr*TAU/34*.96,.28,.7),center+Vector3(cos(a)*rr,sin(a)*rr,.06),2,a+PI/2)
	v.torus(v.art,2.56,.065,center+Vector3(0,0,.45),brass)
	for i in 20:
		var a=i*TAU/20
		piece(Vector3(.10,.28,.14),center+Vector3(cos(a)*2.6,sin(a)*2.6,.55),4,a-PI/2)
	# Real receivers behind the light make the light affect stone and metal, not just empty space.
	for rr in [1.38,1.62]:v.torus(v.art,rr,.10,center+Vector3(0,0,.65),brass)
	var disc=CylinderMesh.new();disc.top_radius=1.32;disc.bottom_radius=1.32;disc.height=.24;disc.radial_segments=64
	var hub=v.mesh_at(v.art,disc,center+Vector3(0,0,.43),recess);hub.rotation.x=PI/2
	for i in 12:
		var a=i*TAU/12;piece(Vector3(.22,.38,.25),center+Vector3(cos(a)*1.53,sin(a)*1.53,.72),4,a-PI/2)
	for angle in [0.,PI*.5,PI,PI*1.5]:
		var axis=Vector3(cos(angle),sin(angle),0)
		piece(Vector3(radius*.42,.23,.52),center+axis*2.15+Vector3(0,0,.2),1,angle)
	# Broken inset traces have a broad, soft material response instead of three razor-thin neon circles.
	var trace=v.material('#73658b',.55,.15,'#7354ad',.65)
	for i in 44:
		var a=float(i)/44*TAU
		if i in [4,5,18,19,20,33]:continue
		var node=v.block(v.art,Vector3(.27,.045,.035),center+Vector3(cos(a)*(radius-.53),sin(a)*(radius-.53),.46),trace);node.rotation.z=a+PI/2
	v.energy(v.art,Vector2(2.42,2.42),center+Vector3(0,0,.74),'#b09af2',false,LIGHT.core_power)
	v.add_radiance(v.art,center+Vector3(0,0,.68),Vector2(6.0,6.0),'#8462cb',LIGHT.haze_outer)
	v.add_radiance(v.art,center+Vector3(0,0,.8),Vector2(2.6,2.6),'#b2a7f4',LIGHT.haze_inner)
	var light=OmniLight3D.new();light.position=center+Vector3(0,0,1.8);light.omni_range=7;light.light_energy=LIGHT.core_energy;light.light_color=Color('#aa89e0');v.art.add_child(light);v.accent_lights.append(light)
func foundation():
	for x in [1.4,7.4,19.1,25.,31.]:
		masonry(x,1.7+fposmod(x*3.,1.),-6.,-.06,-1.5,1)
		for i in 3:boulder(Vector3(1.4,1.,1.7),Vector3(x+sin(i*2.3)*.6,-2.-i*.9,-1.8),1,i)
	for c in range(1,31):
		if v.world.lv.kind[17*32+c]:piece(Vector3(.96,.26,1.9),Vector3(c+.5,-.13,-1.1),1,.01*sin(c))
func mineral(site):
	var x=site[0];var top=site[1];var z=site[2];var width=site[3];var scale_value=site[4];var index=v.mineral_sites.size()
	# A capped remnant buried in a sloping rock mass replaces the repeated display pedestals.
	masonry(x+width*.13,width*.6,-4.7,top-.2,z-.3,0)
	for tier in 6:
		var y=-3.8+tier*(top+3.8)/6.;var spread=width*(1.1-tier*.07)
		for i in 3:
			boulder(Vector3(spread*.9,1.7,1.8),Vector3(x+(i-1)*spread*.39+.15*sin(tier),y,z-.2+(i%2)*.35),1,(tier+i+index)%4,.15*sin(i+tier))
	piece(Vector3(width,.22,1.7),Vector3(x,top-.11,z+.04),1,.007*sin(index))
	var root=Node3D.new();root.name='EmbeddedMineral'+str(index);root.position=Vector3(x,top-.075,z+.04);v.art.add_child(root)
	v.mineral_sites.append({'root':root,'top':top,'support_width':width,'support_depth':1.7,'penetration':.075,'setting':'rock seam' if index%2 else 'collapsed masonry'})
	if not crystal_mesh:crystal_mesh=crystal()
	var count=[5,3,7,4,5,4][index]
	for i in count:
		var side=sin(i*2.37+index);var h=(.55+fposmod(i*1.71+index*.53,1.)*1.35)*scale_value
		var radius=(.10+fposmod(i*.73,.11))*scale_value
		var mat=ShaderMaterial.new();mat.shader=load('res://godot/render/crystal.gdshader');mat.set_shader_parameter('mineral',Color('#5cb8bd') if i%2 else Color('#397f91'))
		var at=Vector3(side*width*.25,0,sin(i*5.1)*.34);var n=v.mesh_at(root,crystal_mesh,at,mat,Vector3(radius,h,radius));n.rotation=Vector3(.04*sin(i),i*1.3,-side*.23-.06)
		for j in 3:
			var rock=v.mesh_at(root,rocks[(i+j)%4],at+Vector3(cos(j*TAU/3)*radius,.015,sin(j*TAU/3)*radius),stone[1],Vector3(.34,.17,.3)*scale_value)
			rock.rotation.y=i*.8
	# Cold mineral glints stay secondary to the core and portal.
	var light=OmniLight3D.new();light.position=Vector3(0,.5,.5);light.omni_range=2.6;light.light_energy=LIGHT.mineral_energy;light.light_color=Color('#609dba');root.add_child(light);v.accent_lights.append(light)
func crystal():
	var st=SurfaceTool.new();st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for face in 6:
		var a=face*TAU/6;var b=(face+1)*TAU/6
		var p0=Vector3(cos(a),0,sin(a));var p1=Vector3(cos(b),0,sin(b));var p2=Vector3(cos(b)*.9,.76,sin(b)*.9);var p3=Vector3(cos(a)*.9,.76,sin(a)*.9);var tip=Vector3(.16,1.,-.12)
		for tri in [[p0,p2,p1],[p0,p3,p2],[p3,tip,p2]]:
			var normal=(tri[1]-tri[0]).cross(tri[2]-tri[0]).normalized()
			for p in tri:st.set_normal(normal);st.set_uv(Vector2(float(face)/6,p.y));st.add_vertex(p)
	return st.commit()
func shafts():
	for data in [[5.7,13.7,3.5,18.,-.27],[21.,14.1,4.3,19.6,-.35],[29.,16.,1.7,13.,-.31]]:
		var plane=QuadMesh.new();plane.size=Vector2(data[2],data[3]);var mat=ShaderMaterial.new();mat.shader=load('res://godot/render/shaft.gdshader');mat.set_shader_parameter('tint',Color(.38,.58,.75,LIGHT.shaft_alpha))
		var node=v.mesh_at(v.art,plane,Vector3(data[0],data[1],-5.8),mat);node.rotation.z=data[4]
