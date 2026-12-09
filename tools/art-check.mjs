import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
const url=process.env.GAME_URL??'http://127.0.0.1:5192';
const browser=await chromium.launch({headless:true});const errors=[],checks=[];
const check=(name,details={})=>{checks.push({name,status:'PASS',...details});console.log('PASS '+name)};
try{
 const page=await browser.newPage({viewport:{width:1280,height:852},reducedMotion:'no-preference'});
 page.on('pageerror',e=>errors.push(e.stack));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.addInitScript(()=>localStorage.setItem('neon-2.5d.preview.v1',JSON.stringify({unlocked:0,bestDeaths:{},bestTime:{},muted:true,lang:'ko'})));
 await page.goto(url+'/?stage=1',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.__game?.scene.keys.Game?.children?.getByName('neon-2.5d-world'),{},{timeout:60000});
 const initial=await page.evaluate(()=>{const s=window.__game.scene.keys.Game,a=s.children.getByName('neon-2.5d-world').getData('art');let meshes=0,materials=new Set();a.scene.traverse(o=>{if(o.isMesh){meshes++;materials.add(o.material)}});return{shadows:a.renderer.shadowMap.enabled,passes:a.composer.passes.length,meshes,materials:materials.size,particleCapacity:a.feedback.particles.count,projection:[a.camera.left,a.camera.right,a.camera.top,a.camera.bottom]};});
 assert.equal(initial.shadows,true);assert.equal(initial.passes,3);assert.equal(initial.particleCapacity,192);await page.screenshot({path:'artifacts/browser/art-high.png'});check('high preset renders reflection, shadow and bloom pipeline',initial);
 await page.keyboard.down('Space');await page.waitForFunction(()=>{const s=window.__game.scene.keys.Game;return s.children.getByName('neon-2.5d-world').getData('art').feedback.activeCount>0&&!s.world.onGround},{},{timeout:30000});await page.keyboard.up('Space');
 await page.evaluate(()=>window.__game.scene.keys.Game.state='paused');await page.screenshot({path:'artifacts/browser/art-jump.png'});check('real source jump event drives the new bounded 3D particle pool');
 const tape=JSON.parse(await readFile('tools/witnesses.json','utf8'))['original-01'];
 const replay=await page.evaluate(async tape=>{
  const s=window.__game.scene.keys.Game,a=s.children.getByName('neon-2.5d-world').getData('art');
  const save=a.preferences.state,artPreferences=a.preferences.read,{replayInput}=await import('/src/core/stages/replay-input.ts');
  function run(effects){save.enhancedEffects=effects;if(artPreferences().enhancedEffects!==effects)throw Error('Preferences did not reach the live renderer');s.world.reset();a.feedback.clear();let held=false;for(const action of tape){for(let f=0;f<5;f++){const i=replayInput(action,f,held);held=i.jumpHeld;s.world.step(i);for(let e=0;e<s.world.ev.length;e+=2)s.events.emit('sim-feedback',s.world.ev[e],s.world.ev[e+1],s.world);a.feedback.update(1/60,artPreferences());if(s.world.dead||s.world.won)break;}if(s.world.dead||s.world.won)break;}const w=s.world;return{x:w.x,y:w.y,vx:w.vx,vy:w.vy,t:w.t,won:w.won,dead:w.dead,key:w.keyMask,trap:Array.from(w.trapT)};}
  const on=run(true),off=run(false);save.enhancedEffects=true;s.world.reset();a.feedback.clear();a.render();return{on,off};
 },tape);assert.deepEqual(replay.on,replay.off);assert.equal(replay.on.won,true);check('full first-stage replay state is identical with all new effects on or off',{ticks:replay.on.t});
 const pool=await page.evaluate(async()=>{
  const s=window.__game.scene.keys.Game,a=s.children.getByName('neon-2.5d-world').getData('art'),artPreferences=a.preferences.read;const opts=artPreferences();
  a.feedback.update(0,opts);for(let i=0;i<120;i++)s.events.emit('sim-feedback',2,.8,s.world);
  const full=a.feedback.activeCount;a.feedback.update(.016,{...opts,quality:'balanced'});for(let i=0;i<120;i++)s.events.emit('sim-feedback',2,.8,s.world);const balanced=a.feedback.activeCount;
  a.feedback.update(.016,{...opts,reduceMotion:true});return{full,balanced,reduced:a.feedback.activeCount,visible:a.feedback.root.visible};
 });assert.ok(pool.full>0&&pool.full<=192);assert.ok(pool.balanced>0&&pool.balanced<=72);assert.equal(pool.reduced,0);assert.equal(pool.visible,false);check('effect stacking is bounded; balanced and reduced-motion caps work',pool);
 const trap=await page.evaluate(async()=>{
  const s=window.__game.scene.keys.Game,a=s.children.getByName('neon-2.5d-world').getData('art'),artPreferences=a.preferences.read;s.world.reset();a.feedback.clear();
  while(s.world.t<200&&s.world.solid(15,16)){s.world.step({left:false,right:true,jumpDown:false,jumpHeld:false});for(let e=0;e<s.world.ev.length;e+=2)s.events.emit('sim-feedback',s.world.ev[e],s.world.ev[e+1],s.world);a.feedback.update(1/60,artPreferences());}
  a.stage.update(s.world,0,false);a.render();const cell=16*32+15,result={tick:s.world.t,solid:s.world.solid(15,16),mesh:a.stage.tiles.get(cell).visible,particles:a.feedback.activeCount};return result;
 });assert.equal(trap.solid,false);assert.equal(trap.mesh,false);await page.screenshot({path:'artifacts/browser/art-trap.png'});check('decorative trap sparks never delay mesh/collision collapse',trap);
 const variants=await page.evaluate(async()=>{
  const s=window.__game.scene.keys.Game,a=s.children.getByName('neon-2.5d-world').getData('art'),save=a.preferences.state;s.world.reset();a.render();const reset={visible:a.stage.tiles.get(16*32+15).visible,particles:a.feedback.activeCount};
  save.artQuality='balanced';a.render();return{reset,balancedShadows:a.renderer.shadowMap.enabled};
 });assert.equal(variants.reset.visible,true);assert.equal(variants.reset.particles,0);assert.equal(variants.balancedShadows,false);await page.screenshot({path:'artifacts/browser/art-balanced.png'});check('retry restores trap and clears feedback; lighter preset disables shadow maps',variants);
 const still=await page.evaluate(async()=>{
  const s=window.__game.scene.keys.Game,a=s.children.getByName('neon-2.5d-world').getData('art'),save=a.preferences.state;save.artQuality='high';save.reduceMotion=true;a.render();const before=a.cavern.halo.rotation.z;for(let i=0;i<20;i++)a.render();return{before,after:a.cavern.halo.rotation.z,active:a.feedback.activeCount};
 });assert.equal(still.before,still.after);assert.equal(still.active,0);check('reduced motion holds ambient geometry still and removes moving bursts',still);
 const projection=await page.evaluate(async()=>{const {Vector3}=await import('/node_modules/.vite/deps/three.js');const a=window.__game.scene.keys.Game.children.getByName('neon-2.5d-world').getData('art');return[[2.5,2],[15.5,2],[29.5,2]].map(([x,y])=>{const v=new Vector3(x,y,0).project(a.camera);return{dx:(v.x+1)*640-x*40,dy:(1-v.y)*360-(720-y*40)}});});assert.ok(projection.every(p=>Math.abs(p.dx)<.00001&&Math.abs(p.dy)<.00001));check('original collision plane still projects onto the exact source pixel grid',{projection});
 assert.deepEqual(errors,[]);check('no shader errors, browser exceptions or console errors');
 await page.close();
}catch(error){checks.push({name:'art verification',status:'FAIL',error:String(error)});throw error;}
finally{await writeFile('artifacts/browser/art-report.json',JSON.stringify({url,checks,errors},null,2));await browser.close();}
