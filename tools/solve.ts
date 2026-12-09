import { writeFileSync, existsSync, readFileSync } from 'node:fs';
import { CHAMBERS } from '../src/game/chambers';
import { solveLevel, replaySolution, type Act } from './solver';

const file=new URL('./witnesses.json',import.meta.url);
const witnesses:Record<string,Act[]>=existsSync(file)?JSON.parse(readFileSync(file,'utf8')):{};
let failed=false;
for(const chamber of CHAMBERS){
  let tape=witnesses[chamber.id];
  if(!tape||!replaySolution(chamber.def,tape).won){
    const result=solveLevel(chamber,150_000,undefined,{minJumpTicks:5});
    if(!result.ok){console.error(`FAIL ${chamber.id}: no witness after ${result.expanded} nodes`);failed=true;continue;}
    tape=result.actions;
  }
  const replay=replaySolution(chamber.def,tape);
  if(!replay.won||replay.dead){console.error(`FAIL ${chamber.id}: fresh replay`);failed=true;continue;}
  witnesses[chamber.id]=tape;
  console.log(`PASS ${chamber.id}: fresh zero-shell replay, ${replay.t} ticks, ${tape.length} actions`);
}
if(!failed)writeFileSync(file,JSON.stringify(witnesses,null,2)+'\n');
process.exitCode=failed?1:0;
