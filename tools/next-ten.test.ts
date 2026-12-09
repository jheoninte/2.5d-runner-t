import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {LEVELS} from '../src/neon/levels';import {Level,World,TILE,RUN_FRAMES,KIND,qDelay} from '../src/core/sim';
import {StageView} from '../src/render/stage';import {goalPose} from '../src/render/goal-pose';
import {stageArtProfile} from '../src/render/stage-art-profile';
import {replayInput} from '../src/core/stages/replay-input';import type {Act} from './solver';
const tapes:Record<string,Act[]>=JSON.parse(readFileSync('tools/witnesses-11-20.json','utf8'));
test('next ten source witnesses retain clean wins and renderer follows every state without changing the world',()=>{
 for(let n=10;n<20;n++){
  const meta=LEVELS[n],w=new World(new Level(meta.def)),view=new StageView(w,true);let held=false;
  for(const a of tapes[String(meta.id)]){for(let f=0;f<5;f++){
   const inp=replayInput(a,f,held);held=inp.jumpHeld;w.step(inp);
   const before=JSON.stringify([w.t,w.x,w.y,w.vx,w.vy,w.runStage,w.runT,w.tripped,w.rev,[...w.fstate],[...w.fy],[...w.revealed],[...w.trapT],w.ev]);
   view.update(w,w.t/60,false,1/60,true);
   assert.equal(before,JSON.stringify([w.t,w.x,w.y,w.vx,w.vy,w.runStage,w.runT,w.tripped,w.rev,[...w.fstate],[...w.fy],[...w.revealed],[...w.trapT],w.ev]));
   for(const cell of w.lv.qCells)assert.equal((view as any).tiles.get(cell).visible,w.solid(cell%32,Math.floor(cell/32))&&!w.tomb[cell]);
   const pose=goalPose(w),door=(view as any).exit;assert.equal(door.position.x,pose.x);assert.equal(door.position.y,pose.y);assert.equal(door.visible,pose.visible);
   if(w.dead||w.won)break;
  }if(w.dead||w.won)break;}
  assert.equal(w.dead,false,'stage '+meta.id);assert.equal(w.won,true,'stage '+meta.id);
  const profile=stageArtProfile(n,w.lv);assert.equal(profile.stage,meta.id);assert.ok(profile.arches?.length);assert.ok(profile.sites.length>=4);
  view.dispose();
 }
});
test('fleeing goal uses original source hop endpoints, easing and90px arc through all destinations',()=>{
 const w=new World(new Level(LEVELS[14].def)),view=new StageView(w,true);
 for(let stage=1;stage<=w.lv.runDest.length;stage++)for(const tick of [0,1,12,23,24]){
  w.runStage=stage;w.runT=tick;view.update(w,0,true);const p=tick/RUN_FRAMES,ease=1-(1-p)**2,from=stage<=1?w.lv.exit:w.lv.runDest[stage-2],to=w.lv.runDest[stage-1],pose=goalPose(w);
  assert.equal(pose.x,(from.x+(to.x-from.x)*ease)/TILE+.5);assert.equal(pose.y,18-(from.y+(to.y-from.y)*ease+TILE-Math.sin(p*Math.PI)*90)/TILE);assert.equal(pose.moving,tick<RUN_FRAMES);
 }
 w.reset();view.update(w,0,false);assert.equal((view as any).exit.position.x,w.lv.exit.x/TILE+.5);view.dispose();
});
test('false finish reveals the real goal and fades its deceptive twin on original tripped clock, then resets',()=>{
 const w=new World(new Level(LEVELS[19].def)),view=new StageView(w,true),art=view as any;view.update(w,0,false);
 assert.equal(art.exit.visible,false);assert.equal(art.tripDoors.length,w.lv.kdoors.length);assert.ok(art.tripDoors.every((d:any)=>d.root.visible));
 for(const tick of [0,1,10,20]){w.tripped=tick;view.update(w,0,false);assert.equal(art.exit.visible,true);for(const d of art.tripDoors){assert.equal(d.root.visible,tick<20);assert.equal(d.light.intensity,12*Math.max(0,1-tick/20));}}
 w.reset();view.update(w,0,false);assert.equal(art.exit.visible,false);assert.ok(art.tripDoors.every((d:any)=>d.root.visible));view.dispose();
});
test('Q and q floors disappear at the authoritative threshold, including source-owned delay queries',()=>{
 for(const index of [13,19]){const w=new World(new Level(LEVELS[index].def)),view=new StageView(w,true),cell=w.lv.qCells[0],delay=qDelay(w.lv.qMode[cell],cell%32);
  for(const tick of [-1,0,delay-1,delay,delay+1]){w.tripped=tick;view.update(w,0,true);assert.equal((view as any).tiles.get(cell).visible,tick<delay);}
  w.reset();view.update(w,0,false);assert.equal((view as any).tiles.get(cell).visible,true);view.dispose();}
});
test('reverse field covers the original zone and retains a quiet static warning even with effects off',()=>{
 const w=new World(new Level(LEVELS[16].def)),view=new StageView(w,true),field=(view as any).controlFields[0],zone=w.lv.zones[0];
 w.x=zone.c0*TILE;w.y=zone.r0*TILE;view.update(w,0,true,0,false);assert.equal(field.veil.material.uniforms.fieldStrength.value,1);assert.equal(field.root.visible,true);assert.equal(field.root.position.x,zone.c0);
 w.x=40;view.update(w,0,true,0,false);assert.equal(field.veil.material.uniforms.fieldStrength.value,0);view.dispose();
});
