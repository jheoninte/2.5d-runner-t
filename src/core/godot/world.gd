extends RefCounted
## Native 60 Hz port of src/core/sim.ts. Renderer never advances game rules.
const Scheduler=preload('res://src/core/godot/stage_runtime.gd')
const TILE=40
const COLS=32
const ROWS=18
const PW=26
const PH=34
const DT=1.0/60
var lv:Dictionary
var stage
var x=0.0
var y=0.0
var vx=0.0
var vy=0.0
var gdir=1
var onGround=false
var coyote=0
var jbuf=0
var jumping=false
var face=1
var rev=false
var cool=0
var t=0
var dead=false
var deathCause=''
var won=false
var keyMask=0
var runStage=0
var runT=0
var tripped=-1
var crumble:Array=[]
var revealed:Array=[]
var dpass:Array=[]
var hspike:Array=[]
var fstate:Array=[]
var trapT:Array=[]
var zt:Array=[]
var tomb:Array=[]
var fy=PackedFloat32Array()
var fvy=PackedFloat32Array()
var ev:Array=[]

func _init(level:Dictionary):
	lv=level;stage=Scheduler.new(lv.stage)
	for a in [crumble,revealed,dpass,trapT,tomb]:a.resize(576);a.fill(0)
	hspike.resize(lv.hspikes.size());fstate.resize(lv.fallers.size());fy.resize(fstate.size());fvy.resize(fstate.size());zt.resize(lv.zspikes.size())
	reset()

func reset():
	x=lv.start.x;y=lv.start.y;vx=0;vy=0;gdir=1;onGround=false;face=1;stage.reset()
	coyote=0;jbuf=0;jumping=false;rev=false;cool=0;t=0;dead=false;deathCause='';won=false;keyMask=0
	crumble.fill(-1);dpass.fill(0);hspike.fill(-1);fstate.fill(0);fy.fill(0);fvy.fill(0)
	runStage=0;runT=0;tripped=-1;trapT.fill(-1);zt.fill(-1);ev.clear()

func push(code:int,data=0):ev.append(code);ev.append(data)
static func overlap(ax,ay,aw,ah,b):return ax<b.x+b.w and ax+aw>b.x and ay<b.y+b.h and ay+ah>b.y
static func moverX(col,time):
	var p=fmod(time*100.0*DT,320.0)
	return col*40+6+(p if p<160 else 320-p)
static func zX(dir,time):return 1300-max(0,time-24)*DT*720 if dir<0 else -50+max(0,time-24)*DT*120
static func qDelay(mode,col):return 12+(31-col)*7 if mode==1 else 20

func laser_group(index):
	var l=lv.lasers[index]
	return int(lv.stage.laserAt[int(l.row)*32+int(l.col)])
func laserPhaseAt(index):
	var l=lv.lasers[index];var g=laser_group(index)
	return posmod(t+int(l.col)*7+int(l.row)*11,180) if g<0 else stage.phase(g,t)
func laserSafeAt(index):
	var g=laser_group(index)
	return 110 if g<0 else lv.stage.lasers[g].safeTicks
func laserWarningAt(index):
	var g=laser_group(index)
	return 30 if g<0 else lv.stage.lasers[g].warningTicks
func laserEnabledAt(index):
	var g=laser_group(index)
	return g<0 or bool(stage.enabled[g])
func laserActiveAt(index):return laserEnabledAt(index) and laserPhaseAt(index)>=laserSafeAt(index)
func gateOpenAt(cell):
	var mask=int(lv.stage.gateMask[cell])
	if mask<0:mask=(1<<lv.keys.size())-1
	return keyMask&mask==mask
func tripElapsedAt(cell):
	var b=int(lv.stage.bindingAt[cell])
	return (-1 if stage.trip[b]<0 else t-stage.trip[b]) if lv.stage.owned[cell] else tripped

