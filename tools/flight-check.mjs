import {chromium} from 'playwright';import assert from 'node:assert/strict';import {readFile,mkdir,writeFile} from 'node:fs/promises';
const browser=await chromium.launch({headless:true}),out='artifacts/flight',checks=[],errors=[];await mkdir(out,{recursive:true});
const tapes=JSON.parse(await readFile('tools/witnesses-01-10.json','utf8'));
try{
 const page=await browser.newPage({viewport:{width:1280,height:852},reducedMotion:'no-preference'});page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.addInitScript(()=>localStorage.setItem('neon-2.5d.preview.v1',JSON.stringify({unlocked:19,bestDeaths:{},bestTime:{},muted:true,lang:'ko',controlsIntroduced:true})));
 for(const [stage,threshold,name]of [[8,65,'left'],[10,130,'right']]){
  await page.goto(`http://127.0.0.1:5190/?stage=${stage}`);await page.waitForFunction(()=>window.__game?.scene.keys.Game?.children.getByName('neon-2.5d-world'),{},{timeout:60000});
  const data=await page.evaluate(async({tape,threshold})=>{
   const s=window.__game.scene.keys.Game,a=s.children.getByName('neon-2.5d-world').getData('art'),w=s.world,{replayInput}=await import('/src/core/stages/replay-input.ts');s.state='paused';w.reset();a.render();let held=false;
   s.__flightInputs=[];for(const action of tape)for(let f=0;f<5;f++){const input=replayInput(action,f,held);held=input.jumpHeld;s.__flightInputs.push(input);}
   s.__flightOffset=0;
   while(s.__flightOffset<s.__flightInputs.length){w.ev.length=0;w.step(s.__flightInputs[s.__flightOffset++]);a.stage.update(w,w.t/60,false,1/60,true,a.preferences.read());if(w.zt.some(t=>t>=threshold))break;if(w.dead||w.won)throw Error('No flight');}
   s.syncWorld(16);a.elapsed=w.t/60;a.render();const index=w.zt.findIndex(t=>t>=threshold),v=a.stage.flyingSpikes[index];s.__flightIndex=index;
   return{tick:w.t,zt:w.zt[index],dir:w.lv.zspikes[index].dir,length:v.afterglow.length,visible:v.afterglow.root.visible,dead:w.dead};
  },{tape:tapes[String(stage)],threshold});assert.ok(data.visible&&data.length>0&&!data.dead);await page.screenshot({path:`${out}/${name}-native.png`});
  for(const step of [0,3,6]){
   const frame=await page.evaluate(({advance})=>{
    const s=window.__game.scene.keys.Game,a=s.children.getByName('neon-2.5d-world').getData('art'),w=s.world;
    for(let i=0;i<advance;i++){w.ev.length=0;w.step(s.__flightInputs[s.__flightOffset++]);a.stage.update(w,w.t/60,false,1/60,true,a.preferences.read());}
    const v=a.stage.flyingSpikes[s.__flightIndex],head=v.projectile.position,dir=w.lv.zspikes[s.__flightIndex].dir,zoom=3,x=head.x-dir*v.afterglow.length*.35,y=head.y+.35;
    a.camera.position.set(x,y,42);a.camera.lookAt(x,y,0);a.camera.zoom=zoom;a.camera.updateProjectionMatrix();const p=a.camera.projectionMatrix.elements;p[8]=.22/16*zoom;p[9]=.3/9*zoom;p[12]=42*.22/16*zoom;p[13]=42*.3/9*zoom;a.elapsed=w.t/60;a.render();
    const trail=v.afterglow;return{tick:w.t,dead:w.dead,length:trail.length,finite:[...trail.echoes.instanceMatrix.array,...trail.particles.geometry.getAttribute('position').array].every(Number.isFinite)};
   },{advance:step===0?0:3});assert.ok(frame.finite&&!frame.dead);await page.screenshot({path:`${out}/${name}-${step}.png`,clip:{x:300,y:200,width:680,height:390}});assert.deepEqual(errors,[]);
  }
  const settings=await page.evaluate(()=>{
   const s=window.__game.scene.keys.Game,a=s.children.getByName('neon-2.5d-world').getData('art'),w=s.world,v=a.stage.flyingSpikes[s.__flightIndex].afterglow,save=a.preferences.state;
   const before=JSON.stringify([w.t,w.x,w.y,w.zt,w.ev]),points=[...v.particles.geometry.getAttribute('position').array],clock=v.ribbon.material.uniforms.clock.value;a.render();
   const paused=clock===v.ribbon.material.uniforms.clock.value&&points.every((p,i)=>p===v.particles.geometry.getAttribute('position').array[i]);
   save.enhancedEffects=false;a.render();const off=!v.root.visible&&v.length===0;
   save.enhancedEffects=true;save.reduceMotion=true;a.render();const reduced=!v.root.visible&&v.length===0;
   save.reduceMotion=false;save.artQuality='balanced';a.render();const balanced=v.particles.geometry.drawRange.count===16;
   const immutable=before===JSON.stringify([w.t,w.x,w.y,w.zt,w.ev]);w.reset();a.render();const reset=a.stage.flyingSpikes.every(o=>!o.afterglow.root.visible&&o.afterglow.length===0&&!o.projectile.visible);
   return{paused,off,reduced,balanced,immutable,reset};
  });assert.ok(Object.values(settings).every(Boolean),JSON.stringify(settings));checks.push({stage,name,data,settings});console.log(`PASS ${name}: source flight,3frames, afterimages/particles, settings/pause/reset`);
 }
 assert.deepEqual(errors,[]);
}finally{await writeFile(`${out}/report.json`,JSON.stringify({checks,errors},null,2));await browser.close();}
