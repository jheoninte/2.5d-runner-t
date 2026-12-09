import {readFileSync,writeFileSync} from 'node:fs';
import {LEVELS} from '../src/neon/levels';import {World,Level,EV,type LevelDef,type Input} from '../src/core/sim';
import {replayInput} from '../src/core/stages/replay-input';import type {Act} from './solver';
const oldTapes=JSON.parse(readFileSync('artifacts/chapter-three/before-witnesses.json','utf8'));
const newTapes=JSON.parse(readFileSync('tools/witnesses-21-30.json','utf8'));
const no:Input={left:false,right:false,jumpDown:false,jumpHeld:false};
const runs:object[]=[];
for(let stage=21;stage<=30;stage++)for(const revision of ['before','after']){
 const meta=LEVELS[stage-1],raw=JSON.parse(readFileSync(`artifacts/chapter-three/before-levels/level${stage}.json`,'utf8'));
 const def:LevelDef=revision==='after'?meta.def:{rows:raw.rows,zones:raw.zones,schemaVersion:raw.schemaVersion,bindings:raw.bindings,lasers:raw.lasers,signals:raw.signals,triggers:raw.triggers,noTombCells:raw.noTombCells,previewAnnotations:raw.previewAnnotations};
 const tapes=revision==='before'?oldTapes:newTapes;
 for(const policy of ['idle','right','rhythm','witness']){
  const w=new World(new Level(def));let held=false,jumps=0,springs=0,keys=0,pops=0,falls=0,traps=0,crumbles=0,lastAction=0,longestGap=0,beltTicks=0;
  for(let t=0;t<1200&&!w.dead&&!w.won;t++){
   let input:Input=no;
   if(policy==='right')input={...no,right:true};
   if(policy==='rhythm')input={...no,right:true,jumpDown:t%48===0,jumpHeld:t%48<24};
   if(policy==='witness'){const action:Act|undefined=tapes[stage][Math.floor(t/5)];if(action){input=replayInput(action,t%5,held);held=input.jumpHeld;}}
   w.ev.length=0;w.step(input);
   const cell=Math.floor((w.y+34+.01)/40)*32+Math.floor((w.x+13)/40);if(w.onGround&&w.lv.belt[cell])beltTicks++;
   for(let e=0;e<w.ev.length;e+=2){const code=w.ev[e];if(code===EV.JUMP)jumps++;if(code===EV.SPRING)springs++;if(code===EV.KEY)keys++;if(code===EV.POP)pops++;if(code===EV.FALL_START)falls++;if(code===EV.TRAP)traps++;if(code===EV.CRUMBLE_START)crumbles++;if([EV.JUMP,EV.SPRING,EV.KEY,EV.POP,EV.FALL_START,EV.TRAP,EV.CRUMBLE_START].includes(code as any)){longestGap=Math.max(longestGap,w.t-lastAction);lastAction=w.t;}}
  }
  runs.push({stage,revision,policy,profile:policy==='witness'?'oracle':'baseline',won:w.won,dead:w.dead,cause:w.deathCause,ticks:w.t,jumps,springs,keys,pops,falls,traps,crumbles,beltTicks,longestActionGap:Math.max(longestGap,w.t-lastAction)});
 }
}
writeFileSync('artifacts/chapter-three/policy-report.json',JSON.stringify({fps:60,maxTicks:1200,policies:'idle; hold right; 48-tick right+jump rhythm holding24ticks; fresh source solver witness with minJumpTicks5',seeds:'Deterministic rules; no stochastic generation or policy RNG',limits:'Oracle witnesses establish reachability. No calibrated human difficulty, fun score, audio mix or real-phone performance verdict. No score economy, so exploratory score ratio not applicable.',runs},null,2));
for(const revision of ['before','after'])for(const policy of ['idle','right','rhythm','witness']){const a=runs.filter((r:any)=>r.revision===revision&&r.policy===policy) as any[];console.log(revision,policy,a.filter(r=>r.won).length+'/'+a.length);}
