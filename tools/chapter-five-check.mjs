import {chromium} from 'playwright';import assert from 'node:assert/strict';import {mkdir,readFile,writeFile} from 'node:fs/promises';
const out='artifacts/chapter-five',tapes=JSON.parse(await readFile('tools/witnesses-41-50.json','utf8'));
await mkdir(out,{recursive:true});const errors=[],checks=Number(process.argv[2]??41)>41?JSON.parse(await readFile(`${out}/browser-report.json`,'utf8')).checks.filter(c=>c.stage<Number(process.argv[2])):[],browser=await chromium.launch({headless:true});
try{
 const page=await browser.newPage({viewport:{width:1280,height:852},reducedMotion:'no-preference'});
 page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});page.on('crash',()=>errors.push('crash'));
 await page.addInitScript(()=>localStorage.setItem('neon-2.5d.preview.v1',JSON.stringify({unlocked:49,bestDeaths:{},bestTime:{},muted:true,lang:'ko',controlsIntroduced:true})));
 for(let stage=Number(process.argv[2]??41);stage<=50;stage++){
  await page.goto(`http://127.0.0.1:5190/?stage=${stage}`);
  await page.waitForFunction(n=>{const s=window.__game?.scene.keys.Game;return s?.idx===n-1&&s.children.getByName('neon-2.5d-world')},stage,{timeout:60000});
  const initial=await page.evaluate(()=>{const s=window.__game.scene.keys.Game,a=s.children.getByName('neon-2.5d-world').getData('art');s.state='paused';s.tweens.killTweensOf(s.hintText);s.hintText.setText('');a.render();return{springs:a.stage.devices.springs.size,belts:a.stage.devices.belts.size,locked:a.stage.exitBars?.visible??false,keys:s.lv.keys.length,profile:a.profile.title,sites:a.profile.sites.length,portals:a.stage.portals.endpoints.length,lasers:a.stage.lasers.length}});
  await page.screenshot({path:`${out}/stage-${stage}.png`});assert.deepEqual(errors,[],'Initial '+stage);
  let offset=0,held=false;const seen=[],frames=[];
  for(let guard=0;guard<12;guard++){
   const result=await page.evaluate(async({tape,offset,held,seen})=>{
    const s=window.__game.scene.keys.Game,a=s.children.getByName('neon-2.5d-world').getData('art'),w=s.world,{replayInput}=await import('/src/core/stages/replay-input.ts');let event='';
    for(;offset<tape.length*5;offset++){
     const input=replayInput(tape[Math.floor(offset/5)],offset%5,held);held=input.jumpHeld;w.ev.length=0;w.step(input);
     const before=JSON.stringify([w.t,w.x,w.y,w.keyMask,w.stage.key(w.t),[...w.crumble],[...w.hspike]]);
     for(let i=0;i<w.ev.length;i+=2)s.events.emit('sim-feedback',w.ev[i],w.ev[i+1],w);
     a.stage.update(w,w.t/60,false,1/60,true,a.preferences.read());
     if(before!==JSON.stringify([w.t,w.x,w.y,w.keyMask,w.stage.key(w.t),[...w.crumble],[...w.hspike]]))throw Error('World mutated');
     for(const [cell,b]of a.stage.devices.belts){const binding=w.lv.stage.bindingAt[cell],dir=binding>=0&&w.stage.belts[binding]?w.stage.belts[binding]:w.lv.belt[cell];if(b.direction!==dir||b.arrows.scale.x!==dir)throw Error('Wrong belt direction');}
     const candidates=[];
     for(let e=0;e<w.ev.length;e+=2)if(w.ev[e]===8){const p=w.lv.portals.find(p=>p.row*32+p.col===w.ev[e+1]);if(p)candidates.push('portal-'+p.pair+'-'+p.id);}
     if(w.revealed.some(v=>v>0))candidates.push('bridge-revealed');
     if(w.runStage>0&&w.runT>=12)candidates.push('door-hop-'+w.runStage);
     if(w.lv.gateCells.length&&w.lv.gateCells.some(c=>w.gateOpenAt(c)))candidates.push('gate-open');
     if(w.lv.lasers.some((_,i)=>w.laserEnabledAt(i)&&w.laserPhaseAt(i)>=w.laserSafeAt(i)-w.laserWarningAt(i)&&!w.laserActiveAt(i)))candidates.push('laser-warning');
     if(w.lv.lasers.some((_,i)=>w.laserActiveAt(i)))candidates.push('laser-active');
if(w.ev.some((v,i)=>i%2===0&&v===19))candidates.push('spring-launch');if(w.keyMask>0)candidates.push('key-collected');
     if(w.hspike.some(v=>v>=14))candidates.push('pop-spike');if(w.crumble.some(v=>v===9999))candidates.push('crumble');if(w.fstate.some(v=>v===1))candidates.push('rock');
     if(w.lv.trapCells.some(c=>w.trapT[c]>=w.lv.trapDelay[c]))candidates.push('trap');
     if(w.stage.belts.some(v=>v<0))candidates.push('belt-reversed');
     event=candidates.find(e=>!seen.includes(e))??'';
     if(event||w.dead||w.won){offset++;break;}
    }
    s.syncWorld(16);a.elapsed=w.t/60;a.render();
    return{event,offset,held,tick:w.t,won:w.won,dead:w.dead,keys:w.keyMask,locked:a.stage.exitBars?.visible??false};
   },{tape:tapes[stage],offset,held,seen});
   offset=result.offset;held=result.held;assert.equal(result.dead,false,`stage${stage}`);
   if(result.event){seen.push(result.event);frames.push(result);await page.screenshot({path:`${out}/action-${stage}-${result.event}.png`});}
   if(result.won){assert.equal(result.locked,false);checks.push({stage,initial,frames,won:true,tick:result.tick});break;}
   if(offset>=tapes[stage].length*5)throw Error('No win '+stage);
  }
  assert.ok(checks.some(c=>c.stage===stage));
  assert.deepEqual(errors,[]);
  const reset=await page.evaluate(()=>{const s=window.__game.scene.keys.Game,a=s.children.getByName('neon-2.5d-world').getData('art');s.world.reset();a.render();return{t:s.world.t,key:s.world.keyMask,locked:a.stage.exitBars?.visible??false,springs:[...a.stage.devices.springs.values()].every(v=>v.plate.position.y===0)}});
  assert.equal(reset.key,0);assert.equal(reset.locked,initial.keys>0);assert.ok(reset.springs);assert.deepEqual(errors,[]);console.log('PASS stage '+stage+': source win, devices/keys/action captures, reset');
 }
}finally{await writeFile(`${out}/browser-report.json`,JSON.stringify({checks,errors},null,2));await browser.close();}
