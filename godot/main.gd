extends Control
const World=preload('res://src/core/godot/world.gd')
const Stage=preload('res://godot/render/stage.gd')
const UI=preload('res://godot/ui/presentation.gd')
const Soundscape=preload('res://godot/audio/soundscape.gd')
const SAVE_PATH='user://neon-premium-godot-v1.json'
var levels:Array=[]
var strings:Dictionary
var save={'unlocked':0,'deaths':{},'times':{},'muted':false,'reduced':false,'effects':true,'ambient':true,'high':true,'haptics':true,'lang':'ko'}
var world
var view
var viewport:SubViewport
var screen=Control.new()
var modal:Control
var modal_focus:Array=[]
var phase='title'
var previous_phase='ready'
var stage_index=0
var page=0
var selection=0
var deaths=0
var tomb_order:Array=[]
var buttons:Array=[]
var touches:Dictionary={}
var mouse_bits=0
var queued_jump=false
var previous_jump=false
var timer=0.0
var art_time=0.0
var death_label:Label
var hint:Label
var bgm=AudioStreamPlayer.new()
var active_track=''
var soundscape
var capture=false
var capture_frames=0
var bypass_focus_pause=false
var portrait:ColorRect

func _ready():
	theme=UI.theme()
	levels=JSON.parse_string(FileAccess.get_file_as_string('res://godot/data/campaign.json'))
	strings=JSON.parse_string(FileAccess.get_file_as_string('res://godot/data/ui.json'))
	load_save();add_child(screen);screen.size=size;add_child(bgm)
	soundscape=Soundscape.new();add_child(soundscape);bgm.bus='NT_Music'
	set_mute();setup_input()
	var direct=-1
	for arg in OS.get_cmdline_user_args():
		if arg.begins_with('--stage='):direct=clampi(int(arg.get_slice('=',1))-1,0,149)
		if arg=='--capture':capture=true;bypass_focus_pause=true
	if direct>=0:start_stage(direct)
	else:show_title()
	get_window().focus_exited.connect(focus_lost)
	portrait=ColorRect.new();portrait.color=Color('#081526');portrait.size=Vector2(1280,852);portrait.z_index=100;portrait.visible=false;add_child(portrait)
	var rotate=UI.label(portrait,text('rotate'),Vector2(220,310),Vector2(840,240),42);rotate.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER;rotate.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	print('GODOT_APP_READY stages=150 menu=5x4 ads=false iap=false')
func load_save():
	if FileAccess.file_exists(SAVE_PATH):
		var parsed=JSON.parse_string(FileAccess.get_file_as_string(SAVE_PATH))
		if parsed is Dictionary:
			for key in save:
				if parsed.has(key) and typeof(parsed[key])==typeof(save[key]):save[key]=parsed[key]
	save.unlocked=clampi(int(save.unlocked),0,149)
	if not strings.text.has(save.lang):save.lang='en'
func persist():
	var file=FileAccess.open(SAVE_PATH,FileAccess.WRITE)
	if file:file.store_string(JSON.stringify(save))
func text(key):return strings.text[save.lang].get(key,key)
func set_mute():
	AudioServer.set_bus_mute(0,save.muted)
	if soundscape:soundscape.set_muted(save.muted)
func play_music(track):
	if active_track==track:return
	if DisplayServer.get_name()=='headless':active_track=track;return
	active_track=track;bgm.stream=load('res://public/audio/bgm_'+track+'.mp3');bgm.stream.loop=true;bgm.volume_db=Soundscape.TUNE.music_db;bgm.play()
func sound(code,data=1.):
	if soundscape:soundscape.event(code,data)
func ui_sound():
	if soundscape:soundscape.cue('ui',.65)
func setup_input():
	for entry in [['move_left',[KEY_LEFT,KEY_A]],['move_right',[KEY_RIGHT,KEY_D]],['jump',[KEY_SPACE,KEY_UP,KEY_W]]]:
		if not InputMap.has_action(entry[0]):InputMap.add_action(entry[0])
		for key in entry[1]:var e=InputEventKey.new();e.physical_keycode=key;InputMap.action_add_event(entry[0],e)
	for entry in [['move_left',JOY_BUTTON_DPAD_LEFT],['move_right',JOY_BUTTON_DPAD_RIGHT],['jump',JOY_BUTTON_A]]:
		var e=InputEventJoypadButton.new();e.button_index=entry[1];InputMap.action_add_event(entry[0],e)
