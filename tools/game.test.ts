import test from 'node:test';
import assert from 'node:assert/strict';
import { Session, RULES } from '../src/game/session';
import { CHAMBERS } from '../src/game/chambers';
import { STUDY_CHAMBERS } from '../src/game/studies';
import original from '../src/game/levels/level01.json';
import { readFileSync } from 'node:fs';
import { replaySolution } from './solver';
import { LEVELS } from '../src/neon/levels';
import { Level, World } from '../src/core/sim';
import { SFX_KIT, SFX_TUNING } from '../src/neon/sfx-kit';

test('rock cues fit the one-shot budget and separate the air sweep from the impact', () => {
  for (const name of ['fall', 'rockShatter'] as const) {
    const cue = SFX_KIT[name];
    assert.equal(cue.role, 'se');
    assert.ok(cue.voices.length <= SFX_TUNING.maxSteps);
    for (const voice of cue.voices) {
      assert.ok(voice.duration * SFX_TUNING.bodyTimeRatio > SFX_TUNING.attack);
      assert.ok(voice.delay + voice.duration <= SFX_TUNING.maxSeSeconds);
    }
  }
  assert.ok(SFX_KIT.fall.voices.some(voice => voice.kind === 'noise' && voice.endHz < voice.hz));
  assert.ok(SFX_KIT.rockShatter.voices.some(voice => voice.kind === 'noise' && voice.delay > 0.1));
  assert.ok(SFX_KIT.rockShatter.priority > SFX_KIT.fall.priority);
});

const neutral={left:false,right:false,jumpDown:false,jumpHeld:false};
test('restored Neon campaign has 150 valid source stages and shares the verified first-stage rules',()=>{
  assert.equal(LEVELS.length,150);
  LEVELS.forEach((meta,i)=>{assert.equal(meta.id,i+1);assert.doesNotThrow(()=>new Level(meta.def));});
  assert.deepEqual(LEVELS[0].def.rows,CHAMBERS[0].def.rows);
  assert.deepEqual(LEVELS[0].def.zones,CHAMBERS[0].def.zones);
  assert.deepEqual(LEVELS[0].route,CHAMBERS[0].route);
  assert.equal(LEVELS[0].tombs,3);
});
test('every room uses only rendered vocabulary and exactly one spawn/exit',()=>{
  for(const chamber of [...CHAMBERS,...STUDY_CHAMBERS]){
    const lv=new Level(chamber.def);
    assert.equal(lv.rows.length,18);
    for(const row of lv.rows)assert.match(row,/^[#^FTLKGPE.]{32}$/);
  }
});
test('title and paused state do not advance the simulation',()=>{
  const s=new Session(STUDY_CHAMBERS);s.tick(neutral);assert.equal(s.world.t,0);
  s.start();s.tick(neutral);s.pause();const t=s.world.t;
  for(let i=0;i<200;i++)s.tick(neutral);
  assert.equal(s.world.t,t);s.resume();s.tick(neutral);assert.equal(s.world.t,t+1);
});
test('a real spike death leaves one shell, retry preserves it, reset clears it',()=>{
  const s=new Session(STUDY_CHAMBERS);s.start();
  for(let i=0;i<200&&s.phase==='play';i++)s.tick({...neutral,right:true});
  assert.equal(s.phase,'dead');assert.equal(s.shells.length,1);
  const cell=s.shells[0];assert.equal(s.world.tomb[cell],1);
  s.retry();assert.equal(s.phase,'play');assert.equal(s.world.tomb[cell],1);assert.equal(s.attempts,2);
  assert.equal(s.world.x,s.world.lv.start.x);
  s.restart();assert.equal(s.world.tomb[cell],0);assert.equal(s.shells.length,0);assert.equal(s.attempts,1);
});
test('five-shell FIFO limit never evicts on an invalid/void death',()=>{
  const s=new Session(STUDY_CHAMBERS);s.start();
  const cells=[100,101,102,103,104];s.shells=[...cells];cells.forEach(i=>s.world.tomb[i]=1);
  s.world.y=800;s.tick(neutral);assert.equal(s.phase,'dead');assert.deepEqual(s.shells,cells);
  s.retry();s.world.x=9*40+7;s.world.y=14*40+6;s.tick(neutral);
  assert.equal(s.phase,'dead');assert.equal(s.shells.length,RULES.maxShells);assert.equal(s.world.tomb[100],0);
});
test('collectible, gate and laser phases use authoritative sim state',()=>{
  const s=new Session(STUDY_CHAMBERS);s.start(1);const w=s.world;
  assert.equal(w.gateOpenAt(14*32+26),false);
  w.x=15*40+7;w.y=11*40+6;s.tick(neutral);
  assert.equal(w.keyMask,1);assert.equal(w.gateOpenAt(14*32+26),true);
  s.start(2);const v=s.world;v.t=0;
  let active=0,inactive=0;
  for(let i=0;i<180;i++){v.t=i;if(v.laserActiveAt(0))active++;else inactive++;}
  assert.equal(active,70);assert.equal(inactive,110);
});
test('replay stays deterministic across two independently created worlds',()=>{
  const a=new World(new Level(CHAMBERS[0].def)),b=new World(new Level(CHAMBERS[0].def));
  for(let t=0;t<200;t++){
    const input={...neutral,right:true,jumpDown:t%50===0,jumpHeld:t%50<15};
    a.step(input);b.step(input);assert.deepEqual([a.x,a.y,a.vx,a.vy,a.dead,a.won],[b.x,b.y,b.vx,b.vy,b.dead,b.won]);
  }
});
test('next-room and final completion cannot be triggered before a clear',()=>{
  const s=new Session(STUDY_CHAMBERS);s.start();s.next();assert.equal(s.index,0);
  for(let i=0;i<3;i++){
    const w=s.world;w.keyMask=w.lv.allKeys;w.x=w.lv.exit.x+7;w.y=w.lv.exit.y+6;s.tick(neutral);
    assert.equal(s.phase,'clear');s.next();
    if(i<2){assert.equal(s.index,i+1);assert.equal(s.phase,'play');assert.equal(s.shells.length,0);}
  }
  assert.equal(s.phase,'complete');
});

test('campaign stage 01 preserves the original geometry, route and remnant cap',()=>{
  const s=new Session();
  assert.equal(CHAMBERS.length,1);
  assert.deepEqual(s.chamber.def,{rows:original.rows,zones:original.zones});
  assert.deepEqual(s.chamber.route,original.route);
  assert.equal(s.maxShells,3);
});
test('original trap arms, collapses, causes a void death, and resets on retry',()=>{
  const s=new Session();s.start();const i=16*32+15;
  assert.equal(s.world.trapT[i],-1);assert.equal(s.world.solid(15,16),true);
  for(let t=0;t<360&&s.phase==='play';t++)s.tick({...neutral,right:true});
  assert.equal(s.world.solid(15,16),false);assert.equal(s.phase,'dead');
  assert.equal(s.world.deathCause,'void');assert.equal(s.shells.length,0);
  s.retry();assert.equal(s.world.trapT[i],-1);assert.equal(s.world.solid(15,16),true);
});
test('original first stage solver witness wins from a clean world',()=>{
  const tapes=JSON.parse(readFileSync(new URL('./witnesses.json',import.meta.url),'utf8'));
  const result=replaySolution(CHAMBERS[0].def,tapes['original-01']);
  assert.equal(result.won,true);assert.equal(result.dead,false);
});
