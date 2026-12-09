import {chromium} from 'playwright';import assert from 'node:assert/strict';import {mkdir,writeFile,readFile} from 'node:fs/promises';
const out='artifacts/chapter-three/phone';await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true}),checks=[],errors=[];
try{
 const context=await browser.newContext({viewport:{width:844,height:390},isMobile:true,hasTouch:true,reducedMotion:'no-preference'});
 await context.addInitScript(()=>localStorage.setItem('neon-2.5d.preview.v1',JSON.stringify({unlocked:29,bestDeaths:{},bestTime:{},muted:true,lang:'ko',controlsIntroduced:true})));
 const page=await context.newPage();page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.goto('http://127.0.0.1:5190/?stage=21');await page.waitForFunction(()=>window.__game?.scene.keys.Game?.children.getByName('touch-jump'),{},{timeout:60000});
 const points=await page.evaluate(()=>{const s=window.__game.scene.keys.Game,r=s.game.canvas.getBoundingClientRect();return{start:s.world.x,right:{x:r.x+384*r.width/1280,y:r.y+786*r.height/852,id:1},jump:{x:r.x+1088*r.width/1280,y:r.y+786*r.height/852,id:2}}});
 const cdp=await context.newCDPSession(page);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[points.right,points.jump]});
 await page.waitForFunction(x=>{const s=window.__game.scene.keys.Game;return s.world.x>x+5&&s.world.y<600&&s.touch.right&&s.touch.jump},points.start,{timeout:30000});
 await page.screenshot({path:`${out}/spring-touch.png`});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 assert.ok(await page.evaluate(()=>{const s=window.__game.scene.keys.Game;s.state='paused';return !s.touch.right&&!s.touch.jump}));checks.push('actual simultaneous move/jump and clean release');
 await page.goto('http://127.0.0.1:5190/?stage=30');await page.waitForFunction(()=>{const s=window.__game?.scene.keys.Game;return s?.idx===29&&s.children.getByName('neon-2.5d-world')},{},{timeout:60000});
 const tape=JSON.parse(await readFile('tools/witnesses-21-30.json','utf8'))['30'];
 const data=await page.evaluate(async tape=>{
  const s=window.__game.scene.keys.Game,a=s.children.getByName('neon-2.5d-world').getData('art'),w=s.world,{replayInput}=await import('/src/core/stages/replay-input.ts');s.state='paused';let held=false;
  outer:for(const action of tape)for(let f=0;f<5;f++){const i=replayInput(action,f,held);held=i.jumpHeld;w.ev.length=0;w.step(i);a.stage.update(w,w.t/60,false,1/60,true,a.preferences.read());if(w.stage.belts.some(v=>v<0))break outer;}
  s.syncWorld(16);a.render();a.preferences.state.reduceMotion=true;a.preferences.state.enhancedEffects=false;a.render();
  return{key:w.keyMask,belt:[...a.stage.devices.belts.values()].every(b=>b.direction===-1&&b.arrows.scale.x===-1&&b.tread.material.uniforms.clock.value===0),lock:a.stage.exitBars.visible,zoom:s.cameras.main.zoom};
 },tape);assert.ok(data.key&&data.belt&&!data.lock);checks.push(data);await page.screenshot({path:`${out}/reversed-belt-quiet.png`});
 await page.setViewportSize({width:390,height:844});assert.ok(await page.locator('#rotate').isVisible());checks.push('portrait rotation guide');
 await page.setViewportSize({width:844,height:390});const boundary=await page.evaluate(async()=>{const {ART_STAGE_COUNT}=await import('/src/render/presentation.ts');const {LEVELS}=await import('/src/neon/levels.ts');return Math.min(ART_STAGE_COUNT+1,LEVELS.length);});await page.goto(`http://127.0.0.1:5190/?stage=${boundary}`);await page.waitForFunction(n=>window.__game?.scene.keys.Game?.idx===n-1&&window.__game.scene.keys.Game.children.getByName('touch-jump'),boundary,{timeout:60000});
 assert.equal(await page.evaluate(()=>!!window.__game.scene.keys.Game.children.getByName('neon-2.5d-world')),await page.evaluate(async n=>n<=(await import('/src/render/presentation.ts')).ART_STAGE_COUNT,boundary));checks.push('campaign art boundary verified');assert.deepEqual(errors,[]);
 console.log('PASS phone: real touch/release, belt reversal with effects off/reduced, rotation and next-stage boundary');
}finally{await writeFile(`${out}/report.json`,JSON.stringify({checks,errors},null,2));await browser.close();}
