import {LEVELS} from '../src/neon/levels';import {solveLevel,replaySolution,type Act} from './solver';import {existsSync,readFileSync,writeFileSync,mkdirSync} from 'node:fs';
const first=Number(process.argv[2]??51),last=Number(process.argv[3]??150),budget=Number(process.argv[4]??40000),file='tools/witnesses-51-150.json';
const tapes:Record<string,Act[]>=existsSync(file)?JSON.parse(readFileSync(file,'utf8')):{};const report:any[]=[];mkdirSync('artifacts/campaign-completion',{recursive:true});let failed=false;
for(const meta of LEVELS.slice(first-1,last)){
 let tape=tapes[meta.id],w=tape&&replaySolution(meta.def,tape);if(!w?.won||w.dead){const r=solveLevel(meta,budget,undefined,{minJumpTicks:5});if(!r.ok){failed=true;report.push({stage:meta.id,ok:false,expanded:r.expanded,bestWp:r.bestWp});writeFileSync(`artifacts/campaign-completion/partial-${meta.id}.json`,JSON.stringify(r));console.log(`FAIL ${meta.id}: ${r.expanded} nodes waypoint ${r.bestWp}`);continue;}tape=r.actions;}
 const a=replaySolution(meta.def,tape),b=replaySolution(meta.def,tape);if(!a.won||a.dead||!b.won||b.t!==a.t)throw Error('Bad fresh replay '+meta.id);tapes[meta.id]=tape;writeFileSync(file,JSON.stringify(tapes,null,2)+'\n');report.push({stage:meta.id,ok:true,ticks:a.t});console.log(`PASS ${meta.id}: fresh deterministic win ${a.t} ticks`);
}
writeFileSync(`artifacts/campaign-completion/solve-${first}-${last}.json`,JSON.stringify(report,null,2));process.exitCode=failed?1:0;