func reset_inputs():touches.clear();mouse_bits=0;queued_jump=false;previous_jump=false
func clear_screen():
	reset_inputs()
	if is_instance_valid(modal):modal.queue_free();modal=null
	modal_focus.clear()
	for child in screen.get_children():screen.remove_child(child);child.queue_free()
	buttons.clear();view=null;viewport=null
func background():
	UI.rect(screen,Color('#080f24'),Vector2.ZERO,Vector2(1280,852))
	var container=SubViewportContainer.new();container.size=Vector2(1280,852);container.mouse_filter=Control.MOUSE_FILTER_IGNORE;screen.add_child(container)
	var backdrop=SubViewport.new();backdrop.size=Vector2i(1280,852);backdrop.own_world_3d=true;backdrop.msaa_3d=Viewport.MSAA_4X;container.add_child(backdrop)
	var ruins=Stage.new();ruins.world=World.new(levels[0].compiled);backdrop.add_child(ruins);ruins.update_art(0,options());ruins.actor.visible=false
	if ruins.head_fx:ruins.head_fx.update(0,options())
	UI.rect(screen,Color(.025,.045,.075,.64),Vector2.ZERO,Vector2(1280,852))
func show_title():
	clear_screen();phase='title';timer=0;background();play_music('menu')
	var logo=TextureRect.new();logo.expand_mode=TextureRect.EXPAND_IGNORE_SIZE;logo.texture=load('res://public/art/title/logo-'+('ko' if save.lang=='ko' else 'ja' if save.lang=='ja' else 'en')+'.webp');logo.position=Vector2(240,100);logo.size=Vector2(800,260);logo.stretch_mode=TextureRect.STRETCH_KEEP_ASPECT_CENTERED;logo.name='TitleLogo';screen.add_child(logo)
	var mascot=TextureRect.new();mascot.expand_mode=TextureRect.EXPAND_IGNORE_SIZE;mascot.texture=load('res://public/art/title/robot.webp');mascot.position=Vector2(160,390);mascot.size=Vector2(300,250);mascot.stretch_mode=TextureRect.STRETCH_KEEP_ASPECT_CENTERED;screen.add_child(mascot)
	var l=UI.label(screen,text('loading'),Vector2(500,490),Vector2(400,80),36);l.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER
func show_menu():
	clear_screen();phase='menu';background();play_music('menu')
	var title=UI.label(screen,text('title'),Vector2(300,64),Vector2(680,64),48,Color('#edf1f4'));title.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER
	var tagline=UI.label(screen,text('tagline'),Vector2(300,124),Vector2(680,40),22,Color('#c0cbd7'));tagline.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER
	for row in 4:
		var chapter=page*4+row
		if chapter>=30:continue
		UI.label(screen,str(chapter+1)+'  ·  '+strings.chapters[save.lang][chapter],Vector2(110,156+row*112),Vector2(1000,32),20,Color('#b9c6d1'))
	for slot in 20:
		var index=page*20+slot
		if index>=150:continue
		var locked=index>save.unlocked;var name_value=levels[index].name[save.lang]
		var b=UI.button(screen,'',Vector2(110+(slot%5)*216,186+int(slot/5)*112),Vector2(196,88),func():start_stage(index),22)
		b.name='Level'+str(index+1);b.disabled=locked;b.tooltip_text=name_value;buttons.append(b)
		UI.label(b,str(index+1),Vector2(8,14),Vector2(48,60),32,Color('#9daab7') if locked else Color('#f0f4f8')).horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER
		UI.rect(b,Color('#a8b6c4',.22),Vector2(59,18),Vector2(1,52))
		if locked:
			var lock=TextureRect.new();lock.expand_mode=TextureRect.EXPAND_IGNORE_SIZE;lock.texture=load('res://godot/assets/ui/lock.svg');lock.position=Vector2(105,24);lock.size=Vector2(38,38);lock.modulate.a=.45;lock.mouse_filter=Control.MOUSE_FILTER_IGNORE;b.add_child(lock)
		else:
			var name_label=UI.label(b,name_value,Vector2(70,9),Vector2(112,70),22);name_label.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART;name_label.text_overrun_behavior=TextServer.OVERRUN_TRIM_ELLIPSIS;name_label.max_lines_visible=2
		if index==selection and not locked:b.grab_focus()
	UI.icon(screen,'left',Vector2(358,636),Vector2(70,60),func():change_page(-1))
	UI.icon(screen,'right',Vector2(852,636),Vector2(70,60),func():change_page(1))
	var counter=UI.label(screen,'%s–%s / 150'%[page*20+1,min(150,(page+1)*20)],Vector2(500,635),Vector2(280,64),24);counter.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER
	UI.icon(screen,'gear',Vector2(1200,18),Vector2(64,64),show_settings)
	UI.button(screen,strings.labels[save.lang],Vector2(1060,14),Vector2(130,64),show_languages,24)
