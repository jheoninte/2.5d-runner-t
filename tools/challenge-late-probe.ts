import {LEVELS} from '../src/neon/levels';
import {World,Level,PW,PH,KIND,qDelay,EV} from '../src/core/sim';
import {replayInput} from '../src/core/stages/replay-input';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
const tapes=JSON.parse(readFileSync('tools/witnesses-11-20.json','utf8'));
const neutral={left:false,right:false,jumpDown:false,jumpHeld:false};
const w=new World(new Level(LEVELS[13].def));let held=false;const inputs=[];
outer:for(const a of tapes['14'])for(let f=0;f<5;f++){const i=replayInput(a,f,held);held=i.jumpHeld;w.step(i);inputs.push(i);if(w.runStage===1)break outer;}
for(let t=0;t<28;t++){const i={...neutral,right:true};w.step(i);inputs.push(i);}
for(let t=0;t<240;t++){w.step(neutral);inputs.push(neutral);}
console.log('late',w.x,w.y,w.dead,w.tripped,w.lv.qCells.every(i=>!w.solid(i%32,16)));
let jumpAge=99,target=0,tiles:number[]=[];
for(let t=0;t<1000&&!w.dead&&!w.won;t++){
 const launch=w.onGround;
 if(launch){jumpAge=0;target=Math.max(3.5*40, (Math.floor((w.x+PW/2)/40)-4+.5)*40);}
 const dx=target-(w.x+PW/2),desired=Math.max(-300,Math.min(300,dx*8));
 const i={left:launch||w.vx>desired+24,right:!launch&&w.vx<desired-24,jumpDown:launch,jumpHeld:jumpAge<32};
 w.ev.length=0;w.step(i);inputs.push(i);jumpAge++;
 if(launch){tiles.push(w.rescueCell);console.log('jump',w.t,w.x.toFixed(1),w.rescueCell,w.rescueT,target);}
}
if(w.dead||!w.won)throw Error('Late rescue witness failed');
console.log('end',w.dead,w.won,w.x,w.y,w.t,tiles);mkdirSync('artifacts/challenges',{recursive:true});writeFileSync('artifacts/challenges/late14-inputs.json',JSON.stringify(inputs));


const runs:{frames:number;input:typeof neutral}[]=[];
for(const input of inputs){const prev=runs.at(-1);if(prev&&JSON.stringify(prev.input)===JSON.stringify(input))prev.frames++;else runs.push({frames:1,input});}
writeFileSync('tools/witness-late14.json',JSON.stringify({profile:'precise',note:'Clean approach, wait for total collapse, then finite one-tile rescue chain; no injected state',runs},null,2)+'\n');
