import {chromium} from 'playwright';import assert from 'node:assert/strict';import {mkdir,writeFile} from 'node:fs/promises';
const out='artifacts/celestial';await mkdir(out,{recursive:true});const checks=[],errors=[],browser=await chromium.launch({headless:true});
try{
 const page=await browser.newPage({viewport:{width:1280,height:852},reducedMotion:'no-preference'});page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.addInitScript(()=>localStorage.setItem('neon-2.5d.preview.v1',JSON.stringify({unlocked:29,bestDeaths:{},bestTime:{},muted:true,lang:'ko',controlsIntroduced:true})));
 for(const stage of [21,24]){
  await page.goto(`http://127.0.0.1:5190/?stage=${stage}`);await page.waitForFunction(n=>{const s=window.__game?.scene.keys.Game;return s?.idx===n-1&&s.children.getByName('neon-2.5d-world')},stage,{timeout:60000});
  const initial=await page.evaluate(()=>{const s=window.__game.scene.keys.Game,a=s.children.getByName('neon-2.5d-world').getData('art');s.state='paused';a.render();return{kind:a.cavern.celestial.profile.kind,time:a.cavern.celestial.elapsed}});
  await page.screenshot({path:`${out}/${initial.kind}-native.png`});assert.deepEqual(errors,[]);
  const motion=await page.evaluate(()=>{const s=window.__game.scene.keys.Game,a=s.children.getByName('neon-2.5d-world').getData('art'),c=a.cavern.celestial,w=s.world,options=a.preferences.read(),before=JSON.stringify([w.t,w.x,w.y,w.ev]);for(let i=0;i<150&&!c.streak.visible;i++)c.update(.05,options);for(let i=0;i<10;i++)c.update(.05,options);a.render();return{time:c.elapsed,streak:c.streak.visible,head:c.meteor.visible,immutable:before===JSON.stringify([w.t,w.x,w.y,w.ev])}});
  assert.ok(motion.streak&&motion.immutable);await page.screenshot({path:`${out}/${initial.kind}-shooting-star.png`});
  await page.evaluate(()=>{const s=window.__game.scene.keys.Game,a=s.children.getByName('neon-2.5d-world').getData('art'),c=a.cavern.celestial;for(let i=0;i<600&&!c.meteor.visible;i++)c.update(.05,a.preferences.read());for(let i=0;i<10;i++)c.update(.05,a.preferences.read());a.render();if(!c.meteor.visible)throw Error('Missing second-cycle meteor');});
  await page.screenshot({path:`${out}/${initial.kind}-meteor.png`});
  const settings=await page.evaluate(()=>{const s=window.__game.scene.keys.Game,a=s.children.getByName('neon-2.5d-world').getData('art'),c=a.cavern.celestial,options=a.preferences.read(),time=c.elapsed;c.update(0,options);const paused=c.elapsed===time;
   c.update(.05,{...options,reduceMotion:true});const reduced=c.elapsed===time&&!c.streak.visible&&!c.meteor.visible;
   c.update(.05,{...options,ambientMotion:false});const still=c.elapsed===time&&!c.streak.visible;
   c.update(.05,{...options,enhancedEffects:false});const off=!c.streak.visible&&c.planet.visible;
   return{paused,reduced,still,off};});assert.ok(Object.values(settings).every(Boolean));checks.push({stage,initial,motion,settings});console.log('PASS '+initial.kind+': shader/native/moving star/settings/pause/immutability');
 }
 assert.deepEqual(errors,[]);
}finally{await writeFile(`${out}/report.json`,JSON.stringify({checks,errors},null,2));await browser.close();}