func change_page(delta):page=clampi(page+delta,0,7);selection=min(save.unlocked,page*20);show_menu()
func start_stage(index):
	clear_screen();stage_index=index;selection=index;page=int(index/20);deaths=0;tomb_order.clear()
	world=World.new(levels[index].compiled);world.lv.id=index+1;phase='ready';timer=0
	var container=SubViewportContainer.new();container.size=Vector2(1280,852);container.mouse_filter=Control.MOUSE_FILTER_IGNORE;screen.add_child(container)
	viewport=SubViewport.new();viewport.size=Vector2i(1280,852);viewport.own_world_3d=true;viewport.msaa_3d=Viewport.MSAA_4X;viewport.render_target_update_mode=SubViewport.UPDATE_ALWAYS;container.add_child(viewport)
	view=Stage.new();view.world=world;viewport.add_child(view)
	build_hud();play_music('stage_'+str(int(index/5)%4+1))
func build_hud():
	var info=UI.glass(screen,Vector2(20,18),Vector2(242,82),12.,.42);info.name='StageInfo'
	var title=UI.label(info,str(stage_index+1)+'|'+levels[stage_index].name[save.lang],Vector2(15,0),Vector2(212,40),25);title.text_overrun_behavior=TextServer.OVERRUN_TRIM_ELLIPSIS
	UI.rect(info,Color('#c7d0dc',.45),Vector2(15,41),Vector2(212,1))
	death_label=UI.label(info,text('deaths')+': 0',Vector2(15,42),Vector2(212,36),25)
	UI.icon(screen,'gear',Vector2(1038,18),Vector2(66,66),show_settings).name='HudSettings'
	UI.icon(screen,'map',Vector2(1116,18),Vector2(66,66),show_menu).name='HudMap'
	UI.icon(screen,'pause',Vector2(1194,18),Vector2(66,66),toggle_pause).name='HudPause'
	for index in 3:
		var bit=[1,2,8][index];var name_value=['left','right','up'][index];var area=UI.TOUCH[index];var diameter=120 if index<2 else 128
		var button=UI.icon(screen,name_value,area.position+Vector2((area.size.x-diameter)*.5,0),Vector2(diameter,diameter),func():pass,true);button.name='Touch'+str(bit)
		button.focus_mode=Control.FOCUS_NONE
		button.button_down.connect(func():mouse_bits|=bit;if bit==8:queued_jump=true;if phase=='ready':phase='play';hint.visible=false)
		button.button_up.connect(func():mouse_bits&=~bit)
	hint=UI.label(screen,text('startHint'),Vector2(390,765),Vector2(500,58),25);hint.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER;hint.add_theme_stylebox_override('normal',UI.style(Color('#26374a',.65),Color('#aebdcc',.64),2,13));hint.name='StartPrompt'
func options():return {'effects':save.effects,'reduced':save.reduced,'ambient':save.ambient,'high':save.high}
func _physics_process(_dt):
	if phase!='play' or not world:return
	var bits=mouse_bits
	for value in touches.values():bits|=value
	if Input.is_action_pressed('move_left') or Input.get_joy_axis(0,JOY_AXIS_LEFT_X)<-.25:bits|=1
	if Input.is_action_pressed('move_right') or Input.get_joy_axis(0,JOY_AXIS_LEFT_X)>.25:bits|=2
	var held=bool(bits&8) or Input.is_action_pressed('jump')
	if held:bits|=8
	if queued_jump or (held and not previous_jump):bits|=4
	queued_jump=false;previous_jump=held
	advance(bits)
