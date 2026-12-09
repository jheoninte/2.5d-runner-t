import test from 'node:test';import assert from 'node:assert/strict';
import {LEVELS} from '../src/neon/levels';import {Level,World,KIND,TILE,qDelay} from '../src/core/sim';
import {terrainGlitchState} from '../src/render/terrain-glitch';import {ART,type ArtPreferences} from '../src/render/presentation';
const options:ArtPreferences={enhancedEffects:true,quality:'high',reduceMotion:false,flashes:true,shakeScale:0,hitStop:false,ambientMotion:true};
test('ghost interference only runs nearby and settings/pause do not alter the non-solid source state',()=>{
 const w=new World(new Level(LEVELS[10].def)),cell=w.lv.kind.findIndex(k=>k===KIND.GHOST),g=ART.terrainGlitch;
 assert.equal(terrainGlitchState(w,cell,1,options).enabled,false);
 w.x=(cell%32)*TILE-70;w.y=606;
 const time=g.period*8-(cell%5)*g.period/7+g.attack;
 const before=JSON.stringify([w.x,w.y,w.t,w.rev,w.ev,[...w.tomb],[...w.trapT]]),a=terrainGlitchState(w,cell,time,options);
 assert.ok(a.enabled&&a.power>.8&&Math.abs(a.shift)<=g.bodyShift);assert.deepEqual(a,terrainGlitchState(w,cell,time,options));
 assert.equal(w.solid(cell%32,Math.floor(cell/32)),false);assert.equal(before,JSON.stringify([w.x,w.y,w.t,w.rev,w.ev,[...w.tomb],[...w.trapT]]));
 const off=terrainGlitchState(w,cell,time,{...options,enhancedEffects:false});assert.equal(off.enabled,false);assert.equal(off.power,0);assert.equal(off.shift,0);
 for(const quiet of [{...options,reduceMotion:true},{...options,flashes:false},{...options,ambientMotion:false}]){const state=terrainGlitchState(w,cell,time,quiet);assert.equal(state.quiet,true);assert.equal(state.clock,0);assert.equal(state.shift,0);}
 w.reset();assert.equal(terrainGlitchState(w,cell,time,options).enabled,false);
});
test('physical trap art gives no early tell, reacts to original arming state and disappears at source thresholds',()=>{
 for(const [index,kind]of [[1,KIND.TRAP],[13,KIND.QDROP],[18,KIND.CRUMBLE]]){
  const w=new World(new Level(LEVELS[index].def)),cell=w.lv.kind.findIndex(k=>k===kind);
  assert.ok(cell>=0);assert.equal(terrainGlitchState(w,cell,0,options).enabled,false);
  if(kind===KIND.TRAP)w.trapT[cell]=0;if(kind===KIND.CRUMBLE)w.crumble[cell]=0;
  if(kind===KIND.QDROP){const delay=qDelay(w.lv.qMode[cell],cell%32);w.tripped=delay-ART.terrainGlitch.warningTicks;assert.equal(terrainGlitchState(w,cell,0,options).enabled,false);w.tripped++;}
  assert.ok(terrainGlitchState(w,cell,0,options).power>0);
  if(kind===KIND.TRAP)w.trapT[cell]=w.lv.trapDelay[cell];if(kind===KIND.CRUMBLE)w.crumble[cell]=9999;
  if(kind===KIND.QDROP)w.tripped=qDelay(w.lv.qMode[cell],cell%32);
  assert.equal(w.solid(cell%32,Math.floor(cell/32)),false);assert.equal(terrainGlitchState(w,cell,0,options).enabled,false);
 }
});
