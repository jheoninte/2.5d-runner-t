import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {LEVELS} from '../src/neon/levels';
import {Level,World} from '../src/core/sim';
import {replayInput} from '../src/core/stages/replay-input';
const plain=(_key:string,v:unknown)=>ArrayBuffer.isView(v)?Array.from(v as unknown as number[]):v;
await mkdir('godot/data',{recursive:true});await mkdir('artifacts/godot',{recursive:true});
const levels=LEVELS.map(meta=>({...meta,compiled:new Level(meta.def)}));
await writeFile('godot/data/campaign.json',JSON.stringify(levels,plain));
const witnesses=JSON.parse(await readFile('tools/witnesses.json','utf8'));
await writeFile('godot/data/witness.json',JSON.stringify(witnesses['original-01']));
const fields=['x','y','vx','vy','gdir','onGround','coyote','jbuf','jumping','face','rev','cool','t','dead','deathCause','won','keyMask','runStage','runT','tripped'] as const;
const arrays=['crumble','revealed','dpass','hspike','fstate','fy','fvy','trapT','zt','tomb'] as const;
const cases=[];
for(const meta of LEVELS)for(let policy=0;policy<4;policy++){
 const w=new World(new Level(meta.def)),inputs:number[]=[],frames:unknown[]=[];let seed=meta.id*1237+policy;
 for(let t=0;t<300;t++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const input=policy===0?{left:false,right:true,jumpDown:false,jumpHeld:false}:policy===1?{left:false,right:true,jumpDown:t%55===12,jumpHeld:t%55>=12&&t%55<33}:policy===2?{left:t%100<30,right:t%100>=30,jumpDown:t%37===4,jumpHeld:t%37>=4&&t%37<20}:{left:(seed&15)<4,right:(seed&15)>=4,jumpDown:(seed%31)===1,jumpHeld:!!(seed&16)};
  inputs.push(+input.left|(+input.right<<1)|(+input.jumpDown<<2)|(+input.jumpHeld<<3));w.ev.length=0;w.step(input);frames.push([...fields.map(f=>w[f]),[...w.ev]]);
  if(w.dead||w.won)break;
 }
 const state=Object.fromEntries(arrays.map(k=>[k,Array.from(w[k])]));
 const stage=Object.fromEntries(['inside','fires','cooldown','enabled','anchor','belts','trip','signals','nextSignals','active','due','action','depth','sequence','nextSequence'].map(k=>[k,(w.stage as any)[k]]));
 cases.push({id:meta.id,policy,inputs,frames,state,stage});
}
const tape=witnesses['original-01'],w=new World(new Level(LEVELS[0].def));let held=false;const inputs=[],frames=[];
for(const action of tape){for(let f=0;f<5;f++){const i=replayInput(action,f,held);held=i.jumpHeld;inputs.push(+i.left|(+i.right<<1)|(+i.jumpDown<<2)|(+i.jumpHeld<<3));w.ev.length=0;w.step(i);frames.push([...fields.map(k=>w[k]),[...w.ev]]);if(w.dead||w.won)break;}if(w.dead||w.won)break;}
cases.push({id:1,policy:4,inputs,frames,state:Object.fromEntries(arrays.map(k=>[k,Array.from(w[k])])),stage:{}});
await writeFile('artifacts/godot/parity.json',JSON.stringify({fields,cases},plain));
await writeFile('godot/data/source.json',JSON.stringify({coreSha256:createHash('sha256').update(await readFile('src/core/sim.ts')).digest('hex'),stageCount:levels.length,source:'src/core/sim.ts and src/core/stages/runtime.ts',monetization:'paid app; no IAA or IAP'},null,2));
console.log(`Exported ${levels.length} unchanged stages; ${cases.length} parity cases / ${cases.reduce((n,c)=>n+c.frames.length,0)} ticks`);
