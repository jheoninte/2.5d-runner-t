import {chromium} from 'playwright';import assert from 'node:assert/strict';import {mkdir,readFile,writeFile} from 'node:fs/promises';
const first=Number(process.argv[2]??51),last=Number(process.argv[3]??150),out='artifacts/campaign-completion';await mkdir(out+'/frames',{recursive:true});const errors=[],checks=[],browser=await chromium.launch({headless:true});
try{
 const page=await browser.newPage({viewport:{width:1280,height:852},reducedMotion:'no-preference'});page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});page.on('crash',()=>errors.push('crash'));
 await page.addInitScript(()=>localStorage.setItem('neon-2.5d.preview.v1',JSON.stringify({unlocked:149,bestDeaths:{},bestTime:{},muted:true,lang:'ko',controlsIntroduced:true})));
 for(let stage=first;stage<=last;stage++){
  const tapes=JSON.parse(await readFile('tools/witnesses-51-150.json','utf8'));assert.ok(tapes[stage],'Missing clean tape '+stage);
  await page.goto(`http://127.0.0.1:5190/?stage=${stage}`);await page.waitForFunction(n=>{const s=window.__game?.scene.keys.Game;return s?.idx===n-1&&s.children.getByName('neon-2.5d-world')},stage,{timeout:60000});
  const began=Date.now();const initial=await page.evaluate(()=>{const s=window.__game.scene.keys.Game,a=s.children.getByName('neon-2.5d-world').getData('art');s.state='paused';s.events.off('prerender',a.draw);s.tweens.killTweensOf(s.hintText);s.hintText.setText('');a.render();return{profile:a.profile.title,sites:a.profile.sites.length,celestial:a.profile.celestial?.kind,lasers:s.lv.lasers.length,phase:s.lv.disapCells.length,gravity:s.lv.zones.some(z=>z.type==='g'),keys:s.lv.keys.length}});
  await page.screenshot({path:`${out}/frames/${stage}-initial.png`});
  let offset=0,held=false;const seen=[],frames=[];
  for(let guard=0;guard<20;guard++){
   const r=await page.evaluate(async({tape,offset,held,seen})=>{const s=window.__game.scene.keys.Game,a=s.children.getByName('neon-2.5d-world').getData('art'),w=s.world,{replayInput}=await import('/src/core/stages/replay-input.ts');let event='';
    for(;offset<tape.length*5;offset++){
     const i=replayInput(tape[Math.floor(offset/5)],offset%5,held);held=i.jumpHeld;w.ev.length=0;w.step(i);const before=JSON.stringify([w.t,w.x,w.y,w.vx,w.vy,w.gdir,w.keyMask,w.stage.key(w.t),[...w.crumble]]);
     for(let e=0;e<w.ev.length;e+=2)s.events.emit('sim-feedback',w.ev[e],w.ev[e+1],w);
     a.stage.update(w,w.t/60,false,1/60,true,a.preferences.read());
     if(before!==JSON.stringify([w.t,w.x,w.y,w.vx,w.vy,w.gdir,w.keyMask,w.stage.key(w.t),[...w.crumble]]))throw Error('Render mutated rules');
     if(a.stage.robot.root.scale.y!==w.gdir)throw Error('Wrong gravity pose');
     for(let l=0;l<w.lv.lasers.length;l++)if(a.stage.lasers[l].beam.visible!==w.laserActiveAt(l))throw Error('Wrong live laser');
     for(const [cell,b]of a.stage.devices.belts){const binding=w.lv.stage.bindingAt[cell],dir=binding>=0&&w.stage.belts[binding]?w.stage.belts[binding]:w.lv.belt[cell];if(b.direction!==dir)throw Error('Wrong belt');}
     const candidates=[];if(w.gdir===-1)candidates.push('ceiling');if(w.keyMask)candidates.push('key');if(w.lv.disapCells.some(c=>!w.solid(c%32,Math.floor(c/32))))candidates.push('phase-gap');if(w.lv.lasers.some((_,l)=>w.laserActiveAt(l)))candidates.push('laser');if(w.cool>0)candidates.push('portal');if(w.rev)candidates.push('reverse');if(w.runStage>0&&w.runT>=12)candidates.push('flee');if(w.revealed.some(x=>x>0))candidates.push('reveal');
     const priority=w.lv.zones.some(z=>z.type==='g')?'ceiling':w.lv.disapCells.length?'phase-gap':w.lv.lasers.length?'laser':w.lv.portals.length?'portal':'key';event=seen.length===0&&w.t>=60&&candidates.includes(priority)?priority:'';if(event||w.dead||w.won){offset++;break;}
    }
    s.syncWorld(16);a.elapsed=w.t/60;a.render();return{offset,held,event,tick:w.t,won:w.won,dead:w.dead,gdir:w.gdir,keys:w.keyMask,locked:a.stage.exitBars?.visible??false};
   },{tape:tapes[stage],offset,held,seen});offset=r.offset;held=r.held;assert.equal(r.dead,false,'dead '+stage);
   if(r.event){seen.push(r.event);frames.push(r);await page.screenshot({path:`${out}/frames/${stage}-${r.event}.png`});}
   if(r.won){assert.equal(r.locked,false);checks.push({stage,initial,frames,won:true,tick:r.tick});break;}
   assert.ok(offset<tapes[stage].length*5,'No clear '+stage);
  }
  assert.ok(checks.some(c=>c.stage===stage),'Not completed '+stage);assert.deepEqual(errors,[]);
  for(let retry=0;retry<2;retry++)assert.ok(await page.evaluate(()=>{const s=window.__game.scene.keys.Game,a=s.children.getByName('neon-2.5d-world').getData('art');s.world.reset();a.render();return s.world.t===0&&s.world.keyMask===0&&a.stage.robot.root.scale.y===1&&a.stage.lasers.every((l,i)=>l.beam.visible===s.world.laserActiveAt(i));}));
  console.log(`PASS ${stage}: ${initial.profile}, source clear ${checks.at(-1).tick}, reset twice (${((Date.now()-began)/1000).toFixed(1)}s)`);
  await writeFile(`${out}/browser-${first}-${last}.json`,JSON.stringify({checks,errors},null,2));
 }
}finally{await writeFile(`${out}/browser-${first}-${last}.json`,JSON.stringify({checks,errors},null,2));await browser.close();}
