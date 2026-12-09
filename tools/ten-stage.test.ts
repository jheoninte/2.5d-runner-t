import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {LEVELS} from '../src/neon/levels';import {Level,World,KIND,HS_ARM,Z_WARN,zX,TILE} from '../src/core/sim';
import {StageView} from '../src/render/stage';import {stageArtProfile} from '../src/render/stage-art-profile';import {replaySolution,type Act} from './solver';
import {RockShatter} from '../src/render/rock-shatter';
import {ART,type ArtPreferences} from '../src/render/presentation';
import {disposeUnique} from '../src/render/materials';
const neutral={left:false,right:false,jumpDown:false,jumpHeld:false};
const rigs=(i:number)=>{const w=new World(new Level(LEVELS[i].def)),view=new StageView(w,true);return{w,view}};
test('first ten stage art covers the existing source vocabulary and roots scenery only at real solid runs',()=>{
 for(let i=0;i<10;i++){const {w,view}=rigs(i),profile=stageArtProfile(i,w.lv);assert.equal(profile.stage,i+1);assert.equal((view as any).hiddenSpikes.length,w.lv.hspikes.length);assert.equal((view as any).flyingSpikes.length,w.lv.zspikes.length);assert.equal((view as any).fakeDoors.length,w.lv.fakes.length);
  if(i>0)for(const s of profile.sites.filter(s=>!s.ceiling&&!s.front)){const c=Math.floor(s.x+.22*s.z),r=Math.round(18-(s.y+.3*s.z+.12));assert.equal(w.lv.kind[r*32+c],KIND.SOLID);assert.equal(w.lv.kind[r*32+c-1],KIND.SOLID);assert.equal(w.lv.kind[r*32+c+1],KIND.SOLID);}view.dispose();}
});
test('ghost art remains present although non-solid; hidden art follows reveal without changing collision',()=>{
 const {w,view}=rigs(4);view.update(w,0,false,0,true);
 for(let i=0;i<w.lv.kind.length;i++){const k=w.lv.kind[i],tile=(view as any).tiles.get(i);if(k===KIND.GHOST){assert.equal(w.solid(i%32,Math.floor(i/32)),false);assert.equal(tile.visible,true);}if(k===KIND.HIDDEN){assert.equal(w.solid(i%32,Math.floor(i/32)),true);assert.ok((view as any).opacity.get(tile).every((m:any)=>m.opacity===.06));w.revealed[i]=1;view.update(w,0,false);assert.ok((view as any).opacity.get(tile).every((m:any)=>m.opacity===1));}}
 view.dispose();
});
test('hidden spikes grow on actual arming ticks and reset to their tell',()=>{
 const {w,view}=rigs(2),hs=w.lv.hspikes[0];w.x=hs.col*TILE-70;w.y=hs.row*TILE+6;w.step(neutral);assert.equal(w.hspike[0],0);view.update(w,0,false);
 const art=(view as any).hiddenSpikes[0];assert.equal(art.scale.y,.2);w.x=80;
 for(let i=0;i<HS_ARM;i++)w.step(neutral);view.update(w,1,false);assert.equal(w.hspike[0],HS_ARM);assert.equal(art.scale.y,1);
 w.reset();view.update(w,0,false);assert.equal(art.scale.y,.12);assert.equal(art.userData.arm,-1);view.dispose();
});
test('falling block artwork follows the actual displacement and disappears on landing',()=>{
 const {w,view}=rigs(6),f=w.lv.fallers[0],cell=f.row*32+f.col;w.x=f.col*TILE+7;w.y=606;w.step(neutral);assert.equal(w.fstate[0],1);w.x=80;for(let i=0;i<3;i++)w.step(neutral);view.update(w,0,false);
 const tile=(view as any).tiles.get(cell);assert.equal(tile.visible,true);assert.ok(w.fy[0]>0);assert.equal(tile.position.y,18-f.row-.5-w.fy[0]/TILE);
 for(let i=0;i<150&&Number(w.fstate[0])!==2;i++)w.step(neutral);view.update(w,0,false);assert.equal(w.fstate[0],2);assert.equal(tile.visible,false);w.reset();view.update(w,0,false);assert.equal(tile.visible,true);assert.equal(tile.position.y,18-f.row-.5);view.dispose();
});
test('flying spikes warn until the exact fire tick and track both source directions',()=>{
 for(const n of [7,9]){const {w,view}=rigs(n),z=w.lv.zspikes[0],art=(view as any).flyingSpikes[0];w.x=z.col*TILE+10;w.y=100;w.step(neutral);assert.equal(w.zt[0],0);
  for(let t=0;t<Z_WARN;t++){view.update(w,0,false);assert.equal(art.lane.visible,true);assert.equal(art.projectile.visible,false);w.step(neutral);}view.update(w,0,false);assert.equal(w.zt[0],Z_WARN);assert.equal(art.lane.visible,false);assert.equal(art.projectile.visible,true);assert.equal(art.projectile.position.x,(zX(z.dir,Z_WARN)+(z.dir<0?18:14))/TILE);w.reset();view.update(w,0,false);assert.equal(art.projectile.visible,false);view.dispose();}
});
test('all ten new art targets retain clean deterministic wins on the unchanged source simulator',()=>{
 const tapes:Record<string,Act[]>=JSON.parse(readFileSync('tools/witnesses-01-10.json','utf8'));for(const meta of LEVELS.slice(0,10)){const a=replaySolution(meta.def,tapes[String(meta.id)]),b=replaySolution(meta.def,tapes[String(meta.id)]);assert.equal(a.won,true);assert.equal(a.dead,false);assert.equal(a.t,b.t);}
});

