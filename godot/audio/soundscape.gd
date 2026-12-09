extends Node
## Precomputed material sounds. Presentation owns its own deterministic variation, never World RNG.
const RATE=44100
const TUNE={'voices':10,'step_distance':58.,'minimum_step':.15,'music_db':-22.,'sfx_db':-7.,'ambience_db':-21.,'mix_gain_db':14.}
const FAMILY={1:'jump',2:'land',3:'death',4:'clear',6:'crumble',16:'crumble',19:'jump',20:'crumble'}
static var bank:Dictionary={}
var voices:Array=[]
var ambience=AudioStreamPlayer.new()
var last_x=0.0
var last_tick=-1
var travel=0.0
var step_wait=0.0
var variant=0
var family_variants:Dictionary={}
var voice_cursor=0
var muted=false
var events:Array=[]
func _ready():
	build_buses()
	for i in TUNE.voices:
		var voice=AudioStreamPlayer.new();voice.bus='NT_SFX';voice.volume_db=TUNE.sfx_db;add_child(voice);voices.append(voice)
	ambience.bus='NT_Ambience';ambience.volume_db=TUNE.ambience_db;add_child(ambience)
	if bank.is_empty():
		for kind in ['step','jump','land','crumble','death','clear','ui','air']:
			bank[kind]=[]
			for take in (1 if kind in ['clear','air'] else 3):bank[kind].append(synthesize(kind,take))
	ambience.stream=bank.air[0]
func build_buses():
	for name_value in ['NT_Music','NT_SFX','NT_Ambience']:
		if AudioServer.get_bus_index(name_value)<0:
			AudioServer.add_bus();var idx=AudioServer.bus_count-1;AudioServer.set_bus_name(idx,name_value);AudioServer.set_bus_send(idx,'Master')
		AudioServer.set_bus_volume_db(AudioServer.get_bus_index(name_value),TUNE.mix_gain_db)
	if AudioServer.get_bus_effect_count(0)==0:
		var limiter=AudioEffectLimiter.new();limiter.ceiling_db=-2.;limiter.threshold_db=-1.;AudioServer.add_bus_effect(0,limiter)
	var sfx_bus=AudioServer.get_bus_index('NT_SFX')
	if AudioServer.get_bus_effect_count(sfx_bus)==0:
		var room=AudioEffectReverb.new();room.room_size=.65;room.damping=.72;room.wet=.10;room.dry=1.;AudioServer.add_bus_effect(sfx_bus,room)
func cue(kind:String,weight=1.):
	if muted or not bank.has(kind):return
	variant+=1;var takes=bank[kind];var index=int(family_variants.get(kind,-1)+1)%takes.size();family_variants[kind]=index
	var voice=voices[voice_cursor];voice_cursor=(voice_cursor+1)%voices.size();voice.stop();voice.stream=takes[index]
	voice.stream_paused=false;voice.set_meta('kind',kind)
	voice.pitch_scale=1. if kind=='clear' else 1.+sin(variant*2.4)*.025
	voice.volume_db=TUNE.sfx_db+linear_to_db(clamp(weight,.2,1.))-(5. if kind in ['step','ui'] else 0.)
	if DisplayServer.get_name()!='headless':voice.play()
	events.append(kind);if events.size()>32:events.pop_front()
func event(code,data):
	if FAMILY.has(code):cue(FAMILY[code],clamp(float(data),.4,1.) if code==2 else 1.)
func reset_observer():last_tick=-1;travel=0.;step_wait=0.
func stop_transients():
	for voice in voices:voice.stop()
	reset_observer()
func update_world(w,dt,active,suspended=false):
	var reset=last_tick<0 or w.t<last_tick
	if reset:travel=0.;step_wait=0.;last_x=w.x
	if active and not reset and w.t!=last_tick and w.onGround and not w.dead and not w.won:
		travel+=abs(w.x-last_x);step_wait+=dt
		if travel>=TUNE.step_distance and step_wait>=TUNE.minimum_step:cue('step',.65+min(abs(w.vx)/300.,1.)*.25);travel=fmod(travel,TUNE.step_distance);step_wait=0.
	elif not w.onGround:travel=0.
	last_tick=w.t;last_x=w.x
	if not muted and DisplayServer.get_name()!='headless':
		if not ambience.playing:ambience.play()
		ambience.stream_paused=suspended
	for voice in voices:voice.stream_paused=suspended and voice.get_meta('kind','')!='ui'
func set_muted(value):
	muted=value
	if muted:
		for voice in voices:voice.stop()
		ambience.stop()
static func synthesize(kind:String,take:int):
	var duration={'step':.19,'jump':.29,'land':.36,'crumble':.75,'death':.6,'clear':1.8,'ui':.1,'air':4.}[kind]
	var count=int(duration*RATE);var bytes=PackedByteArray();bytes.resize(count*2)
	var noise=RandomNumberGenerator.new();noise.seed=7411+take*103+int(kind.hash())
	var low=0.;var high=0.;var phase=0.;var bias=1.+take*.035
	for i in count:
		var t=float(i)/RATE;var white=noise.randf_range(-1.,1.);low+=.075*(white-low);high+=.38*(white-high)
		var grain=high-low;var sample=0.;var attack=1.-exp(-t*900.)
		if kind=='step' or kind=='land':
			var strong=kind=='land';var decay=24. if strong else 43.
			phase+=TAU*(108. if strong else 165.)*bias/RATE
			sample=(sin(phase)*exp(-t*decay)*.20+grain*exp(-t*(19. if strong else 30.))*.42+sin(TAU*613.*bias*t)*exp(-t*68.)*.045)*attack
		elif kind=='jump':
			var envelope=pow(sin(PI*min(1.,t/.29)),1.5)
			sample=grain*envelope*.25+sin(TAU*(410.*t+180.*t*t))*exp(-t*24.)*.034
		elif kind=='crumble':
			var knocks=pow(max(0.,sin(t*82.+take)),8.)
			sample=(low*.9+grain*.45*knocks+sin(TAU*71.*bias*t)*.15)*exp(-t*6.)*attack
		elif kind=='death':
			sample=(grain*.28+sin(TAU*(160.*t-45.*t*t))*.19+sin(TAU*381.*t)*.05)*exp(-t*10.)*attack
		elif kind=='clear':
			for note in 4:
				var age=t-note*.13
				if age>=0:
					var f=[587.33,880.,1174.66,1479.98][note]
					sample+=(sin(TAU*f*age)*.11+sin(TAU*f*2.76*age)*.025*exp(-age*8.))*exp(-age*3.2)*(1.-exp(-age*400.))
		elif kind=='ui':sample=(sin(TAU*940.*bias*t)*.11+grain*.06)*exp(-t*55.)*attack
		elif kind=='air':
			# Integer-cycle resonances and a seam window keep this ambience loop click-free.
			var window=pow(sin(PI*t/duration),2.)
			sample=(low*.17+sin(TAU*110.*t)*.018+sin(TAU*165.*t)*.010)*window
		var fade=min(1.,(duration-t)*160.);sample=clamp(sample*fade,-.65,.65)
		bytes.encode_s16(i*2,int(sample*32767.))
	var stream=AudioStreamWAV.new();stream.mix_rate=RATE;stream.format=AudioStreamWAV.FORMAT_16_BITS;stream.data=bytes
	if kind=='air':stream.loop_mode=AudioStreamWAV.LOOP_FORWARD;stream.loop_begin=0;stream.loop_end=count
	return stream
