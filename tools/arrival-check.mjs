import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
const url=process.env.GAME_URL??'http://127.0.0.1:5192';
const browser=await chromium.launch({headless:true});const checks=[],errors=[],poses=[];
const pass=(name,data={})=>{checks.push({name,status:'PASS',...data});console.log('PASS '+name)};
try{
 const page=await browser.newPage({viewport:{width:1280,height:852},reducedMotion:'no-preference'});page.on('pageerror',e=>errors.push(e.stack));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.addInitScript(()=>localStorage.setItem('neon-2.5d.preview.v1',JSON.stringify({unlocked:0,bestDeaths:{},bestTime:{},muted:true,lang:'ko'})));
 await page.goto(url+'/?stage=1',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.__game?.scene.keys.Game?.children?.getByName('neon-2.5d-world'),{},{timeout:60000});
 await page.evaluate(()=>window.__game.scene.keys.Game.state='paused');await page.screenshot({path:'artifacts/browser/readable-floor.png'});
 const palette=await page.evaluate(()=>{const a=window.__game.scene.keys.Game.children.getByName('neon-2.5d-world').getData('art');let colors=[];a.stage.root.traverse(o=>{if(o.isMesh&&o.material.color)colors.push(o.material.color.getHexString())});return{warmFloor:colors.includes('9b896b'),floorPanel:colors.includes('6e6557'),brightTop:colors.includes('e5c99b')};});assert.ok(palette.warmFloor&&palette.floorPanel&&palette.brightTop);pass('warm metal floor and bright top contrast with the blue cavern',palette);
 for(const [name,target] of [['anticipation',2],['launch',8],['apex',20],['fall',32],['landing',46],['settled',85]]){
  const pose=await page.evaluate(({target})=>{const s=window.__game.scene.keys.Game,a=s.children.getByName('neon-2.5d-world').getData('art');s.world.reset();s.world.x=240;a.stage.robot.motion.reset();for(let i=0;i<3;i++){s.world.step({left:false,right:false,jumpDown:false,jumpHeld:false});a.stage.update(s.world,i/60,false,1/60,true);}for(let i=0;i<target;i++){s.world.step({left:false,right:false,jumpDown:i===0,jumpHeld:i<19});a.stage.update(s.world,(i+3)/60,false,1/60,true);}a.render();const root=a.stage.robot.root;return{sy:a.stage.robot.performance.scale.y,sx:a.stage.robot.performance.scale.x,x:s.world.x+13,foot:s.world.y+34,ground:s.world.onGround,root:[root.position.x,root.position.y]};},{target});
  poses.push({name,...pose});assert.ok(Math.abs(pose.root[0]*40-pose.x)<.001);assert.ok(Math.abs(720-pose.root[1]*40-pose.foot)<.001);await page.screenshot({path:`artifacts/browser/motion-${name}.png`});
 }
 assert.ok(poses.find(p=>p.name==='launch').sy>1.1);assert.ok(poses.find(p=>p.name==='landing').ground);assert.equal(poses.find(p=>p.name==='settled').sy,1);pass('sampled motion changes the rig while the original foot anchor stays exact',{poses});
 const tape=JSON.parse(await readFile('tools/witnesses.json','utf8'))['original-01'];
 const arrived=await page.evaluate(async tape=>{const s=window.__game.scene.keys.Game,a=s.children.getByName('neon-2.5d-world').getData('art'),{replayInput}=await import('/src/core/stages/replay-input.ts');s.world.reset();a.render();let held=false;for(const action of tape){for(let f=0;f<5;f++){const input=replayInput(action,f,held);held=input.jumpHeld;s.world.step(input);if(s.world.dead||s.world.won)break;}if(s.world.dead||s.world.won)break;}a.exitRadiance.update(.24,a.preferences.read());a.render();return{won:s.world.won,power:a.exitRadiance.glowPower,emission:a.stage.robot.shellMaterial.emissiveIntensity};},tape);assert.equal(arrived.won,true);assert.ok(arrived.power>2.5&&arrived.emission>.7&&arrived.emission<1.1);await page.screenshot({path:'artifacts/browser/exit-arrival-peak.png'});pass('real clean witness triggers a layered exit ceremony and glowing character',arrived);
 const reset=await page.evaluate(()=>{const s=window.__game.scene.keys.Game,a=s.children.getByName('neon-2.5d-world').getData('art');s.world.reset();a.render();return{power:a.exitRadiance.glowPower,emission:a.stage.robot.shellMaterial.emissiveIntensity};});assert.equal(reset.power,0);assert.equal(reset.emission,0);pass('retry clears arrival light and character emissive state',reset);
 assert.deepEqual(errors,[]);pass('no shader or browser errors');
}catch(e){checks.push({name:'arrival/motion verification',status:'FAIL',error:String(e)});throw e;}
finally{await writeFile('artifacts/browser/arrival-report.json',JSON.stringify({checks,errors,poses},null,2));await browser.close();}


