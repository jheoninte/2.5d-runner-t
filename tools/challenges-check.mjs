import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
const out='artifacts/challenges',url='http://127.0.0.1:5190';
await mkdir(out,{recursive:true});
const tapes={...JSON.parse(await readFile('tools/witnesses-01-10.json','utf8')),...JSON.parse(await readFile('tools/witnesses-11-20.json','utf8'))};
const late=JSON.parse(await readFile('tools/witness-late14.json','utf8'));
const browser=await chromium.launch({headless:true}),errors=[],checks=[];
try{
 const page=await browser.newPage({viewport:{width:1280,height:852},reducedMotion:'no-preference'});
 page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});page.on('crash',()=>errors.push('crash'));
 await page.addInitScript(()=>localStorage.setItem('neon-2.5d.preview.v1',JSON.stringify({unlocked:19,bestDeaths:{},bestTime:{},muted:true,lang:'ko',controlsIntroduced:true})));
 for(const stage of [2,3,5,6,7,8,9,10,12,14,15]){
  await page.goto(`${url}/?stage=${stage}`);
  await page.waitForFunction(()=>window.__game?.scene.keys.Game?.children.getByName('neon-2.5d-world'),{},{timeout:60000});
  let offset=0,held=false,seen=[];const frames=[];
  for(let guard=0;guard<10;guard++){
   const result=await page.evaluate(async({tape,offset,held,seen})=>{
    const s=window.__game.scene.keys.Game,a=s.children.getByName('neon-2.5d-world').getData('art'),w=s.world,{replayInput}=await import('/src/core/stages/replay-input.ts');s.state='paused';
    let event='';for(;offset<tape.length*5;offset++){
     const input=replayInput(tape[Math.floor(offset/5)],offset%5,held);held=input.jumpHeld;w.ev.length=0;w.step(input);a.stage.update(w,w.t/60,false,1/60,true,a.preferences.read());
     const candidates=[];
     if(w.hspike.some(v=>v>=14))candidates.push('armed-spikes');
     if(w.trapT.some(v=>v>=5))candidates.push('trap-floor');
     if(w.fstate.some(v=>v===1))candidates.push('falling-stone');
     if(w.zt.some(v=>v>=24))candidates.push('arrow-flight');
     if(w.runStage>0&&w.runT>=12)candidates.push('door-hop-'+w.runStage);
     event=candidates.find(e=>!seen.includes(e))??'';
     if(event||w.won||w.dead){offset++;break;}
    }
    s.syncWorld(16);a.elapsed=w.t/60;a.render();
    return{offset,held,event,tick:w.t,won:w.won,dead:w.dead,runStage:w.runStage,fallers:w.lv.fallers.length};
   },{tape:tapes[String(stage)],offset,held,seen});
   offset=result.offset;held=result.held;assert.equal(result.dead,false,JSON.stringify({stage,result}));
   if(result.event){seen.push(result.event);frames.push(result);await page.screenshot({path:`${out}/stage-${stage}-${result.event}.png`});}
   if(result.won){checks.push({stage,won:true,tick:result.tick,frames});break;}
   if(offset>=tapes[String(stage)].length*5)throw Error('No win '+stage);
  }
  assert.ok(checks.some(c=>c.stage===stage));assert.deepEqual(errors,[]);console.log(`PASS stage ${stage}: clean browser win and ${frames.length} action frames`);
 }
 await page.goto(`${url}/?stage=14`);await page.waitForFunction(()=>window.__game?.scene.keys.Game?.children.getByName('neon-2.5d-world'),{},{timeout:60000});
 const inputs=late.runs.flatMap(r=>Array.from({length:r.frames},()=>r.input));
 let previous=0;
 for(const target of [461,462,500,505,634,758]){
  const result=await page.evaluate(({inputs,from,to})=>{
   const s=window.__game.scene.keys.Game,a=s.children.getByName('neon-2.5d-world').getData('art'),w=s.world;s.state='paused';
   for(let i=from;i<to;i++){w.ev.length=0;w.step(inputs[i]);a.stage.update(w,w.t/60,false,1/60,true,a.preferences.read());}
   s.syncWorld(16);a.elapsed=w.t/60;a.render();
   const before=JSON.stringify([w.t,w.rescueCell,w.rescueT]);a.render();
   return{tick:w.t,ready:w.rescueReady(),cell:w.rescueCell,life:w.rescueT,visible:a.stage.rescueCue.visible,bar:a.stage.rescueLife.scale.x,hint:s.hintText.text,hintAlpha:s.hintText.alpha,dead:w.dead,won:w.won,frozen:before===JSON.stringify([w.t,w.rescueCell,w.rescueT])};
  },{inputs,from:previous,to:target});previous=target;
  assert.ok(!result.dead&&result.frozen);assert.equal(result.visible,result.cell>=0&&result.life>0);
  if(target===461)assert.ok(result.ready&&result.hintAlpha>0&&result.hint.includes('점프'));
  if(target===500)assert.ok(result.bar>0&&result.bar<.5);
  if(target===758)assert.ok(result.won);
  checks.push({late14:result});await page.screenshot({path:`${out}/late14-${target}.png`});
 }
 const reset=await page.evaluate(()=>{const s=window.__game.scene.keys.Game,a=s.children.getByName('neon-2.5d-world').getData('art');s.world.reset();s.syncWorld(16);a.render();return{life:s.world.rescueT,cell:s.world.rescueCell,cue:a.stage.rescueCue.visible,hintAlpha:s.hintText.alpha}});
 assert.deepEqual(reset,{life:0,cell:-1,cue:false,hintAlpha:0});checks.push({reset});assert.deepEqual(errors,[]);
 console.log('PASS stage14: genuine delayed route, rescue appearance/countdown/pause/clear/reset');
}finally{await writeFile(`${out}/browser-report.json`,JSON.stringify({checks,errors},null,2));await browser.close();}
