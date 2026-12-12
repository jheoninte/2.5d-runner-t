import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {LEVELS} from '../src/neon/levels';import {COLS,Level,World,EV,TILE,PH,KIND} from '../src/core/sim';
import {StageView} from '../src/render/stage';import {stageArtProfile} from '../src/render/stage-art-profile';
import {ART_STAGE_COUNT,type ArtPreferences} from '../src/render/presentation';
import {replayInput} from '../src/core/stages/replay-input';import {key,type Act} from './solver';
const tapes:Record<string,Act[]>=JSON.parse(readFileSync('tools/witnesses-31-40.json','utf8'));
const options:ArtPreferences={enhancedEffects:true,quality:'high',reduceMotion:false,ambientMotion:true,flashes:false,shakeScale:0,hitStop:false};
const no={left:false,right:false,jumpDown:false,jumpHeld:false};
test('chapter four puzzle routes win and render without mutating source state',()=>{
 assert.ok(ART_STAGE_COUNT>=40);
 for(let n=30;n<40;n++){
  const meta=LEVELS[n],w=new World(new Level(meta.def)),v=new StageView(w,true);let held=false;
  const cues:{code:number;arg:number}[]=[];
  let phaseLanding=false, lowerLane=false, upperReturn=false, watchedLiveBeam=false;
  assert.equal(v.portals.endpoints.length,w.lv.portals.length);
  for(const action of tapes[meta.id]){for(let f=0;f<5;f++){
   const inp=replayInput(action,f,held);held=inp.jumpHeld;w.ev.length=0;w.step(inp);
   const snapshot=JSON.stringify([w.t,w.x,w.y,w.vx,w.vy,w.cool,w.keyMask,w.stage.key(w.t),[...w.revealed],[...w.crumble],w.ev]);
   v.update(w,w.t/60,false,1/60,true,options);
   assert.equal(snapshot,JSON.stringify([w.t,w.x,w.y,w.vx,w.vy,w.cool,w.keyMask,w.stage.key(w.t),[...w.revealed],[...w.crumble],w.ev]));
   for(let i=0;i<w.ev.length;i+=2)cues.push({code:w.ev[i],arg:w.ev[i+1]});
   const col=Math.floor((w.x+13)/TILE),row=Math.round((w.y+PH)/TILE);
   if(w.onGround&&w.lv.disapCells.includes(row*COLS+col))phaseLanding=true;
   if(w.onGround&&w.keyMask!==w.lv.allKeys&&row===15&&col>=18&&col<=23)lowerLane=true;
   if(w.onGround&&w.keyMask===w.lv.allKeys&&row===13&&col>=19&&col<=24)upperReturn=true;
   if(meta.id===39&&w.keyMask===w.lv.allKeys&&w.onGround&&Math.abs(w.vx)<1&&col===25&&w.laserActiveAt(0))watchedLiveBeam=true;
   for(const cell of w.lv.gateCells)assert.equal((v as any).tiles.get(cell).visible,!w.gateOpenAt(cell));
   if(w.won||w.dead)break;
  }if(w.won||w.dead)break;}
  assert.ok(w.won&&!w.dead,'stage'+meta.id);
  const args=(code:number)=>cues.filter(cue=>cue.code===code).map(cue=>cue.arg);
  if(meta.id===32)assert.ok(phaseLanding&&args(EV.REVEAL).length===6,'timed step and revealed return');
  if(meta.id===33)assert.ok(lowerLane&&upperReturn&&args(EV.TRIP).length===1,'underpass closes and return uses upper shelf');
  if(meta.id===34)assert.ok(args(EV.FALL_START).length>=1&&args(EV.CRUMBLE_GONE).length===4);
  if(meta.id===35){assert.deepEqual(args(EV.RUN),[1,2]);assert.equal(args(EV.SPRING).length,2);}
  if(meta.id===36)assert.deepEqual(cues.filter(cue=>cue.code===EV.TELEPORT||cue.code===EV.KEY).map(cue=>cue.code),[EV.TELEPORT,EV.KEY]);
  if(meta.id===37)assert.deepEqual(args(EV.REVERSE),[1,0]);
  if(meta.id===38)assert.deepEqual(args(EV.FLIP),[-1,1]);
  if(meta.id===39)assert.ok(watchedLiveBeam,'safe wait at the live return beam');
  if(meta.id===38||meta.id===40)assert.deepEqual(args(EV.TELEPORT).map(cell=>w.lv.portals.find(p=>p.row*COLS+p.col===cell)?.pair),[0,1]);
  const p=stageArtProfile(n,w.lv);assert.equal(p.stage,meta.id);assert.ok(p.arches?.length);assert.notEqual(p.title,'Crystal threshold');
  for(const site of p.sites.filter(s=>!s.front&&!s.ceiling)){const c=Math.floor(site.x+.22*site.z),r=Math.round(18-(site.y+.3*site.z+.12));for(const dx of [-1,0,1])assert.equal(w.lv.kind[r*32+c+dx],KIND.SOLID);}
  v.dispose();
 }
});
test('paired portal pulse reads genuine teleport, freezes on pause, cannot retrigger from a stale frame, clears on reset/off',()=>{
 const w=new World(new Level(LEVELS[35].def)),v=new StageView(w,true),p=w.lv.portals.find(p=>p.id===0)!;
 w.x=p.col*TILE+7;w.y=(p.row+1)*TILE-PH;w.step(no);assert.equal(w.cool,40);assert.ok(w.ev.includes(EV.TELEPORT));
 const target=w.lv.portals.find(q=>q.pair===p.pair&&q.id!==p.id)!;assert.ok(Math.abs(w.x-(target.col*TILE+7))<1);
 v.update(w,0,false,1/60,true,options);assert.ok(v.portals.endpoints.every(e=>e.pulse.visible));
 const tick=v.portals.endpoints[0].tick;v.update(w,100,false,0,true,options);assert.equal(v.portals.endpoints[0].tick,tick);
 const clone=w.clone();assert.equal(key(w,0,false),key(clone,0,false));
 v.update(w,100,true,0,false,{...options,reduceMotion:true,enhancedEffects:false});assert.ok(v.portals.endpoints.every(e=>!e.pulse.visible));
 v.update(w,100,false,0,true,options);assert.ok(v.portals.endpoints.every(e=>!e.pulse.visible));
 w.reset();v.update(w,0,false);assert.ok(v.portals.endpoints.every(e=>!e.pulse.visible&&e.iris.material.uniforms.ready.value===1));v.dispose();
});
test('portal transit draws a directional ripple and bounded particles at the active pair', () => {
  const w = new World(new Level(LEVELS[37].def));
  const view = new StageView(w, true);
  const source = w.lv.portals.find(p => p.pair === 1 && p.id === 0)!;
  w.x = source.col * TILE + 7;
  w.y = (source.row + 1) * TILE - PH;
  w.step(no);
  assert.ok(w.ev.includes(EV.TELEPORT));

  view.update(w, 0, false, 0, true, { ...options, quality: 'balanced' });
  for (const [i, p] of w.lv.portals.entries()) {
    const effect = view.portals.endpoints[i];
    const paired = p.pair === source.pair;
    assert.equal(effect.pulse.visible, paired);
    assert.ok(effect.motes.geometry.drawRange.count < effect.motes.geometry.getAttribute('seed').count);
    if (paired) {
      assert.equal(effect.direction, p.id === source.id ? -1 : 1);
      assert.equal(effect.pulse.material.uniforms.direction.value, effect.direction);
      assert.equal(effect.pulse.material.uniforms.progress.value, 0);
    }
  }
  view.dispose();
});
test('key-triggered folded bridge changes opacity exactly when the existing reveal executes',()=>{
 const w=new World(new Level(LEVELS[31].def)),v=new StageView(w,true),cell=8*32+8,k=w.lv.keys[0];
 v.update(w,0,false);assert.equal(w.revealed[cell],0);assert.ok((v as any).opacity.get((v as any).tiles.get(cell)).every((m:any)=>m.opacity===.06));
 w.x=k.col*TILE+7;w.y=k.row*TILE+6;w.step(no);assert.equal(w.keyMask,1);assert.equal(w.revealed[cell],0);
 w.step(no);v.update(w,0,true);assert.equal(w.revealed[cell],1);assert.ok((v as any).opacity.get((v as any).tiles.get(cell)).every((m:any)=>m.opacity===1));
 w.reset();v.update(w,0,false);assert.equal(w.revealed[cell],1);assert.equal(new World(w.lv).revealed[cell],0);v.dispose();
});
test('laser warning/core follows exact safe, warning and lethal phases after the real far-key trigger',()=>{
 const w=new World(new Level(LEVELS[38].def)),v=new StageView(w,true);let held=false;
 outer:for(const a of tapes['39'])for(let f=0;f<5;f++){const i=replayInput(a,f,held);held=i.jumpHeld;w.ev.length=0;w.step(i);if(w.keyMask===3)break outer;}
 assert.equal(w.keyMask,3);w.step(no);assert.equal(w.laserEnabledAt(0),true);let warning=0,active=0;
 const {periodTicks,safeTicks,warningTicks}=w.lv.stage.lasers[0];
 assert.deepEqual([periodTicks,safeTicks,warningTicks],[100,32,14]);
 const index=w.lv.lasers.findIndex(laser=>laser.col===24&&laser.row===14);
 for(let i=0;i<periodTicks;i++){
  v.update(w,0,true,0,false,{...options,enhancedEffects:false,reduceMotion:true});const art=(v as any).lasers[index],phase=w.laserPhaseAt(index);
  assert.equal(art.beam.visible,phase>=safeTicks);assert.equal(art.warning.visible,phase>=safeTicks-warningTicks&&phase<safeTicks);assert.equal(art.halo.visible,false);
  if(art.warning.visible)warning++;if(art.beam.visible)active++;
  w.ev.length=0;w.step(no);assert.equal(w.dead,false);
 }
 assert.equal(warning,warningTicks);assert.equal(active,periodTicks-safeTicks);
 while(w.laserPhaseAt(index)!==safeTicks-2)w.step(no);
 const hit=w.clone(),laser=w.lv.lasers[index];hit.x=laser.col*TILE+7;hit.y=laser.row*TILE+6;hit.vx=0;hit.vy=0;
 hit.step(no);assert.equal(hit.dead,false);assert.equal(hit.laserPhaseAt(index),safeTicks-1);
 hit.step(no);assert.equal(hit.dead,true);assert.equal(hit.deathCause,'spike');
 w.reset();v.update(w,0,false);assert.equal((v as any).lasers[0].beam.visible,false);v.dispose();
});
