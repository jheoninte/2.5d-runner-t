import {chromium} from 'playwright';import assert from 'node:assert/strict';import {mkdir,readFile,writeFile} from 'node:fs/promises';
const out='artifacts/chapter-four/phone-laser';await mkdir(out,{recursive:true});const checks=[],errors=[],browser=await chromium.launch({headless:true});
try{
 const context=await browser.newContext({viewport:{width:844,height:390},isMobile:true,hasTouch:true,reducedMotion:'no-preference'});
 await context.addInitScript(()=>localStorage.setItem('trapzero.save.v1',JSON.stringify({unlocked:39,bestDeaths:{},bestTime:{},muted:true,lang:'ko',controlsIntroduced:true})));
 const page=await context.newPage();page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.goto('http://127.0.0.1:5190/?stage=37');await page.waitForFunction(()=>window.__game?.scene.keys.Game?.children.getByName('touch-jump'),{},{timeout:60000});
 const points=await page.evaluate(()=>{const s=window.__game.scene.keys.Game,r=s.game.canvas.getBoundingClientRect();return{startX:s.world.x,startY:s.world.y,right:{x:r.x+384*r.width/1280,y:r.y+786*r.height/852,id:1},jump:{x:r.x+1088*r.width/1280,y:r.y+786*r.height/852,id:2}}});
 const cdp=await context.newCDPSession(page);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[points.right,points.jump]});
 await page.waitForFunction(({x,y})=>{const s=window.__game.scene.keys.Game;return s.world.x>x+5&&s.world.y<y-5&&s.touch.right&&s.touch.jump},{x:points.startX,y:points.startY},{timeout:30000});
 await page.screenshot({path:`${out}/move-jump.png`});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});assert.ok(await page.evaluate(()=>{const s=window.__game.scene.keys.Game;s.state='paused';return !s.touch.right&&!s.touch.jump}));checks.push('real simultaneous touch and clean release');
 await page.goto('http://127.0.0.1:5190/?stage=39');await page.waitForFunction(()=>window.__game?.scene.keys.Game?.idx===38&&window.__game.scene.keys.Game.children.getByName('neon-2.5d-world'),{},{timeout:60000});
 const tapes=JSON.parse(await readFile('tools/witnesses-31-40.json','utf8'));
 const pickup=await page.evaluate(async tape=>{
  const s=window.__game.scene.keys.Game,a=s.children.getByName('neon-2.5d-world').getData('art'),w=s.world,{replayInput}=await import('/src/core/stages/replay-input.ts');s.state='paused';let held=false;
  outer:for(const action of tape)for(let f=0;f<5;f++){const input=replayInput(action,f,held);held=input.jumpHeld;w.ev.length=0;w.step(input);a.stage.update(w,w.t/60,false,1/60,true,a.preferences.read());if(w.keyMask===3)break outer;}
  if(w.dead||w.keyMask!==3)throw Error('No safe far-key prefix');return{tick:w.t,x:w.x,key:w.keyMask};
 },tapes['39']);checks.push(pickup);
 const timing=await page.evaluate(()=>{
  const {periodTicks,safeTicks,warningTicks}=window.__game.scene.keys.Game.world.lv.stage.lasers[0];
  return {period:periodTicks,safe:safeTicks,warning:safeTicks-warningTicks};
 });
 for(const phase of [timing.warning-1,timing.warning,timing.safe-1,timing.safe,timing.period-1,0]){
  const frame=await page.evaluate(phase=>{
   const s=window.__game.scene.keys.Game,a=s.children.getByName('neon-2.5d-world').getData('art'),w=s.world;
   for(let i=0;i<=w.lv.stage.lasers[0].periodTicks&&(!w.laserEnabledAt(0)||w.laserPhaseAt(0)!==phase);i++){w.ev.length=0;w.step({left:false,right:false,jumpDown:false,jumpHeld:false});a.stage.update(w,w.t/60,false,1/60,true,a.preferences.read());}
   s.syncWorld(16);a.elapsed=w.t/60;a.render();const l=a.stage.lasers[0];return{phase:w.laserPhaseAt(0),active:l.beam.visible,warning:l.warning.visible,progress:l.progress.scale.y,dead:w.dead};
  },phase);assert.equal(frame.phase,phase);assert.equal(frame.active,phase>=timing.safe);assert.equal(frame.warning,phase>=timing.warning&&phase<timing.safe);assert.equal(frame.dead,false);checks.push(frame);
  if([timing.warning,timing.safe-1,timing.safe].includes(phase))await page.screenshot({path:`${out}/laser-${phase}.png`});
 }
 const quiet=await page.evaluate(()=>{const s=window.__game.scene.keys.Game,a=s.children.getByName('neon-2.5d-world').getData('art'),w=s.world;for(let i=0;i<w.lv.stage.lasers[0].periodTicks&&!w.laserActiveAt(0);i++)w.step({left:false,right:false,jumpDown:false,jumpHeld:false});a.preferences.state.reduceMotion=true;a.preferences.state.enhancedEffects=false;a.render();return{beam:a.stage.lasers[0].beam.visible,halo:a.stage.lasers[0].halo.visible,portals:a.stage.portals.endpoints.every(e=>e.root.visible&&!e.pulse.visible)}});assert.ok(quiet.beam&&!quiet.halo&&quiet.portals);checks.push(quiet);await page.screenshot({path:`${out}/laser-quiet.png`});
 await page.setViewportSize({width:390,height:844});assert.ok(await page.locator('#rotate').isVisible());checks.push('portrait guide');
 await page.setViewportSize({width:844,height:390});const boundary=await page.evaluate(async()=>{const {ART_STAGE_COUNT}=await import('/src/render/presentation.ts');const {LEVELS}=await import('/src/neon/levels.ts');return Math.min(ART_STAGE_COUNT+1,LEVELS.length);});await page.goto(`http://127.0.0.1:5190/?stage=${boundary}`);await page.waitForFunction(n=>window.__game?.scene.keys.Game?.idx===n-1&&window.__game.scene.keys.Game.children.getByName('touch-jump'),boundary,{timeout:60000});assert.equal(await page.evaluate(()=>!!window.__game.scene.keys.Game.children.getByName('neon-2.5d-world')),await page.evaluate(async n=>n<=(await import('/src/render/presentation.ts')).ART_STAGE_COUNT,boundary));checks.push('campaign art boundary verified');assert.deepEqual(errors,[]);
 console.log('PASS phone/laser: real touch/release, exact warn/fire cycle on safe source bank, quiet cues, portrait, boundary');
}finally{await writeFile(`${out}/report.json`,JSON.stringify({checks,errors},null,2));await browser.close();}
