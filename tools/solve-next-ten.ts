import {LEVELS} from '../src/neon/levels';
import {solveLevel,replaySolution,type Act} from './solver';
import {existsSync,readFileSync,writeFileSync} from 'node:fs';
const file='tools/witnesses-11-20.json';
const tapes:Record<string,Act[]>=existsSync(file)?JSON.parse(readFileSync(file,'utf8')):{};
let failed=false;
for(const meta of LEVELS.slice(10,20)){
 let tape=tapes[String(meta.id)];
 if(!tape||!replaySolution(meta.def,tape).won){
  const r=solveLevel(meta,250000,undefined,{minJumpTicks:5});
  if(!r.ok){failed=true;console.log(`FAIL ${meta.id}: ${r.expanded} nodes, waypoint ${r.bestWp}`);continue;}
  tape=r.actions;
 }
 const a=replaySolution(meta.def,tape),b=replaySolution(meta.def,tape);
 if(!a.won||a.dead||a.t!==b.t)throw Error('Replay failed '+meta.id);
 tapes[String(meta.id)]=tape;writeFileSync(file,JSON.stringify(tapes,null,2)+'\n');
 console.log(`PASS stage ${meta.id}: deterministic clean win, ${a.t} ticks, ${tape.length} actions`);
}
process.exitCode=failed?1:0;
