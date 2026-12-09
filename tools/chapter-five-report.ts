import {readFileSync,writeFileSync} from 'node:fs';import {createHash} from 'node:crypto';
import {LEVELS} from '../src/neon/levels';import {Level,World,EV,type Input} from '../src/core/sim';
import {replayInput} from '../src/core/stages/replay-input';import type {Act} from './solver';
const tapes:Record<string,Act[]>=JSON.parse(readFileSync('tools/witnesses-41-50.json','utf8'));
const no:Input={left:false,right:false,jumpDown:false,jumpHeld:false};const runs:object[]=[],hashes:object[]=[];
for(const meta of LEVELS.slice(40,50)){
 const file=`level${meta.id}.json`,before=readFileSync(`artifacts/chapter-five/before-levels/${file}`),after=readFileSync(`src/neon/levels/${file}`);
 if(!before.equals(after))throw Error('Unexpected layout change '+meta.id);
 hashes.push({stage:meta.id,unchanged:true,sha256:createHash('sha256').update(after).digest('hex')});
 for(const policy of ['idle','right','rhythm','witness']){
  const w=new World(new Level(meta.def));let held=false;const events:Record<string,number>={};let last=0,maxGap=0;
  for(let t=0;t<1200&&!w.dead&&!w.won;t++){
   let input=no;if(policy==='right')input={...no,right:true};if(policy==='rhythm')input={...no,right:true,jumpDown:t%48===0,jumpHeld:t%48<24};
   if(policy==='witness'){const a=tapes[meta.id][Math.floor(t/5)];if(a){input=replayInput(a,t%5,held);held=input.jumpHeld;}}
   w.ev.length=0;w.step(input);
   for(let e=0;e<w.ev.length;e+=2){const code=w.ev[e];events[code]=(events[code]??0)+1;if([EV.JUMP,EV.SPRING,EV.KEY,EV.TELEPORT,EV.RUN,EV.REVEAL].includes(code as any)){maxGap=Math.max(maxGap,w.t-last);last=w.t;}}
  }
  runs.push({stage:meta.id,policy,profile:policy==='witness'?'oracle':'baseline',won:w.won,dead:w.dead,cause:w.deathCause,ticks:w.t,keys:w.keyMask,hops:w.runStage,events,maxActionGap:Math.max(maxGap,w.t-last)});
 }
}
writeFileSync('artifacts/chapter-five/policy-report.json',JSON.stringify({fps:60,maxTicks:1200,seeds:'deterministic, no rule or layout changes',limits:'Fixed policies and oracle witnesses check basic gates/reachability, not human difficulty, enjoyment or balance improvement. No score economy.',hashes,runs},null,2));
for(const policy of ['idle','right','rhythm','witness']){const a=runs.filter((r:any)=>r.policy===policy) as any[];console.log(policy,a.filter(r=>r.won).length+'/'+a.length);}