func tombCell():
	if deathCause=='void':return -1
	var c=int(floor((x+13)/40));var r=int(floor((y+PH-1)/40));var i=r*32+c
	if c<1 or c>=31 or r<1 or r>16 or tomb[i] or lv.kind[i]!=0 or lv.stage.noTomb[i]:return -1
	var spike=false
	for s in lv.spikes:
		if floor(s.x/40)==c and floor(s.y/40)==r:spike=true
	for s in lv.hspikes:
		if s.col==c and s.row==r:spike=true
	return i if solid(c,r+1) or spike else -1

func surface():
	var row=int(floor((y+PH+.01 if gdir==1 else y-.01)/40))
	var spring=-1;var best=0.0;var belt=0.0;var total=0.0
	for c in range(max(0,int(floor(x/40))),min(31,int(floor((x+PW-.001)/40)))+1):
		if not solid(c,row):continue
		var width=max(0.0,min(x+PW,(c+1)*40)-max(x,c*40))
		if not width:continue
		var i=row*32+c;total+=width
		if tomb[i]:continue
		if lv.kind[i]==9 and width>best:spring=i;best=width
		var b=int(lv.stage.bindingAt[i])
		belt+=width*(stage.belts[b] if b>=0 and stage.belts[b] else lv.belt[i])
	return {'spring':spring,'belt':belt/total if total else 0.0}

func disapVisible(i,time=-1):return posmod((t if time<0 else time)+int(lv.disapPhase[i]),192)<120
func solid(c:int,r:int):
	if c<0 or c>=32 or r<0:return true
	if r>=18:return false
	var i=r*32+c
	if tomb[i]:return true
	match int(lv.kind[i]):
		1,9,10:return true
		11:return not gateOpenAt(i)
		2:return crumble[i]<9999
		4:return true
		5:return disapVisible(i) and not dpass[i]
		6:return fstate[int(lv.fallerAt[i])]==0
		7:return trapT[i]<lv.trapDelay[i]
		8:return tripElapsedAt(i)<qDelay(lv.qMode[i],c)
	return false
func inZone(type):
	var cx=x+13;var cy=y+17
	for z in lv.zones:
		if z.type==type and cx>=z.c0*40 and cx<(z.c1+1)*40 and cy>=z.r0*40 and cy<(z.r1+1)*40:return true
	return false
func touchCell(c,r,landing):
	if c<0 or c>=32 or r<0 or r>=18:return
	var i=r*32+c;var k=lv.kind[i]
	if k==4 and not lv.stage.owned[i] and not revealed[i]:revealed[i]=1;push(9,i)
	if k==2 and not lv.stage.owned[i] and landing and crumble[i]==-1:crumble[i]=0;push(5,i)

func step(bits:int):
	if dead or won:return
	t+=1
	var previousKeys=keyMask
	for value in lv.disapCells:
		var i=int(value);var c=i%32;var r=int(i/32)
		var ov=x<(c+1)*40 and x+PW>c*40 and y<(r+1)*40 and y+PH>r*40
		if dpass[i]:
			if not ov:dpass[i]=0
		elif ov and disapVisible(i) and not disapVisible(i,t-1):dpass[i]=1
	var g=-1 if inZone('g') else 1
	if g!=gdir:gdir=g;onGround=false;coyote=0;push(10,g)
	var reversed=inZone('c')
	if reversed!=rev:rev=reversed;push(14,int(rev))
	var dir=int(bool(bits&2))-int(bool(bits&1))
	if rev:dir=-dir
	if dir!=0:face=dir
	var belt=surface().belt if onGround else 0
	var target=dir*300+belt*140
	var acc=(3400 if onGround else 2300) if dir!=0 else (3800 if onGround else 1500)
	if vx<target:vx=min(target,vx+acc*DT)
	elif vx>target:vx=max(target,vx-acc*DT)
	if bits&4:jbuf=6
	elif jbuf>0:jbuf-=1
	if onGround:coyote=6
	elif coyote>0:coyote-=1
	if jbuf>0 and coyote>0:
		vy=-720*gdir;jumping=true;jbuf=0;coyote=0;onGround=false;push(1)
	if jumping:
		if vy*gdir>=0:jumping=false
		elif not bits&8 and abs(vy)>720*.45:vy=-720*.45*gdir;jumping=false
	vy+=2000*gdir*DT;vy=clamp(vy,-1000,1000)
	x+=vx*DT;resolveX()
	var prevVy=vy;var wasGround=onGround
	y+=vy*DT;onGround=resolveY()
	if onGround and not wasGround and abs(prevVy)>260:push(2,min(1.0,abs(prevVy)/1000))
	if onGround:
		var i=surface().spring
		if i>=0:vy=-1000*gdir;onGround=false;coyote=0;jbuf=0;jumping=false;push(19,i)
	updateTriggers();stage.step(self,previousKeys);checkHazards()

