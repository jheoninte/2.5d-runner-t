extends RefCounted
## Silver-edged glass follows the owner's selected stage/UI target.
const GLASS=preload('res://godot/ui/glass.gdshader')
const TOUCH=[Rect2(38,724,136,120),Rect2(202,724,136,120),Rect2(1080,716,160,128)]
static func style(fill:Color,border=Color('#afb9c5',.55),width=2,radius=12):
	var s=StyleBoxFlat.new();s.bg_color=fill;s.border_color=border;s.set_border_width_all(width);s.set_corner_radius_all(radius);s.content_margin_left=14;s.content_margin_right=14;s.shadow_color=Color(0,.01,.03,.18);s.shadow_size=5;return s
static func theme():
	var t=Theme.new();t.default_font_size=24
	var latin=load('res://public/fonts/nunito.woff2').duplicate()
	latin.fallbacks=[load('res://public/fonts/round-kr.woff2'),load('res://public/fonts/round-jp.woff2'),load('res://public/fonts/round-sc.woff2'),load('res://public/fonts/round-tc.woff2'),load('res://public/fonts/thai.woff2'),load('res://public/fonts/deva.woff2')];t.default_font=latin
	t.set_color('font_color','Label',Color('#ecf0f4'));t.set_color('font_color','Button',Color('#edf1f5'))
	t.set_stylebox('normal','Button',style(Color('#243345',.52)))
	t.set_stylebox('hover','Button',style(Color('#526278',.64),Color('#eef3f8',.85)))
	t.set_stylebox('pressed','Button',style(Color('#6b7d8f',.64),Color('#f5f7fc',.95)))
	t.set_stylebox('focus','Button',style(Color(0,0,0,0),Color('#e8eff7',.92),3))
	t.set_stylebox('disabled','Button',style(Color('#1e2936',.48),Color('#8d9aaa',.22),1))
	t.set_color('font_disabled_color','Button',Color('#95a0ae'))
	t.set_stylebox('panel','PanelContainer',style(Color('#223245',.72)))
	return t
static func rect(parent,color,at,size):
	var node=ColorRect.new();node.color=color;node.position=at;node.size=size;node.mouse_filter=Control.MOUSE_FILTER_IGNORE;parent.add_child(node);return node
static func glass(parent,at,size,radius=12.,opacity=.48):
	var node=rect(parent,Color.WHITE,at,size);var material=ShaderMaterial.new();material.shader=GLASS;material.set_shader_parameter('panel_size',size);material.set_shader_parameter('radius',radius);material.set_shader_parameter('glass_tint',Color(.13,.18,.25,opacity));node.material=material;return node
static func label(parent,text_value,at,size,font_size=24,color=Color('#e5eff5')):
	var node=Label.new();node.text=text_value;node.position=at;node.size=size;node.add_theme_font_size_override('font_size',font_size);node.add_theme_color_override('font_color',color);node.add_theme_constant_override('shadow_offset_y',1);node.add_theme_color_override('font_shadow_color',Color(0,.01,.03,.45));node.mouse_filter=Control.MOUSE_FILTER_IGNORE;node.vertical_alignment=VERTICAL_ALIGNMENT_CENTER;parent.add_child(node);return node
static func button(parent,text_value,at,size,callback,font_size=24,audible=true):
	var node=Button.new();node.text=text_value;node.position=at;node.size=size;node.add_theme_font_size_override('font_size',font_size)
	node.pressed.connect(func():
		if not audible:return
		var owner_node=parent
		while owner_node:
			if owner_node.has_method('ui_sound'):owner_node.ui_sound();break
			owner_node=owner_node.get_parent())
	node.pressed.connect(callback);parent.add_child(node);return node
static func icon(parent,name_value,at,size,callback,circle=false):
	var node=button(parent,'',at,size,callback,24,not circle)
	if circle:
		for state in ['normal','hover','pressed','focus']:
			var color=Color('#243345',.38 if state=='normal' else .62)
			node.add_theme_stylebox_override(state,style(color,Color('#c4cdd8',.64 if state=='normal' else .95),2,80))
	else:
		node.add_theme_stylebox_override('normal',StyleBoxEmpty.new())
		var frame=glass(node,Vector2.ZERO,size,12.,.45);node.move_child(frame,0)
	var image=TextureRect.new();image.expand_mode=TextureRect.EXPAND_IGNORE_SIZE;image.texture=load('res://godot/assets/ui/'+name_value+'.svg');var extent=min(size.x,size.y)*(.52 if circle else .57);image.size=Vector2.ONE*extent;image.position=(size-image.size)*.5;image.stretch_mode=TextureRect.STRETCH_KEEP_ASPECT_CENTERED;image.mouse_filter=Control.MOUSE_FILTER_IGNORE;node.add_child(image)
	return node
static func touch_bit(at):
	for i in TOUCH.size():
		if TOUCH[i].has_point(at):return [1,2,8][i]
	return 0
