import {LEVELS} from '../src/neon/levels';
import {solveLevel,replaySolution,type Act} from './solver';
import {existsSync,readFileSync,writeFileSync} from 'node:fs';
const baseline=process.argv.includes('--baseline');
const file=baseline?'artifacts/chapter-five/before-witnesses.json':'tools/witnesses-41-50.json';
const tapes:Record<string,Act[]>=existsSync(file)?JSON.parse(readFileSync(file,'utf8')):{};
let failed=false;
for(const meta of LEVELS.slice(40,50)){
 let tape=tapes[meta.id];
 if(!tape||!replaySolution(meta.def,tape).won){
  const route=meta.id===50?[...meta.route.slice(0,7),[20,14],[13,14],[7,14],[2,14]] as [number,number][]:meta.route;
  const result=solveLevel({...meta,route},250000,undefined,{minJumpTicks:5});
  if(!result.ok){failed=true;console.error(`FAIL ${meta.id}: ${result.expanded} nodes, waypoint ${result.bestWp}`);continue;}
  tape=result.actions;
 }
 const a=replaySolution(meta.def,tape),b=replaySolution(meta.def,tape);
 if(!a.won||a.dead||a.t!==b.t)throw Error('Replay divergence '+meta.id);
 tapes[meta.id]=tape;writeFileSync(file,JSON.stringify(tapes,null,2)+'\n');
 console.log(`PASS stage ${meta.id}: clean deterministic win, ${a.t} ticks`);
}
process.exitCode=failed?1:0;