func resolveX():
	var c0=int(floor(x/40));var c1=int(floor((x+PW-.001)/40));var r0=int(floor(y/40));var r1=int(floor((y+PH-.001)/40))
	for r in range(r0,r1+1):
		for c in range(c0,c1+1):
			if not solid(c,r):continue
			if vx>0:x=c*40-PW
			elif vx<0:x=(c+1)*40
			else:continue
			vx=0;touchCell(c,r,false)
func resolveY():
	var landed=false
	var c0=int(floor(x/40));var c1=int(floor((x+PW-.001)/40));var r0=int(floor(y/40));var r1=int(floor((y+PH-.001)/40))
	for r in range(r0,r1+1):
		for c in range(c0,c1+1):
			if not solid(c,r):continue
			if vy>0:
				y=r*40-PH
				if gdir==1:landed=true;touchCell(c,r,true)
				else:touchCell(c,r,false)
			elif vy<0:
				y=(r+1)*40
				if gdir==-1:landed=true;touchCell(c,r,true)
				else:touchCell(c,r,false)
			else:continue
			vy=0
	return landed

func updateTriggers():
	var cx=x+13;var cy=y+17
	for k in lv.keys.size():
		var key=lv.keys[k]
		if not keyMask&(1<<k) and abs(cx-(key.col+.5)*40)<28 and abs(cy-(key.row+.5)*40)<30:keyMask|=1<<k;push(20,k)
	for value in lv.hiddenCells:
		var i=int(value)
		if lv.stage.owned[i] or revealed[i]:continue
		if abs(i%32*40+20-cx)<62 and abs(int(i/32)*40+20-cy)<62:revealed[i]=1;push(9,i)
	for k in lv.hspikes.size():
		var hs=lv.hspikes[k]
		if hspike[k]==-1:
			if lv.stage.owned[int(hs.row)*32+int(hs.col)]:continue
			if abs(cx-(hs.col*40+20))<110 and abs(cy-(hs.row*40+20))<90:hspike[k]=0;push(7,k)
		elif hspike[k]<30:hspike[k]+=1
	for value in lv.crumbleCells:
		var i=int(value)
		if crumble[i]>=0 and crumble[i]<9999:
			crumble[i]+=1
			if crumble[i]>=20:crumble[i]=9999;push(6,i)
	for k in lv.fallers.size():
		var f=lv.fallers[k]
		if fstate[k]==0:
			if abs(cx-(f.col*40+20))<46 and cy>(f.row+1)*40 and cy-(f.row+1)*40<420:fstate[k]=1;fvy[k]=0;push(11,k)
		elif fstate[k]==1:
			fvy[k]+=3200*DT;fy[k]+=fvy[k]*DT
			var rowBelow=int(floor(((f.row+1)*40+fy[k])/40))
			if rowBelow>=18 or solid(int(f.col),rowBelow):fstate[k]=2;push(12,k)
	var hops=lv.runDest.size()
	if hops:
		if runT<24 and runStage>0:runT+=1
		if runStage<hops and (runStage==0 or runT>=24):
			var at=lv.exit if runStage==0 else lv.runDest[runStage-1]
			if abs(cx-(at.x+20))<130 and abs(cy-(at.y+20))<100:runStage+=1;runT=0;push(15,runStage);trip()
	for value in lv.trapCells:
		var i=int(value)
		if trapT[i]==-1:
			var hx=i%32*40+20;var hy=int(i/32)*40+20
			if abs(cx-hx)<56 and cy<hy and hy-cy<100:trapT[i]=0;push(16,i)
		elif trapT[i]<9999:trapT[i]+=1
	if tripped>=0 and tripped<9999:tripped+=1
	for k in lv.zspikes.size():
		var z=lv.zspikes[k]
		if zt[k]==-1:
			if lv.stage.owned[int(z.row)*32+int(z.col)]:continue
			if cx>z.col*40:zt[k]=0;push(18,k)
		elif zt[k]<9999:zt[k]+=1
	if cool>0:cool-=1
	elif not lv.portals.is_empty():
		for p in lv.portals:
			if abs(p.col*40+20-cx)<22 and abs(p.row*40+20-cy)<26:
				var teleported=false
				for dest in lv.portals:
					if dest.pair==p.pair and dest.id!=p.id:
						x=dest.col*40+7;y=(dest.row+1)*40-PH-.01 if gdir==1 else dest.row*40+.01
						vy=0;cool=40;push(8,int(dest.row)*32+int(dest.col));teleported=true;break
				if teleported:break

