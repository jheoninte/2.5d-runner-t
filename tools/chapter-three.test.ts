import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {LEVELS} from '../src/neon/levels';
import {World,Level,KIND,EV,SPRING_V,TILE,PH} from '../src/core/sim';
import {replayInput} from '../src/core/stages/replay-input';
import {StageView} from '../src/render/stage';import {stageArtProfile} from '../src/render/stage-art-profile';
import {ART_STAGE_COUNT,type ArtPreferences} from '../src/render/presentation';
import {key,type Act} from './solver';
const neutral={left:false,right:false,jumpDown:false,jumpHeld:false};
const options:ArtPreferences={enhancedEffects:true,quality:'high',reduceMotion:false,flashes:false,shakeScale:0,hitStop:false,ambientMotion:true};
const tapes:Record<string,Act[]>=JSON.parse(readFileSync('tools/witnesses-21-30.json','utf8'));

test('chapter three fresh witnesses win with matching devices, locks and source state under every render',()=>{
 assert.ok(ART_STAGE_COUNT>=30);
 for(let n=20;n<30;n++){
  const meta=LEVELS[n],w=new World(new Level(meta.def)),view=new StageView(w,true);let held=false;
  assert.equal(view.devices.springs.size,w.lv.kind.filter(k=>k===KIND.SPRING).length);
  assert.equal(view.devices.belts.size,w.lv.kind.filter(k=>k===KIND.BELT).length);
  for(const action of tapes[meta.id]){
   for(let f=0;f<5;f++){
    const input=replayInput(action,f,held);held=input.jumpHeld;w.ev.length=0;w.step(input);
    const before=JSON.stringify([w.t,w.x,w.y,w.vx,w.vy,w.coyote,w.jbuf,w.keyMask,w.stage.key(w.t),[...w.crumble],[...w.hspike],w.ev]);
    view.update(w,w.t/60,false,1/60,true,options);
    assert.equal(before,JSON.stringify([w.t,w.x,w.y,w.vx,w.vy,w.coyote,w.jbuf,w.keyMask,w.stage.key(w.t),[...w.crumble],[...w.hspike],w.ev]));
    const mask=w.lv.stage.exitMask<0?w.lv.allKeys:w.lv.stage.exitMask;
    assert.equal((view as any).exitBars?.visible??false,(w.keyMask&mask)!==mask);
    if(w.dead||w.won)break;
   }if(w.dead||w.won)break;
  }
  assert.ok(w.won&&!w.dead,'stage'+meta.id);
  const profile=stageArtProfile(n,w.lv);assert.equal(profile.stage,meta.id);assert.ok(profile.arches?.length);assert.notEqual(profile.title,'Crystal threshold');
  for(const site of profile.sites.filter(s=>!s.ceiling&&!s.front)){const c=Math.floor(site.x+.22*site.z),r=Math.round(18-(site.y+.3*site.z+.12));for(const dx of [-1,0,1])assert.equal(w.lv.kind[r*32+c+dx],KIND.SOLID);}
  w.reset();view.update(w,0,false);assert.ok([...view.devices.springs.values()].every(s=>s.plate.position.y===0));view.dispose();
 }
});

test('spring body follows a real automatic launch without changing the top plane, timers, pause or reduced state',()=>{
 const w=new World(new Level(LEVELS[20].def)),view=new StageView(w,true),[cell,spring]=[...view.devices.springs][0];
 w.x=(cell%32)*TILE+7;w.y=Math.floor(cell/32)*TILE-PH;w.coyote=0;w.jbuf=3;
 w.step(neutral);assert.equal(w.vy,-SPRING_V);assert.equal(w.coyote,0);assert.equal(w.jbuf,0);assert.ok(w.ev.includes(EV.SPRING));
 view.update(w,w.t/60,false,1/60,true,options);
 for(let i=0;i<5;i++){w.ev.length=0;w.step(neutral);view.update(w,w.t/60,false,1/60,true,options);}
 assert.ok(spring.plate.position.y<0);assert.ok(spring.coil.scale.y<1);const compressed=spring.plate.position.y;
 view.update(w,100,false,0,true,options);assert.equal(spring.plate.position.y,compressed);
 view.update(w,100,true,0,false,{...options,reduceMotion:true,enhancedEffects:false});assert.ok(spring.plate.position.y===0);
 w.reset();view.update(w,0,false);assert.ok(spring.plate.position.y===0);view.dispose();
});

test('return-key belt reversal is deterministic, solver-keyed and readable with motion/effects off',()=>{
 const w=new World(new Level(LEVELS[29].def)),view=new StageView(w,true),cell=15*32+12,art=view.devices.belts.get(cell)!;
 const k=w.lv.keys[0];w.x=k.col*40+7;w.y=k.row*40+6;w.step(neutral);view.update(w,0,false,0,true,options);
 assert.equal(w.keyMask,1);assert.equal(art.direction,1);const before=key(w,0,false),clone=w.clone();
 w.step(neutral);clone.step(neutral);view.update(w,0,true,0,false,{...options,enhancedEffects:false,ambientMotion:false,reduceMotion:true});
 assert.equal(key(w,0,false),key(clone,0,false));assert.notEqual(key(w,0,false),before);
 assert.equal(art.direction,-1);assert.equal(art.arrows.scale.x,-1);assert.equal(art.tread.material.uniforms.clock.value,0);
 w.reset();view.update(w,0,false);assert.equal(art.direction,1);view.dispose();
});

test('summit key schedules only the new return lip, preserving safe summit banks and reset',()=>{
 const w=new World(new Level(LEVELS[28].def)),keyAt=w.lv.keys.find(k=>k.row===6)!;
 w.x=keyAt.col*TILE+7;w.y=6*TILE+6;w.step(neutral);assert.ok(w.keyMask);
 w.x=29*TILE;w.y=6*TILE+6;
 for(let t=0;t<43;t++){w.step(neutral);assert.ok(!w.dead);}
 assert.equal(w.solid(24,7),true);w.step(neutral);
 assert.equal(w.solid(24,7),false);assert.equal(w.solid(25,7),false);assert.equal(w.solid(27,7),true);
 w.reset();assert.equal(w.solid(24,7),true);assert.equal(w.crumble[7*32+24],-1);
});
