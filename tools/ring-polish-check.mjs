import {chromium} from 'playwright';import {mkdir,writeFile} from 'node:fs/promises';import assert from 'node:assert/strict';
const out='artifacts/ring-polish',checks=[],errors=[];await mkdir(out,{recursive:true});const browser=await chromium.launch({headless:true});
try{
 const page=await browser.newPage({viewport:{width:1280,height:852},reducedMotion:'no-preference'});page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.addInitScript(()=>localStorage.setItem('neon-2.5d.preview.v1',JSON.stringify({unlocked:29,bestDeaths:{},bestTime:{},muted:true,lang:'ko',controlsIntroduced:true})));
 await page.goto('http://127.0.0.1:5190/?stage=21');await page.waitForFunction(()=>window.__game?.scene.keys.Game?.children.getByName('neon-2.5d-world'),{},{timeout:60000});
 await page.evaluate(()=>{const s=window.__game.scene.keys.Game,a=s.children.getByName('neon-2.5d-world').getData('art');s.state='paused';a.render();});
 await page.screenshot({path:`${out}/after-native.png`});await page.screenshot({path:`${out}/after-contact.png`,clip:{x:345,y:275,width:345,height:135}});assert.deepEqual(errors,[]);
 const isolated=await page.evaluate(()=>{
  const s=window.__game.scene.keys.Game,a=s.children.getByName('neon-2.5d-world').getData('art'),c=a.cavern.celestial,p=c.profile,w=s.world;
  const before=JSON.stringify([w.t,w.x,w.y,w.keyMask,w.ev]);
  c.planet.layers.set(1);a.camera.layers.set(1);a.camera.position.set(p.x,p.y,42);a.camera.lookAt(p.x,p.y,0);a.camera.zoom=2.3;a.camera.updateProjectionMatrix();
  const m=a.camera.projectionMatrix.elements;m[8]=.22/16*2.3;m[9]=.3/9*2.3;m[12]=42*.22/16*2.3;m[13]=42*.3/9*2.3;a.render();
  return{worldUnchanged:before===JSON.stringify([w.t,w.x,w.y,w.keyMask,w.ev]),clock:c.elapsed};
 });assert.ok(isolated.worldUnchanged);await page.screenshot({path:`${out}/after-isolated.png`,clip:{x:150,y:50,width:980,height:620}});
 const still=await page.evaluate(()=>{const s=window.__game.scene.keys.Game,a=s.children.getByName('neon-2.5d-world').getData('art'),c=a.cavern.celestial,before=c.elapsed;a.preferences.state.reduceMotion=true;a.preferences.state.enhancedEffects=false;a.preferences.state.artQuality='balanced';a.render();return{frozen:c.elapsed===before,planet:c.planet.visible,meteor:!c.meteor.visible&&!c.streak.visible}});assert.ok(Object.values(still).every(Boolean));
 await page.screenshot({path:`${out}/after-balanced-still.png`,clip:{x:150,y:50,width:980,height:620}});checks.push({stage:21,isolated,still});
 const phone=await browser.newContext({viewport:{width:844,height:390},isMobile:true,hasTouch:true,reducedMotion:'reduce'});const mobile=await phone.newPage();mobile.on('pageerror',e=>errors.push(String(e)));mobile.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await mobile.goto('http://127.0.0.1:5190/?stage=21');await mobile.waitForFunction(()=>window.__game?.scene.keys.Game?.children.getByName('neon-2.5d-world'),{},{timeout:60000});await mobile.evaluate(()=>{window.__game.scene.keys.Game.state='paused';});await mobile.screenshot({path:`${out}/phone.png`});checks.push({phoneViewport:[844,390],errors:errors.length});assert.deepEqual(errors,[]);
 console.log('PASS ring: native/contact/isolated, balanced/still, phone viewport, no shader errors or sim mutation');
}finally{await writeFile(`${out}/report.json`,JSON.stringify({checks,errors},null,2));await browser.close();}
