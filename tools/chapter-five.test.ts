import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {LEVELS} from '../src/neon/levels';import {Level,World,TILE,KIND} from '../src/core/sim';
import {StageView} from '../src/render/stage';import {stageArtProfile} from '../src/render/stage-art-profile';
import {ART_STAGE_COUNT,type ArtPreferences} from '../src/render/presentation';import {replayInput} from '../src/core/stages/replay-input';import type {Act} from './solver';
const tapes:Record<string,Act[]>=JSON.parse(readFileSync('tools/witnesses-41-50.json','utf8'));
const options:ArtPreferences={enhancedEffects:true,quality:'high',reduceMotion:false,ambientMotion:true,flashes:false,shakeScale:0,hitStop:false};
const no={left:false,right:false,jumpDown:false,jumpHeld:false};
test('chapter five source witnesses win under rendering with gates, belt reversal and every laser phase unchanged',()=>{
 assert.ok(ART_STAGE_COUNT>=50);
 for(let n=40;n<50;n++){
  const meta=LEVELS[n],w=new World(new Level(meta.def)),v=new StageView(w,true);let held=false;
  for(const a of tapes[meta.id]){for(let f=0;f<5;f++){
   const inp=replayInput(a,f,held);held=inp.jumpHeld;w.ev.length=0;w.step(inp);
   const before=JSON.stringify([w.t,w.x,w.y,w.vx,w.vy,w.cool,w.keyMask,w.stage.key(w.t),[...w.hspike],[...w.crumble],w.ev]);
   v.update(w,w.t/60,false,1/60,true,options);
   assert.equal(before,JSON.stringify([w.t,w.x,w.y,w.vx,w.vy,w.cool,w.keyMask,w.stage.key(w.t),[...w.hspike],[...w.crumble],w.ev]));
   for(let i=0;i<w.lv.lasers.length;i++)assert.equal((v as any).lasers[i].beam.visible,w.laserActiveAt(i));
   for(const c of w.lv.gateCells)assert.equal((v as any).tiles.get(c).visible,!w.gateOpenAt(c));
   if(w.dead||w.won)break;
  }if(w.dead||w.won)break;}
  assert.ok(w.won&&!w.dead,'stage'+meta.id);
  const p=stageArtProfile(n,w.lv);assert.notEqual(p.title,'Crystal threshold');assert.ok(p.arches?.length);
  for(const s of p.sites.filter(s=>!s.ceiling&&!s.front)){const c=Math.floor(s.x+.22*s.z),r=Math.round(18-(s.y+.3*s.z+.12));for(const dx of [-1,0,1])assert.equal(w.lv.kind[r*32+c+dx],KIND.SOLID);assert.ok(!w.lv.lasers.some(l=>Math.abs(l.col-c)<1.6&&l.row<=r&&r-l.row<=4));}
  v.dispose();
 }
});
test('synchronized vertical laser columns share end hardware while each exact danger core remains source-sized',()=>{
 for(const [stage,groups]of [[46,1],[47,3],[48,2],[49,2],[50,2]]){
  const w=new World(new Level(LEVELS[stage-1].def)),v=new StageView(w,true),emitters=(v as any).lasers;
  assert.equal(emitters.length,w.lv.lasers.length);assert.equal(emitters.filter((e:any)=>e.top.visible).length,groups);assert.equal(emitters.filter((e:any)=>e.bottom.visible).length,groups);
  for(const e of emitters){assert.equal(e.beam.geometry.parameters.width,.2);assert.equal(e.beam.geometry.parameters.height,.8);}
  v.dispose();
 }
 const w=new World(new Level(LEVELS[45].def)),v=new StageView(w,true),e=(v as any).lasers[0];let remaining=1;
 for(const t of [0,40,79,80,100,109,110,179]){
  w.t=t;v.update(w,0,true,0,false,{...options,enhancedEffects:false,reduceMotion:true});
  assert.equal(e.phaseState,t<80?'safe':t<110?'warning':'active');assert.equal(e.guide.visible,t<80);assert.equal(e.beam.visible,t>=110);assert.equal(e.warning.visible,t>=80&&t<110);assert.equal(e.halo.visible,false);
  if(t<80){assert.ok(e.safeRemaining<=remaining);remaining=e.safeRemaining;}
 }
 w.t=108;w.x=14*TILE+7;w.y=14*TILE+6;w.vx=0;w.vy=0;w.step(no);assert.equal(w.dead,false);w.step(no);assert.equal(w.dead,true);assert.equal(w.deathCause,'spike');v.dispose();
});
test('47 transfers danger to the basin on the actual delayed key actions and never invents its own clock',()=>{
 const w=new World(new Level(LEVELS[46].def)),v=new StageView(w,true);let held=false;
 outer:for(const a of tapes['47'])for(let f=0;f<5;f++){const i=replayInput(a,f,held);held=i.jumpHeld;w.ev.length=0;w.step(i);if(w.keyMask===3)break outer;}
 const upper=w.lv.lasers.findIndex(l=>l.col===6),lower=w.lv.lasers.findIndex(l=>l.col===16),basin=w.lv.lasers.findIndex(l=>l.col===10);
 assert.equal(w.laserEnabledAt(upper),false);assert.equal(w.laserEnabledAt(basin),false);
 for(let i=1;i<=18;i++){w.ev.length=0;w.step(no);v.update(w,0,true,0,false,{...options,enhancedEffects:false,reduceMotion:true});assert.equal(w.laserEnabledAt(lower),false);assert.equal(w.laserEnabledAt(basin),i===18);assert.equal(w.dead,false);}
 assert.equal((v as any).lasers[basin].phaseState,'safe');assert.equal((v as any).lasers[lower].phaseState,'off');
 w.reset();v.update(w,0,false);assert.equal((v as any).lasers[basin].phaseState,'off');v.dispose();
});
test('41 selective gates open from their own keys, while the exit still needs both',()=>{
 const w=new World(new Level(LEVELS[40].def)),v=new StageView(w,true),near=w.lv.keys.find(k=>k.row===14)!,upper=w.lv.keys.find(k=>k.row===10)!;
 w.x=near.col*TILE+7;w.y=near.row*TILE+6;w.step(no);v.update(w,0,false);assert.equal(w.gateOpenAt(14*32+11),true);assert.equal(w.gateOpenAt(14*32+23),false);assert.equal((v as any).exitBars.visible,true);
 w.x=upper.col*TILE+7;w.y=upper.row*TILE+6;w.step(no);v.update(w,0,false);assert.equal(w.gateOpenAt(14*32+23),true);assert.equal((v as any).exitBars.visible,false);
 w.reset();v.update(w,0,false);assert.equal(w.gateOpenAt(14*32+11),false);assert.equal(w.gateOpenAt(14*32+23),false);v.dispose();
});