const effects:ArtPreferences={enhancedEffects:true,quality:'high',reduceMotion:false,flashes:false,shakeScale:0,hitStop:false,ambientMotion:true};
test('rock fracture is a single source landing edge, freezes on pause, and clears on retry/off',()=>{
 const {w,view}=rigs(6),v=view.rockShatter,f=w.lv.fallers[0];
 w.x=f.col*TILE+7;w.y=606;w.step(neutral);w.x=80;
 for(let i=0;i<150&&Number(w.fstate[0])!==2;i++){w.step(neutral);view.update(w,w.t/60,false,1/60,true,effects);}
 assert.equal(w.fstate[0],2);assert.equal(v.triggered,1);assert.equal(v.activeCount,1);
 const matrix=v.shards.instanceMatrix.array.slice();const state=JSON.stringify({t:w.t,fy:[...w.fy],fs:[...w.fstate],ev:w.ev});
 for(let i=0;i<5;i++)view.update(w,w.t/60,false,0,true,effects);
 assert.deepEqual(v.shards.instanceMatrix.array,matrix);assert.equal(v.triggered,1);assert.equal(JSON.stringify({t:w.t,fy:[...w.fy],fs:[...w.fstate],ev:w.ev}),state);
 view.update(w,w.t/60,false,0,false,{...effects,enhancedEffects:false});assert.equal(v.activeCount,0);assert.equal(v.root.visible,false);
 view.update(w,w.t/60,false,0,true,effects);assert.equal(v.activeCount,0);assert.equal(v.triggered,1);
 w.reset();view.update(w,0,false,0,true,effects);assert.equal(v.triggered,0);assert.equal(v.activeCount,0);view.dispose();
});
test('fracture expires with finite bounded geometry and does not replay after settings changes or completed-state construction',()=>{
 const {w,view}=rigs(6),v=view.rockShatter,f=w.lv.fallers[0];w.x=f.col*TILE+7;w.y=606;w.step(neutral);w.x=80;
 for(let i=0;i<150&&Number(w.fstate[0])!==2;i++){w.step(neutral);view.update(w,0,false,1/60,true,effects);}
 for(let i=0;i<Math.ceil(ART.rockBreak.life*60)+5;i++){view.update(w,0,false,1/60,true,effects);assert.ok([...v.shards.instanceMatrix.array,...v.dust.instanceMatrix.array].every(Number.isFinite));}
 assert.equal(v.activeCount,0);assert.equal(v.triggered,1);
 const late=new RockShatter(w);late.update(0,effects);assert.equal(late.activeCount,0);late.dispose();disposeUnique(late.root);
 view.update(w,0,true,0,true,{...effects,reduceMotion:true});view.update(w,0,false,0,true,effects);assert.equal(v.activeCount,0);view.dispose();
});
test('falling out of the room does not invent a ground impact',()=>{
 const original=new Level(LEVELS[6].def),col=original.fallers[0].col;
 const rows=original.rows.map((row,r)=>r>original.fallers[0].row?row.slice(0,col)+'.'+row.slice(col+1):row);
 const w=new World(new Level({...LEVELS[6].def,rows})),v=new RockShatter(w),f=w.lv.fallers[0];
 w.x=f.col*TILE+7;w.y=606;w.step(neutral);w.x=80;
 for(let i=0;i<150&&Number(w.fstate[0])!==2;i++){w.step(neutral);v.update(1/60,effects);}
 assert.equal(w.fstate[0],2);assert.ok((f.row+1)*TILE+w.fy[0]>=720);assert.equal(v.triggered,0);assert.equal(v.activeCount,0);v.dispose();disposeUnique(v.root);
});
test('projectile afterglow remains behind either moving head, bounded and frozen at the source clock',()=>{
 for(const n of [7,9]){const {w,view}=rigs(n),art=(view as any).flyingSpikes[0],v=art.afterglow,dir=w.lv.zspikes[0].dir;
  w.zt[0]=Z_WARN;view.update(w,0,false,0,true,effects);assert.equal(v.root.visible,false);
  w.zt[0]=Z_WARN+65;view.update(w,0,false,0,true,effects);assert.ok(v.root.visible&&v.length>0&&v.length<=ART.flight.maxLength);
  const points=Array.from(v.particles.geometry.getAttribute('position').array) as number[];
  for(let i=0;i<points.length;i+=3){assert.ok(points.slice(i,i+3).every(Number.isFinite));assert.ok(points[i]*dir<=.0001);assert.ok(Math.abs(points[i])<=ART.flight.maxLength+.0001);}
  const snapshot=JSON.stringify([w.t,w.x,w.y,[...w.zt],w.ev]);view.update(w,10,false,0,true,effects);
  assert.deepEqual(Array.from(v.particles.geometry.getAttribute('position').array),points);assert.equal(snapshot,JSON.stringify([w.t,w.x,w.y,[...w.zt],w.ev]));
  view.update(w,10,true,0,true,{...effects,reduceMotion:true});assert.equal(v.root.visible,false);view.update(w,10,false,0,false,{...effects,enhancedEffects:false});assert.equal(v.root.visible,false);
  w.reset();view.update(w,0,false,0,true,effects);assert.equal(v.root.visible,false);assert.equal(v.length,0);view.dispose();
 }
});
