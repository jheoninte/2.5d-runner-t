extends RefCounted
const MAX_PENDING=64
var compiled:Dictionary
var inside:Array=[]
var fires:Array=[]
var cooldown:Array=[]
var enabled:Array=[]
var anchor:Array=[]
var belts:Array=[]
var trip:Array=[]
var signals:Array=[]
var nextSignals:Array=[]
var active:Array=[]
var due:Array=[]
var action:Array=[]
var depth:Array=[]
var sequence:Array=[]
var nextSequence=0

func _init(data:Dictionary):
	compiled=data
	var n=data.triggers.size()
	inside.resize(n);fires.resize(n);cooldown.resize(n)
	enabled.resize(data.lasers.size());anchor.resize(enabled.size())
	belts.resize(data.bindings.size());trip.resize(belts.size())
	signals.resize(data.signals.size());nextSignals.resize(signals.size())
	var cap=MAX_PENDING if n else 0
	active.resize(cap);due.resize(cap);action.resize(cap);depth.resize(cap);sequence.resize(cap)
	reset()

func reset():
	for a in [inside,fires,cooldown,anchor,belts,active,due,action,depth,sequence]:a.fill(0)
	for a in [trip,signals,nextSignals]:a.fill(-1)
	nextSequence=0
	for i in enabled.size():enabled[i]=int(compiled.lasers[i].initiallyEnabled)

func phase(group:int,t:int):
	var g=compiled.lasers[group]
	return posmod(t-anchor[group]+int(g.phaseOffsetTicks),int(g.periodTicks))

func before(a:int,b:int):
	var aa=compiled.actions[action[a]];var bb=compiled.actions[action[b]]
	var left=[due[a],compiled.triggers[int(aa.trigger)].priority,aa.trigger,aa.decl,sequence[a]]
	var right=[due[b],compiled.triggers[int(bb.trigger)].priority,bb.trigger,bb.decl,sequence[b]]
	for k in left.size():
		if left[k]!=right[k]:return left[k]<right[k]
	return false

func step(w,previousKeys:int):
	var c=compiled
	if c.triggers.is_empty():return
	signals.assign(nextSignals);nextSignals.fill(-1)
	for index in c.triggers.size():
		var tr=c.triggers[index];var fire=false;var dep=0
		if tr.event=='enterZone':
			var z=tr.region;var x=(w.x+13)/40;var y=(w.y+17)/40
			var within=x>=z.c0 and x<z.c1+1 and y>=z.r0 and y<z.r1+1
			fire=within and not inside[index];inside[index]=int(within)
		elif tr.event=='collectKey':
			var mask=int(c.bindings[int(tr.source)].keyMask)
			fire=bool(w.keyMask&mask) and not bool(previousKeys&mask)
		else:dep=signals[int(tr.source)];fire=dep>=0
		if not fire or w.t<cooldown[index] or (tr.max>0 and fires[index]>=tr.max):continue
		assert(dep<=4 and active.count(0)>=tr.actions.size(),'Stage scheduler capacity/depth exceeded')
		if tr.max:fires[index]+=1
		cooldown[index]=w.t+int(tr.cooldown)
		for ai in tr.actions:
			var slot=active.find(0);active[slot]=1;due[slot]=w.t+int(c.actions[int(ai)].delay)
			action[slot]=int(ai);depth[slot]=dep;sequence[slot]=nextSequence;nextSequence+=1
	var executed=0
	while true:
		var slot=-1
		for i in active.size():
			if active[i] and due[i]<=w.t and (slot<0 or before(i,slot)):slot=i
		if slot<0:break
		executed+=1;assert(executed<=16,'Stage scheduler per-tick budget exceeded')
		var a=c.actions[action[slot]];var dep=depth[slot];active[slot]=0
		var target=int(a.target);var op=int(a.op)
		if op==6:nextSignals[target]=max(nextSignals[target],dep+1);continue
		var binding=c.bindings[target]
		if op==5:
			var g=int(binding.group)
			if not enabled[g] and a.value:anchor[g]=w.t+int(c.lasers[g].phaseOffsetTicks)
			enabled[g]=int(a.value);continue
		if op==4:belts[target]=int(a.value);continue
		for cellValue in binding.cells:
			var cell=int(cellValue)
			if op==1 and w.crumble[cell]==-1:w.crumble[cell]=0;w.push(5,cell)
			if op==2 and trip[target]<0:trip[target]=w.t;w.push(17)
			if op==0 and binding.type=='hiddenBlock' and not w.revealed[cell]:w.revealed[cell]=1;w.push(9,cell)
			if op==0 and binding.type=='hiddenSpike':
				for k in w.lv.hspikes.size():
					var s=w.lv.hspikes[k]
					if int(s.row)*32+int(s.col)==cell and w.hspike[k]<0:w.hspike[k]=0;w.push(7,k)
			if op==3:
				for k in w.lv.zspikes.size():
					var s=w.lv.zspikes[k]
					if int(s.row)*32+int(s.col)==cell and w.zt[k]<0:w.zt[k]=0;w.push(18,k)
