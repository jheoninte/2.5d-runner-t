import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
const url=process.env.GAME_URL??'http://127.0.0.1:5190',out='artifacts/transport';await mkdir(out+'/frames',{recursive:true});
const browser=await chromium.launch({headless:true}),errors=[],checks=[],frames=[];
const pass=(name,data={})=>{checks.push({name,status:'PASS',...data});console.log('PASS '+name)};
try{
 const page=await browser.newPage({viewport:{width:1280,height:852},reducedMotion:'no-preference'});page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.addInitScript(()=>localStorage.setItem('neon-2.5d.preview.v1',JSON.stringify({unlocked:0,bestDeaths:{},bestTime:{},muted:true,lang:'ko'})));
 await page.goto(url+'/?stage=1');await page.waitForFunction(()=>window.__game?.scene.keys.Game?.children.getByName('neon-2.5d-world'),{},{timeout:60000});
 const witness=JSON.parse(await readFile('tools/witnesses.json','utf8'))['original-01'];
 const win=await page.evaluate(async tape=>{
  const s=window.__game.scene.keys.Game,a=s.children.getByName('neon-2.5d-world').getData('art');s.state='paused';s.world.reset();a.render();const {replayInput}=await import('/src/core/stages/replay-input.ts');let held=false;
  for(const action of tape){for(let f=0;f<5;f++){const input=replayInput(action,f,held);held=input.jumpHeld;s.world.step(input);if(s.world.won||s.world.dead)break;}if(s.world.won||s.world.dead)break;}
  a.render();const r=a.stage.robot.root;const result={won:s.world.won,tick:s.world.t,count:a.transport.particles.geometry.getAttribute('position').count,samples:Array.from(a.transport.origins)};
  a.camera.position.set(r.position.x,r.position.y+2,42);a.camera.lookAt(r.position.x,r.position.y+2,0);a.camera.zoom=3;a.camera.updateProjectionMatrix();a.render();return result;
 },witness);
 assert.equal(win.won,true);assert.equal(win.tick,214);assert.equal(win.count,256);assert.ok(win.samples.every(Number.isFinite));pass('clean source witness triggers one actor-sampled transport with a bounded particle pool',{tick:win.tick,particles:win.count});
 for(let i=0;i<=19;i++){
  const frame=await page.evaluate(({i})=>{
   const s=window.__game.scene.keys.Game,a=s.children.getByName('neon-2.5d-world').getData('art');if(i>0)a.exitRadiance.update(.05,a.preferences.read());
   const before=JSON.stringify([s.world.x,s.world.y,s.world.vx,s.world.vy,s.world.t,s.world.won]);a.render();
   return {age:a.exitRadiance.arrivalAge,cut:a.transport.uniforms.cut.value,visible:a.stage.robot.root.visible,remnant:a.transport.remnant,beam:a.transport.root.visible,unchanged:before===JSON.stringify([s.world.x,s.world.y,s.world.vx,s.world.vy,s.world.t,s.world.won])};
  },{i});frames.push(frame);assert.ok(frame.unchanged);await page.screenshot({path:`${out}/frames/${String(i).padStart(2,'0')}.png`,clip:{x:450,y:20,width:380,height:660}});
 }
 assert.ok(frames[5].cut>0&&frames[5].cut<1);assert.equal(frames[15].visible,false);assert.equal(frames[15].remnant,0);assert.equal(frames[19].beam,false);assert.ok(frames.every((f,i)=>i===0||f.cut>=frames[i-1].cut));pass('body dissolves upward; antenna and actor vanish; light tails finish before the original clear delay',{frames});
 const variants=await page.evaluate(()=>{
  const s=window.__game.scene.keys.Game,a=s.children.getByName('neon-2.5d-world').getData('art'),t=a.transport,save=a.preferences.state;
  a.exitRadiance.age=.4;a.render();const age=a.exitRadiance.arrivalAge,cut=t.uniforms.cut.value;for(let i=0;i<10;i++)a.render();const paused=age===a.exitRadiance.arrivalAge&&cut===t.uniforms.cut.value;
  save.reduceMotion=true;a.render();const reduced={cut:t.uniforms.cut.value,alpha:t.uniforms.alpha.value,beam:t.root.visible};
  save.reduceMotion=false;save.artQuality='balanced';a.render();const balanced=t.particles.geometry.drawRange.count;
  save.enhancedEffects=false;a.render();const off={visible:a.stage.robot.root.visible,cut:t.uniforms.cut.value,alpha:t.uniforms.alpha.value,beam:t.root.visible};
  save.enhancedEffects=true;save.artQuality='high';s.world.reset();a.render();const retry={visible:a.stage.robot.root.visible,cut:t.uniforms.cut.value,alpha:t.uniforms.alpha.value,beam:t.root.visible,beacon:a.beacon.root.visible,shadow:t.surfaces.every(x=>x.mesh.castShadow===x.castShadow)};
  return{paused,reduced,balanced,off,retry};
 });
 assert.ok(variants.paused);assert.equal(variants.reduced.cut,-1);assert.ok(variants.reduced.alpha>0&&variants.reduced.alpha<1);assert.equal(variants.reduced.beam,false);assert.equal(variants.balanced,112);assert.deepEqual(variants.off,{visible:true,cut:-1,alpha:1,beam:false});assert.deepEqual(variants.retry,{visible:true,cut:-1,alpha:1,beam:false,beacon:true,shadow:true});pass('pause, reduced fade, balanced, effects-off and retry fully restore the actor',variants);
 assert.deepEqual(errors,[]);pass('no shader or browser errors');
}finally{await writeFile(out+'/report.json',JSON.stringify({checks,errors,frames},null,2));await browser.close()}