func trip():
	if tripped<0:tripped=0;push(17)
func die(cause):dead=true;deathCause=cause;push(3)
func checkHazards():
	var hx=x+5;var hy=y+5;var hw=PW-10;var hh=PH-10
	for k in lv.lasers.size():
		var l=lv.lasers[k]
		if laserActiveAt(k) and overlap(hx,hy,hw,hh,{'x':l.col*40+16,'y':l.row*40+4,'w':8,'h':32}):die('spike');return
	for s in lv.spikes:
		if overlap(hx,hy,hw,hh,s):die('spike');return
	for k in lv.hspikes.size():
		var hs=lv.hspikes[k]
		if hspike[k]>=14 and overlap(hx,hy,hw,hh,{'x':hs.col*40+6,'y':hs.row*40+(0 if hs.flip else 18),'w':28,'h':22}):die('spike');return
	for m in lv.movers:
		if overlap(hx,hy,hw,hh,{'x':moverX(m.col,t)+2,'y':m.row*40+14,'w':24,'h':24}):die('saw');return
	for k in lv.fallers.size():
		var f=lv.fallers[k]
		if fstate[k]==1 and overlap(hx,hy,hw,hh,{'x':f.col*40+3,'y':f.row*40+fy[k]+4,'w':34,'h':36}):die('crush');return
	for k in lv.zspikes.size():
		var z=lv.zspikes[k]
		if zt[k]<24:continue
		var rect={'x':zX(z.dir,zt[k]),'y':z.row*40+(16 if z.dir<0 else 2),'w':36 if z.dir<0 else 28,'h':22 if z.dir<0 else 36}
		if overlap(hx,hy,hw,hh,rect):die('spike');return
	if y>780 or y< -80:die('void');return
	for d in lv.backDoors:
		if overlap(x,y,PW,PH,{'x':d.x+8,'y':d.y+4,'w':d.w-16,'h':d.h-4}):
			x=lv.start.x;y=lv.start.y;vx=0;vy=0;onGround=false;push(8,int((lv.start.y+PH-1)/40)*32+int(lv.start.x/40));return
	for d in lv.kdoors:
		if overlap(x,y,PW,PH,{'x':d.x+8,'y':d.y+4,'w':d.w-16,'h':d.h-4}):trip()
	for f in lv.fakes:
		if overlap(hx,hy,hw,hh,{'x':f.x+8,'y':f.y+4,'w':f.w-16,'h':f.h-4}):die('fake');return
	var hops=lv.runDest.size()
	if hops and not(runStage==hops and runT>=24):return
	var required=int(lv.stage.exitMask)
	if required<0:required=(1<<lv.keys.size())-1
	if keyMask&required!=required:return
	var e=lv.runDest[hops-1] if hops else lv.exit
	if overlap(x,y,PW,PH,{'x':e.x+8,'y':e.y+4,'w':e.w-16,'h':e.h-4}):won=true;push(4)
