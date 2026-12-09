import {chromium} from 'playwright';import assert from 'node:assert/strict';import {readFile,mkdir,writeFile} from 'node:fs/promises';
const browser=await chromium.launch({headless:true}),out='artifacts/next-ten/phone',errors=[],checks=[];await mkdir(out,{recursive:true});
try{
 const context=await browser.newContext({viewport:{width:844,height:390},isMobile:true,hasTouch:true,reducedMotion:'no-preference'});
 await context.addInitScript(()=>localStorage.setItem('neon-2.5d.preview.v1',JSON.stringify({unlocked:20,bestDeaths:{},bestTime:{},muted:true,lang:'ko',controlsIntroduced:true})));
 const page=await context.newPage();page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.goto('http://127.0.0.1:5190/?stage=17');await page.waitForFunction(()=>window.__game?.scene.keys.Game?.children.getByName('neon-2.5d-world'),{},{timeout:60000});
 const points=await page.evaluate(()=>{const s=window.__game.scene.keys.Game,r=s.game.canvas.getBoundingClientRect();return{right:{x:r.x+384*r.width/1280,y:r.y+786*r.height/852,id:1},jump:{x:r.x+1088*r.width/1280,y:r.y+786*r.height/852,id:2}};});
 const cdp=await context.newCDPSession(page);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[points.right,points.jump]});
 await page.waitForFunction(()=>{const s=window.__game.scene.keys.Game;return s.world.x>90&&s.world.y<600&&s.touch.right&&s.touch.jump},{},{timeout:30000});
 await page.screenshot({path:`${out}/move-jump.png`});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 const released=await page.evaluate(()=>{const s=window.__game.scene.keys.Game;s.state='paused';return !s.touch.right&&!s.touch.jump;});assert.ok(released);checks.push('actual simultaneous move+jump and clean release');
 const tapes=JSON.parse(await readFile('tools/witnesses-11-20.json','utf8'));
 const field=await page.evaluate(async tape=>{
  const s=window.__game.scene.keys.Game,a=s.children.getByName('neon-2.5d-world').getData('art'),w=s.world,{replayInput}=await import('/src/core/stages/replay-input.ts');w.reset();a.render();let held=false;
  outer:for(const action of tape)for(let f=0;f<5;f++){const inp=replayInput(action,f,held);held=inp.jumpHeld;w.step(inp);a.stage.update(w,w.t/60,false,1/60,true,a.preferences.read());if(w.rev)break outer;}
  s.syncWorld(16);a.render();return{rev:w.rev,banner:s.revText.text,fields:a.stage.controlFields.length,active:a.stage.controlFields[0].veil.material.uniforms.fieldStrength.value,zoom:s.cameras.main.zoom,oval:['left','right','jump'].every(k=>s.children.getByName('touch-'+k).input.hitArea.type===1)};
 },tapes['17']);assert.ok(field.rev&&field.banner&&field.fields===1&&field.active===1&&field.zoom===1.22&&field.oval);
 await page.screenshot({path:`${out}/reverse-active.png`});checks.push({field});
 const reduced=await page.evaluate(()=>{const s=window.__game.scene.keys.Game,a=s.children.getByName('neon-2.5d-world').getData('art');a.preferences.state.reduceMotion=true;a.preferences.state.enhancedEffects=false;a.render();return a.stage.controlFields.every(f=>f.root.visible);});assert.ok(reduced);await page.screenshot({path:`${out}/reverse-reduced-off.png`});checks.push('field remains readable under reduced motion/effects off');
 await page.setViewportSize({width:390,height:844});assert.equal(await page.locator('#rotate').isVisible(),true);checks.push('portrait rotation guidance preserved');
 await page.setViewportSize({width:844,height:390});
 const boundary=await page.evaluate(async()=>{const {ART_STAGE_COUNT}=await import('/src/render/presentation.ts');const {LEVELS}=await import('/src/neon/levels.ts');return Math.min(ART_STAGE_COUNT+1,LEVELS.length);});
 for(const stage of [1,boundary]){
  await page.goto(`http://127.0.0.1:5190/?stage=${stage}`);await page.waitForFunction(n=>{const g=window.__game,s=g?.scene.keys.Game;return g?.scene.isActive('Game')&&s?.idx===n-1&&s.children.getByName('touch-jump')&&(n!==1||s.children.getByName('neon-2.5d-world'))},stage,{timeout:60000});
  const art=await page.evaluate(()=>!!window.__game.scene.keys.Game.children.getByName('neon-2.5d-world'));assert.equal(art,await page.evaluate(async n=>n<=(await import('/src/render/presentation.ts')).ART_STAGE_COUNT,stage));checks.push({stage,usesNewArt:art});
 }
 assert.deepEqual(errors,[]);console.log('PASS phone: multi-touch, reverse field/banner, off/reduced, portrait, converted/unconverted boundary');
}catch(error){checks.push({status:'FAIL',error:String(error)});throw error;}
finally{await writeFile(`${out}/report.json`,JSON.stringify({checks,errors},null,2));await browser.close();}
