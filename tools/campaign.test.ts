import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {LEVELS} from '../src/neon/levels';import {World,Level,KIND,COLS,ROWS,PW,PH,TILE,DISAP_PERIOD,DISAP_VISIBLE} from '../src/core/sim';
import {StageView} from '../src/render/stage';import {stageArtProfile} from '../src/render/stage-art-profile';import {ART_STAGE_COUNT,type ArtPreferences} from '../src/render/presentation';import {replayInput} from '../src/core/stages/replay-input';import {replaySolution,type Act} from './solver';
const options:ArtPreferences={enhancedEffects:true,quality:'high',reduceMotion:false,ambientMotion:true,flashes:false,shakeScale:0,hitStop:false};
const tapes:Record<string,Act[]>=JSON.parse(readFileSync('tools/witnesses-51-150.json','utf8'));
const snapshot=(w:World)=>JSON.stringify([w.t,w.x,w.y,w.vx,w.vy,w.gdir,w.cool,w.keyMask,w.stage.key(w.t),[...w.crumble],[...w.dpass],w.ev]);
for(let first=51;first<=150;first+=10)test(`campaign ${first}-${first+9}: complete clean witnesses, immutable rules and faithful device presentation`,()=>{
 assert.equal(ART_STAGE_COUNT,150);
 for(const m of LEVELS.slice(first-1,first+9)){
  assert.ok(tapes[m.id]?.length,'Missing tape '+m.id);const w=new World(new Level(m.def)),v=new StageView(w,true);let held=false;
  for(const a of tapes[m.id]){for(let f=0;f<5;f++){
   const i=replayInput(a,f,held);held=i.jumpHeld;w.ev.length=0;w.step(i);const before=snapshot(w);v.update(w,w.t/60,false,1/60,true,options);assert.equal(before,snapshot(w));
   assert.equal(v.robot.root.scale.y,w.gdir);assert.equal(v.robot.root.position.y,(ROWS*TILE-(w.gdir===-1?w.y:w.y+PH))/TILE);
   const intern=v as any;for(let n=0;n<w.lv.lasers.length;n++)assert.equal(intern.lasers[n].beam.visible,w.laserActiveAt(n));
   for(const cell of w.lv.disapCells)assert.equal(intern.tiles.get(cell).visible,w.solid(cell%COLS,Math.floor(cell/COLS))&&!w.tomb[cell]);
   for(const cell of w.lv.gateCells)assert.equal(intern.tiles.get(cell).visible,!w.gateOpenAt(cell));
   if(w.dead||w.won)break;
  }if(w.dead||w.won)break;}
  assert.ok(w.won&&!w.dead,'Fresh clear '+m.id);const again=replaySolution(m.def,tapes[m.id]);assert.ok(again.won&&!again.dead);assert.equal(again.t,w.t);
  w.reset();v.update(w,0,true,0,false,{...options,reduceMotion:true,enhancedEffects:false});assert.equal(v.robot.root.scale.y,1);v.dispose();
 }
});
test('all150profiles remain authored, supported and bounded with sparse vistas and full vocabulary coverage',()=>{
 const titles=new Set<string>();let vistas=0;
 for(let n=0;n<150;n++){const lv=new Level(LEVELS[n].def),p=stageArtProfile(n,lv);assert.ok(p.title.length>3);titles.add(p.title);if(n<50)continue;assert.notEqual(p.title,'Crystal threshold');
  if(p.celestial)vistas++;assert.ok(p.arches&&p.arches.length>=2&&p.arches.length<=3);assert.ok(p.sites.length<=10);
  for(const s of p.sites.filter(s=>!s.ceiling&&!s.front)){const c=Math.floor(s.x+.22*s.z),r=Math.round(18-(s.y+.3*s.z+.12));for(const dx of [-1,0,1])assert.equal(lv.kind[r*32+c+dx],KIND.SOLID);for(const h of [...lv.lasers,...lv.hspikes])assert.ok(!(Math.abs(h.col-c)<1.6&&h.row<=r&&r-h.row<=4));}
 }assert.ok(titles.size>140);assert.equal(vistas,20);
});
test('phase hardware uses exact source clock/solidity, retains quiet status and never draws a missing floor',()=>{
 const m=LEVELS.find((m,i)=>i>=50&&m.def.rows.some(r=>r.includes('D')))!;const w=new World(new Level(m.def)),v=new StageView(w,true);assert.ok(v.phasePlatforms.cells.size>0);
 for(const [cell,p]of v.phasePlatforms.cells){for(const phase of [0,DISAP_VISIBLE-25,DISAP_VISIBLE-24,DISAP_VISIBLE-1,DISAP_VISIBLE,DISAP_PERIOD-1,DISAP_PERIOD]){
  w.t=(phase-w.lv.disapPhase[cell]+DISAP_PERIOD)%DISAP_PERIOD;const before=snapshot(w);v.update(w,0,true,0,false,{...options,reduceMotion:true,enhancedEffects:false});assert.equal(before,snapshot(w));const solid=w.solid(cell%COLS,Math.floor(cell/COLS));assert.equal(p.meter.visible,solid);assert.ok(p.meter.scale.x>0&&p.meter.scale.x<=1);assert.equal((v as any).tiles.get(cell).visible,solid);
 }w.dpass[cell]=1;v.update(w,0,true,0);assert.equal(p.meter.visible,false);w.dpass[cell]=0;}
 w.reset();v.update(w,0,true,0);assert.equal(w.t,0);v.dispose();
});
test('genuine gravity transitions keep ceiling feet, finite pinned cape and quiet zone markers',()=>{
 const m=LEVELS[75],w=new World(new Level(m.def)),v=new StageView(w,true);let held=false,inverted=0,normal=0;
 for(const a of tapes[m.id])for(let f=0;f<5;f++){
  const i=replayInput(a,f,held);held=i.jumpHeld;w.step(i);const before=snapshot(w);v.update(w,w.t/60,false,1/60,true,options);assert.equal(before,snapshot(w));if(w.gdir===-1){inverted++;assert.equal(v.robot.root.scale.y,-1);assert.ok(Math.abs(v.robot.root.position.y-(ROWS-w.y/TILE))<1e-10);}else normal++;
  v.robot.root.updateMatrixWorld(true);assert.ok(v.robot.root.matrixWorld.elements.every(Number.isFinite));const cloth=v.robot.cape.root;cloth.traverse((o:any)=>{const a=o.geometry?.getAttribute('position');if(a)assert.ok([...a.array].every(Number.isFinite));});
  if(w.dead||w.won)break;
 }
 assert.ok(inverted>10&&normal>10);assert.ok(w.won&&!w.dead);v.update(w,w.t/60,true,0,false,{...options,reduceMotion:true,enhancedEffects:false});for(const field of (v as any).controlFields){assert.equal(field.root.name,'gravity-field');assert.equal(field.root.visible,true);}
 w.reset();v.update(w,0,true,0,false);assert.equal(v.robot.root.scale.y,1);v.dispose();
});

test('ceiling conveyors show their tread on the authoritative underside, keeping source direction',()=>{
 const m=LEVELS[78],w=new World(new Level(m.def)),v=new StageView(w,true);let held=false,walked=false;
 for(const b of v.devices.belts.values()){assert.equal(b.root.scale.y,-1);b.root.updateMatrixWorld(true);const e=b.tread.matrixWorld.elements;assert.ok(Math.abs(e[13]-(b.root.position.y-.003))<1e-10);}
 for(const a of tapes[m.id]){for(let f=0;f<5;f++){const i=replayInput(a,f,held);held=i.jumpHeld;w.step(i);const before=snapshot(w);v.update(w,w.t/60,false,1/60,true,options);assert.equal(before,snapshot(w));if(w.gdir===-1&&w.onGround&&w.x/40>13&&w.x/40<18)walked=true;if(w.dead||w.won)break;}if(w.dead||w.won)break;}
 assert.ok(walked&&w.won&&!w.dead);v.dispose();
});
