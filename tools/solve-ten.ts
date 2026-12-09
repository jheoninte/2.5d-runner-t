import {LEVELS} from '../src/neon/levels';
import {solveLevel,replaySolution,type Act} from './solver';
import {existsSync,readFileSync,writeFileSync} from 'node:fs';
const file='tools/witnesses-01-10.json';const tapes:Record<string,Act[]>=existsSync(file)?JSON.parse(readFileSync(file,'utf8')):{};
const original=JSON.parse(readFileSync('tools/witnesses.json','utf8'));tapes['1']??=original['original-01'];let failed=false;
for(const meta of LEVELS.slice(0,10)){
 let tape=tapes[String(meta.id)];
 if(!tape||!replaySolution(meta.def,tape).won){
  const result=solveLevel(meta,250000,undefined,{minJumpTicks:5});
  if(!result.ok){failed=true;console.log('FAIL '+meta.id+': '+result.expanded+' nodes');continue;}tape=result.actions;
 }
 const a=replaySolution(meta.def,tape),b=replaySolution(meta.def,tape);if(!a.won||a.dead||a.t!==b.t)throw Error('Replay failed '+meta.id);
 tapes[String(meta.id)]=tape;writeFileSync(file,JSON.stringify(tapes,null,2)+'\n');console.log('PASS stage '+meta.id+': clean deterministic win, '+a.t+' ticks, '+tape.length+' actions');
}
process.exitCode=failed?1:0;
