import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {LEVELS} from '../src/neon/levels';
import {World,Level,PW,EV,type Input} from '../src/core/sim';
import {replayInput} from '../src/core/stages/replay-input';
const neutral:Input={left:false,right:false,jumpDown:false,jumpHeld:false};
const tapes={...JSON.parse(readFileSync('tools/witnesses-01-10.json','utf8')),...JSON.parse(readFileSync('tools/witnesses-11-20.json','utf8'))};
const late=JSON.parse(readFileSync('tools/witness-late14.json','utf8')).runs.flatMap((r:{frames:number;input:Input})=>Array.from({length:r.frames},()=>r.input)) as Input[];
const runs:object[]=[];
function run(stage:number,name:string,profile:string,policy:(w:World,t:number)=>Input,prefix:Input[]=[],seed=0,sanity=false){
 const w=new World(new Level(LEVELS[stage-1].def));for(const input of prefix)w.step(input);
 if(sanity)w.tripped=-1; // Calibration-only intact-floor counterfactual; never alters production rules.
 let minX=w.x;
 let jumps=0,arrows=0,rescues=0,previousCell=w.rescueCell,operations=0,last=neutral,elapsed=0;
 for(let t=0;t<1200&&!w.dead&&!w.won;t++){
  const input=policy(w,t);if(JSON.stringify(input)!==JSON.stringify(last))operations++;last=input;w.ev.length=0;w.step(input);elapsed++;minX=Math.min(minX,w.x);
  for(let i=0;i<w.ev.length;i+=2){if(w.ev[i]===EV.JUMP)jumps++;if(w.ev[i]===EV.ZFIRE)arrows++;}
  if(w.rescueCell>=0&&w.rescueCell!==previousCell)rescues++;previousCell=w.rescueCell;
 }
 runs.push({stage,name,profile,seed,won:w.won,dead:w.dead,cause:w.deathCause,elapsed,finalTick:w.t,x:w.x,corridorCleared:minX<9*40-PW,minX,jumps,arrows,rescues,operations});
}
for(const stage of [2,3,5,6,7,8,9,10,12,14,15]){
 run(stage,'idle','baseline',()=>neutral);
 run(stage,'always-right','baseline',()=>({...neutral,right:true}));
 run(stage,'fixed-rhythm','baseline',(_,t)=>({...neutral,right:true,jumpDown:t%48===0,jumpHeld:t%48<24}));
 let held=false;run(stage,'solver-witness','oracle',(_,t)=>{const a=tapes[stage][Math.floor(t/5)];if(!a)return neutral;const input=replayInput(a,t%5,held);held=input.jumpHeld;return input;});
}
const prefix=late.slice(0,461);
run(14,'late-idle','baseline',()=>neutral,prefix);
run(14,'late-walk-left','baseline',()=>({...neutral,left:true}),prefix);
run(14,'late-spam-left','baseline',(_,t)=>({...neutral,left:true,jumpDown:t%12===0,jumpHeld:t%12<6}),prefix);
run(14,'late-witness','precise',(_,t)=>late[461+t]??neutral,prefix);
for(const sanity of [false,true])for(let seed=1;seed<=12;seed++){
 let rng=seed,command=neutral,previousHeld=false,target=0,launch=-999,nextDecision=0,targetCell=-1;
 const history:{x:number;vx:number;ground:boolean;cell:number}[]=[];
 run(14,sanity?'intact-floor-controller-sanity':'late-visible-controller',sanity?'calibration':'human-limited', (w,t)=>{
  // Visible pose only, six-tick observation lag, decisions every 6–8 ticks,
  // ±2px observation error and ≥6-tick button holds. No future hazard/timer state.
  rng=(Math.imul(rng,1664525)+1013904223)>>>0;
  history.push({x:w.x+PW/2,vx:w.vx,ground:w.onGround,cell:w.rescueCell});const seen=history[Math.max(0,history.length-7)];
  if(t<nextDecision)return {...command,jumpDown:false};
  nextDecision=t+6+rng%3;
  const observed=seen.x+seen.vx*.1+((rng>>>8)%5-2),ground=seen.ground;
  const canJump=ground&&!previousHeld&&t-launch>36;
  if(canJump){target=Math.max(3.5*40,(Math.floor(observed/40)-4+.5)*40);launch=t;}
  if(seen.cell>=0&&seen.cell!==targetCell){target=(seen.cell%32+.5)*40;targetCell=seen.cell;}
  const desired=Math.max(-300,Math.min(300,(target-observed)*8));
  const held=t-launch<30;
  command={left:canJump||seen.vx>desired+50,right:!canJump&&seen.vx<desired-50,jumpDown:held&&!previousHeld,jumpHeld:held};
  previousHeld=held;return command;
 },prefix,seed,sanity);
}
const human=runs.filter((r:any)=>r.profile==='human-limited') as any[];
const report={configuration:{fps:60,maxTicks:1200,seedRange:[1,12],humanProfile:'late branch only; 6 tick observation delay, decisions 6–8 ticks, ±2px error, 30 tick jump hold',calibration:'Synthetic profile, not calibrated to a recorded person; no enjoyment or general campaign difficulty claim',score:'No score economy; compare objective completion. exploratory_ratio not applicable.'},runs,humanLate:{wins:human.filter(r=>r.won).length,total:human.length,deathCauses:human.map(r=>r.cause)}};
mkdirSync('artifacts/challenges',{recursive:true});writeFileSync('artifacts/challenges/balance-report.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({human:report.humanLate,calibration:runs.filter((r:any)=>r.profile==='calibration').map((r:any)=>({won:r.won,cause:r.cause,corridorCleared:r.corridorCleared}))}));
