import {LEVELS} from '../src/neon/levels';import {solveLevel,replaySolution} from './solver';import {writeFileSync} from 'node:fs';
const meta=LEVELS[49],route:[number,number][]=[[2,12],[6,10],[13,14],[28,14],[20,14],[2,14]];
const r=solveLevel({...meta,route},90000,undefined,{minJumpTicks:5});console.log({ok:r.ok,expanded:r.expanded,bestWp:r.bestWp,frames:r.frames});if(r.ok){const w=replaySolution(meta.def,r.actions);if(!w.won||w.dead)throw Error('Bad fresh replay');writeFileSync('artifacts/chapter-five/alternate-50.json',JSON.stringify(r.actions,null,2));}