func advance(bits):
	if phase!='play':return
	world.ev.clear();world.step(bits)
	for i in range(0,world.ev.size(),2):
		var code=world.ev[i];view.event(code,world.ev[i+1],save.effects and not save.reduced)
		if code in [1,2,3,4,6,16,19,20]:sound(code,world.ev[i+1])
	if world.dead:phase='dead';timer=0;deaths+=1;death_label.text=text('deaths')+': '+str(deaths);reset_inputs();hint.text=text({'spike':'tauntSpike','saw':'tauntSaw','crush':'tauntCrush','void':'tauntVoid','fake':'tauntFake'}.get(world.deathCause,'tauntVoid'));hint.visible=true
	elif world.won:phase='win';timer=0;reset_inputs();hint.visible=false
func _process(dt):
	if phase=='title':timer+=dt;if timer>.8:show_menu()
	if phase=='dead':
		timer+=dt
		if timer>.55:
			leave_tomb()
			if deaths%10==0:show_trouble()
			else:retry()
	if phase=='win':timer+=dt;if timer>=.95:finish()
	if view:view.update_art(0.0 if phase in ['paused','panel','settings','languages'] else dt,options())
	if soundscape and world:soundscape.update_world(world,dt,phase in ['play','win'],phase in ['paused','settings','languages'])
	if portrait:
		portrait.visible=get_window().size.y>get_window().size.x*1.1
		if portrait.visible and phase=='play':toggle_pause()
	if capture:
		capture_frames+=1
		if capture_frames==45:await RenderingServer.frame_post_draw;get_viewport().get_texture().get_image().save_png('res://artifacts/godot/native-stage.png');print('CAPTURE_SAVED');get_tree().quit()
func leave_tomb():
	if levels[stage_index].tombs<=0:return
	var cell=world.tombCell()
	if cell<0:return
	world.tomb[cell]=1;tomb_order.append(cell)
	if tomb_order.size()>levels[stage_index].tombs:world.tomb[tomb_order.pop_front()]=0
func retry():
	if not world:return
	world.reset();timer=0;phase='play';reset_inputs();hint.visible=false
	if soundscape:soundscape.stop_transients()
	if view:view.reset_feedback()
func restart():
	world.tomb.fill(0);world.revealed.fill(0);tomb_order.clear();deaths=0;death_label.text=text('deaths')+': 0';close_modal();retry()
func finish():
	phase='panel';save.unlocked=max(save.unlocked,min(149,stage_index+1));var key=str(stage_index)
	save.deaths[key]=min(save.deaths.get(key,999999),deaths);save.times[key]=min(save.times.get(key,999999),world.t/60.);persist()
	var panel=open_modal(text('complete'))
	UI.label(panel,'%s: %s     %s: %.2f'%[text('deaths'),deaths,text('time'),world.t/60.],Vector2(40,100),Vector2(600,60),28)
	if stage_index<149:UI.button(panel,text('next'),Vector2(65,185),Vector2(510,64),func():start_stage(stage_index+1)).grab_focus()
	UI.button(panel,text('replay'),Vector2(65,265),Vector2(245,64),func():close_modal();restart())
	UI.button(panel,text('menu'),Vector2(330,265),Vector2(245,64),show_menu)
func show_trouble():
	phase='panel';var panel=open_modal(text('tough'))
	var l=UI.label(panel,levels[stage_index].hint[save.lang],Vector2(45,100),Vector2(550,100),25);l.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	UI.button(panel,text('retry'),Vector2(65,240),Vector2(245,64),func():close_modal();retry()).grab_focus()
	UI.button(panel,text('menu'),Vector2(330,240),Vector2(245,64),show_menu)
func open_modal(title):
	modal_focus.clear()
	for control in screen.find_children('*','BaseButton',true,false):modal_focus.append([control,control.focus_mode]);control.focus_mode=Control.FOCUS_NONE
	reset_inputs();modal=Control.new();modal.size=Vector2(1280,852);screen.add_child(modal)
	var shade=ColorRect.new();shade.color=Color(.015,.025,.04,.52);shade.size=modal.size;modal.add_child(shade)
	var panel=Panel.new();panel.position=Vector2(320,210);panel.size=Vector2(640,390);panel.add_theme_stylebox_override('panel',UI.style(Color('#223246',.91),Color('#b8c5d2',.64),2,18));modal.add_child(panel)
	var heading=UI.label(panel,title,Vector2(30,20),Vector2(580,64),38,Color('#edf1f5'));heading.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER
	return panel
