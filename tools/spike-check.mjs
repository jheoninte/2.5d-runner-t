import {chromium} from 'playwright';import assert from 'node:assert/strict';import {mkdir,readFile,writeFile} from 'node:fs/promises';
const browser=await chromium.launch({headless:true}),out='artifacts/spikes',errors=[],checks=[];await mkdir(out,{recursive:true});const tapes=JSON.parse(await readFile('tools/witnesses-01-10.json','utf8'));
try{
 const page=await browser.newPage({viewport:{width:1280,height:852},reducedMotion:'no-preference'});page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});await page.addInitScript(()=>localStorage.setItem('neon-2.5d.preview.v1',JSON.stringify({unlocked:9,bestDeaths:{},bestTime:{},muted:true,lang:'ko',controlsIntroduced:true})));
 for(const [stage,mode]of [[8,'fixed'],[6,'hidden'],[8,'flying'],[10,'wall']].filter(([,mode])=>!process.env.CHECK_SPIKE_MODE||mode===process.env.CHECK_SPIKE_MODE)){
  await page.goto(`http://127.0.0.1:5190/?stage=${stage}`);await page.waitForFunction(()=>window.__game?.scene.keys.Game?.children.getByName('neon-2.5d-world'),{},{timeout:60000});
  const data=await page.evaluate(async({stage,mode,tape})=>{const s=window.__game.scene.keys.Game,a=s.children.getByName('neon-2.5d-world').getData('art'),w=s.world; s.state='paused';w.reset();a.render();let target=a.stage.spikeVisuals[0];
   if(mode!=='fixed'){const {replayInput}=await import('/src/core/stages/replay-input.ts');let held=false;
    outer:for(const action of tape)for(let f=0;f<5;f++){const inp=replayInput(action,f,held);held=inp.jumpHeld;w.step(inp);a.stage.update(w,w.t/60,false,1/60,true,a.preferences.read());const found=mode==='hidden'?w.hspike.some(t=>t>=14):mode==='flying'?w.zt.some(t=>t>=40):w.zt.some(t=>t>=100);if(found)break outer;if(w.dead||w.won)throw Error('Missed hazard');}
    target=mode==='hidden'?a.stage.hiddenSpikes.find((o,i)=>w.hspike[i]>=14):a.stage.flyingSpikes[0].projectile;
   }
   s.syncWorld(16);a.elapsed=w.t/60;a.render();let found=0;target.traverse(o=>{if(o.name==='neon-triangle-spike')found++});return{tick:w.t,name:target.name,triangles:found||Number(target.name==='neon-triangle-spike'),position:{x:target.position.x,y:target.position.y},dead:w.dead};
  },{stage,mode,tape:tapes[String(stage)]});assert.ok(data.triangles>0&&!data.dead);
  await page.screenshot({path:`${out}/${mode}.png`});
  await page.evaluate(({x,y})=>{const a=window.__game.scene.keys.Game.children.getByName('neon-2.5d-world').getData('art');a.camera.position.set(x,y+.45,42);a.camera.lookAt(x,y+.45,0);a.camera.zoom=4;a.camera.updateProjectionMatrix();const p=a.camera.projectionMatrix.elements;p[8]=.22/16*4;p[9]=.3/9*4;p[12]=42*.22/16*4;p[13]=42*.3/9*4;a.camera.projectionMatrixInverse.copy(a.camera.projectionMatrix).invert();a.render()},{x:data.position.x,y:data.position.y});
  await page.screenshot({path:`${out}/${mode}-detail.png`,clip:{x:420,y:180,width:440,height:330}});
  const options=await page.evaluate(()=>{const s=window.__game.scene.keys.Game,a=s.children.getByName('neon-2.5d-world').getData('art'),v=a.stage.spikeVisuals,save=a.preferences.state;
   save.enhancedEffects=false;a.render();const off=v.every(o=>o.outline.material.uniforms.effects.value===0&&!o.motes.visible);
   save.enhancedEffects=true;save.reduceMotion=true;a.render();const reduced=v.every(o=>!o.motes.visible);const before=v[0].motes.material.uniforms.clock.value;a.render();const paused=v[0].motes.material.uniforms.clock.value===before;
   save.reduceMotion=false;s.world.reset();a.render();const reset=a.stage.hiddenSpikes.every(o=>o.userData.arm===-1&&o.scale.y===.12&&!o.motes.visible)&&a.stage.flyingSpikes.every(o=>!o.projectile.visible&&!o.lane.visible);return{off,reduced,paused,reset};
  });assert.ok(Object.values(options).every(Boolean));checks.push({stage,mode,data,options,status:'PASS'});console.log(`PASS ${mode}: triangle/glow, actual sim tick ${data.tick}, effects/reduced/pause/reset`);
 }
 assert.deepEqual(errors,[]);
}finally{await writeFile(out+'/report.json',JSON.stringify({checks,errors},null,2));await browser.close()}
