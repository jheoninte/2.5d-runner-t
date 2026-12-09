import {chromium} from 'playwright';import {writeFile,readFile} from 'node:fs/promises';import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true}),checks=[],errors=[],out='artifacts/chapter-four';
try{
 const page=await browser.newPage({viewport:{width:1280,height:852}});page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.addInitScript(()=>localStorage.setItem('neon-2.5d.preview.v1',JSON.stringify({unlocked:39,bestDeaths:{},bestTime:{},muted:true,lang:'ko',controlsIntroduced:true})));
 for(let stage=36;stage<=40;stage++){
  await page.goto(`http://127.0.0.1:5190/?stage=${stage}`);await page.waitForFunction(n=>{const s=window.__game?.scene.keys.Game;return s?.idx===n-1&&s.children.getByName('neon-2.5d-world')},stage,{timeout:60000});
  const data=await page.evaluate(()=>{const s=window.__game.scene.keys.Game,a=s.children.getByName('neon-2.5d-world').getData('art');s.state='paused';s.tweens.killTweensOf(s.hintText);s.hintText.setText('');a.render();return{lampX:a.profile.centreLightX,lampZ:a.profile.centreLightZ,endpoints:a.stage.portals.endpoints.map(e=>({name:e.root.name,color:e.iris.material.uniforms.tint.value.getHex()}))}});assert.equal(data.lampX,14.2);assert.equal(data.lampZ,-3.5);checks.push({stage,...data});await page.screenshot({path:`${out}/final-${stage}.png`});
 }
 await page.goto('http://127.0.0.1:5190/?stage=39');await page.waitForFunction(()=>{const s=window.__game?.scene.keys.Game;return s?.idx===38&&s.children.getByName('neon-2.5d-world')},{},{timeout:60000});
 const tapes=JSON.parse(await readFile('tools/witnesses-31-40.json','utf8'));
 await page.evaluate(async tape=>{const s=window.__game.scene.keys.Game,a=s.children.getByName('neon-2.5d-world').getData('art'),w=s.world,{replayInput}=await import('/src/core/stages/replay-input.ts');s.state='paused';let held=false;outer:for(const action of tape)for(let f=0;f<5;f++){const input=replayInput(action,f,held);held=input.jumpHeld;w.ev.length=0;w.step(input);a.stage.update(w,w.t/60,false,1/60,true,a.preferences.read());if(w.keyMask===3)break outer;}s.tweens.killTweensOf(s.hintText);s.hintText.setText('');},tapes['39']);
 for(const phase of [75,90]){
  const frame=await page.evaluate(phase=>{const s=window.__game.scene.keys.Game,a=s.children.getByName('neon-2.5d-world').getData('art'),w=s.world;for(let i=0;i<160&&(!w.laserEnabledAt(0)||w.laserPhaseAt(0)!==phase);i++){w.ev.length=0;w.step({left:false,right:false,jumpDown:false,jumpHeld:false});a.stage.update(w,w.t/60,false,1/60,true,a.preferences.read());}s.syncWorld(16);a.elapsed=w.t/60;a.render();return{phase:w.laserPhaseAt(0),dead:w.dead,beam:a.stage.lasers[0].beam.visible,warning:a.stage.lasers[0].warning.visible}} ,phase);assert.equal(frame.dead,false);assert.equal(frame.phase,phase);checks.push(frame);await page.screenshot({path:`${out}/final-laser-${phase}.png`});
 }
 assert.deepEqual(errors,[]);console.log('PASS final split-room lighting36–40 and native laser warning/core');
}finally{await writeFile(`${out}/lighting-report.json`,JSON.stringify({checks,errors},null,2));await browser.close();}