func close_modal():
	if is_instance_valid(modal):modal.queue_free();modal=null
	for entry in modal_focus:
		if is_instance_valid(entry[0]):entry[0].focus_mode=entry[1]
	modal_focus.clear()
	reset_inputs()
func toggle_pause():
	if phase=='paused':close_modal();phase=previous_phase;return
	if phase not in ['play','ready']:return
	previous_phase=phase;phase='paused'
	var panel=open_modal(text('paused'))
	UI.button(panel,text('resume'),Vector2(65,104),Vector2(510,62),toggle_pause).grab_focus()
	UI.button(panel,text('restart'),Vector2(65,180),Vector2(245,62),restart)
	UI.button(panel,text('menu'),Vector2(330,180),Vector2(245,62),show_menu)
	UI.button(panel,text('settings'),Vector2(65,258),Vector2(510,62),func():close_modal();phase=previous_phase;show_settings())
func show_settings():
	previous_phase=phase;phase='settings';var panel=open_modal(text('settings'));panel.position.y=100;panel.size.y=650
	var rows=[['muted',text('sound')],['haptics',text('vibration')],['ambient','배경 모션' if save.lang=='ko' else 'Scenery motion'],['effects','입체 광원 · 이펙트' if save.lang=='ko' else '3D effects'],['high','고품질 반사 · 그림자' if save.lang=='ko' else 'High art quality'],['reduced','모션 줄이기' if save.lang=='ko' else 'Reduce motion']]
	for i in rows.size():
		var key=rows[i][0];var button=CheckButton.new();button.text=rows[i][1];button.position=Vector2(45,95+i*66);button.size=Vector2(550,56);button.button_pressed=not save[key] if key=='muted' else save[key];panel.add_child(button)
		button.toggled.connect(func(enabled):save[key]=not enabled if key=='muted' else enabled;set_mute();persist())
		if i==0:button.grab_focus()
	UI.button(panel,text('language'),Vector2(45,505),Vector2(260,60),func():close_modal();phase=previous_phase;show_languages())
	UI.button(panel,text('close'),Vector2(330,505),Vector2(260,60),func():close_modal();phase=previous_phase)
func show_languages():
	previous_phase=phase;phase='languages';var panel=open_modal(text('language'));panel.position=Vector2(240,120);panel.size=Vector2(800,600)
	var langs=strings.labels.keys()
	for i in langs.size():
		var key=langs[i];var language_button=UI.button(panel,strings.labels[key],Vector2(30+(i%4)*190,100+int(i/4)*75),Vector2(170,60),func():save.lang=key;persist();close_modal();show_menu(),24)
		if key==save.lang:language_button.grab_focus()
	UI.button(panel,text('close'),Vector2(260,500),Vector2(280,60),func():close_modal();phase=previous_phase)
func focus_lost():
	reset_inputs()
	if not bypass_focus_pause and phase=='play':toggle_pause()
func touch_bit(at):
	return UI.touch_bit(at)
func _input(event):
	if event is InputEventMouseButton and event.pressed and phase=='ready':phase='play';hint.visible=false
	if event is InputEventScreenTouch or event is InputEventScreenDrag:
		if phase in ['ready','play']:
			if event is InputEventScreenTouch and not event.pressed:touches.erase(event.index)
			else:
				var before=touches.get(event.index,0);var bit=touch_bit(event.position);touches[event.index]=bit
				if bit==8 and before!=8:queued_jump=true
				if phase=='ready':phase='play';hint.visible=false
			get_viewport().set_input_as_handled()
	if event is InputEventKey and event.pressed and not event.echo:
		if event.physical_keycode==KEY_ESCAPE:
			if phase in ['play','ready','paused']:toggle_pause()
			elif phase in ['settings','languages']:close_modal();phase=previous_phase
			return
		if event.physical_keycode==KEY_R and phase in ['play','ready','dead']:
			if phase=='dead':leave_tomb()
			retry();return
		if phase=='ready':phase='play';hint.visible=false
	if event is InputEventJoypadButton and event.pressed:
		if event.button_index==JOY_BUTTON_START:toggle_pause()
		elif phase=='ready':phase='play';hint.visible=false

func _exit_tree():
	bgm.stop();bgm.stream=null
	# Lambdas retained by widgets are released with screen; mutable engine references are explicit.
	world=null;view=null;viewport=null;buttons.clear();touches.clear()
