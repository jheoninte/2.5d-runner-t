import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {LEVELS} from '../src/neon/levels';
import {Level,World,TILE,PW,PH,EV,Z_WARN,HS_ARM} from '../src/core/sim';
import {key} from './solver';
import {StageView} from '../src/render/stage';

const neutral={left:false,right:false,jumpDown:false,jumpHeld:false};
const rig=(stage:number)=>new World(new Level(LEVELS[stage-1].def));
const late=JSON.parse(readFileSync('tools/witness-late14.json','utf8')) as {runs:{frames:number;input:typeof neutral}[]};

test('requested authored hazards have correct counts and exit-side support',()=>{
 for(const [stage,col,row]of [[2,28,15],[5,29,15],[6,28,11],[12,29,11]]){
  const w=rig(stage);assert.ok(w.lv.hspikes.some(s=>s.col===col&&s.row===row));assert.ok(w.solid(col,row+1));
  w.x=(col-2)*TILE+7;w.y=(row+1)*TILE-PH;w.onGround=true;
  for(let t=0;t<55&&!w.dead&&!w.won;t++)w.step({...neutral,right:true});
  assert.equal(w.dead,true,'walking into final spike stage '+stage);assert.equal(w.won,false);
 }
 const a=rig(3);assert.equal(a.lv.rows[16][27],'T');assert.equal(a.lv.rows[17][27],'.');
 assert.equal(rig(7).lv.fallers.length,7);assert.equal(rig(9).lv.fallers.length,7);
 const b=rig(8);assert.equal(b.lv.rows[16][22],'T');assert.equal(b.lv.rows[17][22],'.');
 assert.equal(rig(15).lv.runDest.length,4);assert.deepEqual(rig(15).lv.runDest[3],{x:23*TILE,y:14*TILE,w:TILE,h:TILE});
});

test('repeating sniper cycles warning, flight and fresh warning without consuming extra projectiles',()=>{
 const w=rig(8);w.x=15*TILE;w.y=100;let warnings=0;
 for(let t=0;t<=540;t++){
  // Isolate clock/lifecycle from accidental player motion; ordinary collision is tested below.
  w.y=100;w.vy=0;w.ev.length=0;w.step(neutral);
  for(let i=0;i<w.ev.length;i+=2)if(w.ev[i]===EV.ZFIRE)warnings++;
  assert.equal(w.zt[0],t%180);assert.equal(w.lv.zspikes.length,1);
 }
 assert.equal(warnings,4);
 const a=w.clone();a.zt[0]=30;const b=a.clone();b.zt[0]=210%180+1;assert.notEqual(key(a,0,false),key(b,0,false));
 // A subsequent cycle is just as lethal as the first.
 a.x=1200;a.y=606;a.zt[0]=Z_WARN+6;a.step(neutral);assert.equal(a.dead,true);
 w.reset();assert.equal(w.zt[0],-1);
});

test('late return has a clean finite one-tile rescue witness with matching renderer, clone and replay state',()=>{
 const a=rig(14),b=rig(14),view=new StageView(a,true);let created=0,previous=-1,sawReady=false;
 for(const run of late.runs)for(let t=0;t<run.frames;t++){
  a.ev.length=0;a.step(run.input);b.step(run.input);
  if(a.rescueReady())sawReady=true;
  assert.deepEqual([a.x,a.y,a.rescueCell,a.rescueT,a.dead,a.won],[b.x,b.y,b.rescueCell,b.rescueT,b.dead,b.won]);
  if(a.rescueCell!==previous&&a.rescueCell>=0){created++;assert.ok(a.ev.some((v,i)=>i%2===0&&v===EV.JUMP));}
  previous=a.rescueCell;
  if(a.rescueCell>=0){
   assert.ok(a.rescueT>0&&a.rescueT<=60);assert.equal(a.solid(a.rescueCell%32,16),true);
   assert.equal(a.lv.qCells.filter(i=>a.solid(i%32,16)).length,1);
   const c=a.clone();assert.equal(key(a,0,run.input.jumpHeld),key(c,0,run.input.jumpHeld));c.rescueT--;assert.notEqual(key(a,0,false),key(c,0,false));
  }
  if(a.rescueT===60||a.won){view.update(a,a.t/60,false);assert.equal((view as any).rescueCue.visible,a.rescueCell>=0&&a.rescueT>0);}
 }
 assert.ok(sawReady);assert.equal(created,5);assert.ok(a.won&&!a.dead);assert.equal(a.t,758);
 a.reset();view.update(a,0,false);assert.equal(a.rescueReady(),false);assert.equal(a.rescueCell,-1);assert.equal(a.rescueT,0);assert.equal((view as any).rescueCue.visible,false);view.dispose();
});

test('rescue cannot be minted by idle, airborne presses, held jump or early approach, and expires',()=>{
 const make=()=>{const w=rig(14);w.tripped=500;w.x=29*TILE+7;w.y=16*TILE-PH;w.onGround=true;return w;};
 const early=rig(14);early.x=29*TILE;early.y=606;early.onGround=true;early.step({...neutral,left:true,jumpDown:true,jumpHeld:true});assert.equal(early.rescueCell,-1);
 for(const input of [neutral,{...neutral,left:true,jumpHeld:true}]){const w=make();w.step(input);assert.equal(w.rescueCell,-1);}
 const air=make();air.onGround=false;air.coyote=0;air.step({...neutral,left:true,jumpDown:true,jumpHeld:true});assert.equal(air.rescueCell,-1);
 const w=make();w.step({...neutral,left:true,jumpDown:true,jumpHeld:true});assert.equal(w.rescueT,60);const cell=w.rescueCell;
 for(let i=0;i<60;i++){w.x=29*TILE+7;w.y=606;w.vx=0;w.vy=0;w.onGround=true;w.step(neutral);}
 assert.equal(w.rescueCell,-1);assert.equal(w.rescueT,0);assert.equal(w.solid(cell%32,16),false);
 assert.throws(()=>new Level({...LEVELS[7].def,challenge:{flyingRepeatTicks:1}}));
 assert.throws(()=>new Level({...LEVELS[13].def,challenge:{rescueFloor:{row:16,minCol:1,maxCol:26,stride:4,lifeTicks:60}}}));
});
