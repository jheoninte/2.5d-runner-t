import {chromium} from 'playwright';import assert from 'node:assert/strict';import {readFile,mkdir,writeFile} from 'node:fs/promises';
const browser=await chromium.launch({headless:true}),out='artifacts/terrain-glitch',errors=[],checks=[];await mkdir(out,{recursive:true});
const tape=JSON.parse(await readFile('tools/witnesses-11-20.json','utf8'))['11'];
try{
 const page=await browser.newPage({viewport:{width:1280,height:852},reducedMotion:'no-preference'});
 page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.addInitScript(()=>localStorage.setItem('neon-2.5d.preview.v1',JSON.stringify({unlocked:19,bestDeaths:{},bestTime:{},muted:true,lang:'ko',controlsIntroduced:true})));
 await page.goto('http://127.0.0.1:5190/?stage=11');await page.waitForFunction(()=>window.__game?.scene.keys.Game?.children.getByName('neon-2.5d-world'),{},{timeout:60000});
 const near=await page.evaluate(async tape=>{
  const s=window.__game.scene.keys.Game,a=s.children.getByName('neon-2.5d-world').getData('art'),w=s.world,{replayInput}=await import('/src/core/stages/replay-input.ts');s.state='paused';w.reset();a.render();let held=false;
  const cell=w.lv.kind.findIndex(k=>k===3);
  outer:for(const action of tape)for(let f=0;f<5;f++){const inp=replayInput(action,f,held);held=inp.jumpHeld;w.step(inp);a.stage.update(w,w.t/60,false,1/60,true,a.preferences.read());if(w.x>(cell%32)*40-110)break outer;if(w.dead||w.won)throw Error('Missed ghost floor');}
  a.elapsed=w.t/60;s.syncWorld(16);a.render();return{tick:w.t,cell,x:cell%32+.5,y:18-Math.floor(cell/32)-.5,dead:w.dead};
 },tape);assert.equal(near.dead,false);checks.push({sourceReplay:near});
 const peak=await page.evaluate(async cell=>{
  const {ART}=await import('/src/render/presentation.ts'),a=window.__game.scene.keys.Game.children.getByName('neon-2.5d-world').getData('art'),g=ART.terrainGlitch;
  const time=g.period*8-(cell%5)*g.period/7+g.attack;a.elapsed=time;a.render();const v=a.stage.terrainGlitches.find(v=>v.cell===cell);return{time,power:v.uniforms.power.value,pixels:v.uniforms.pixelPower.value};
 },near.cell);assert.ok(peak.power>.8&&peak.pixels>.8);checks.push({peak});await page.screenshot({path:`${out}/native-peak.png`});
 await page.evaluate(({x,y})=>{const a=window.__game.scene.keys.Game.children.getByName('neon-2.5d-world').getData('art'),zoom=2.5;a.camera.position.set(x+1,y+.8,42);a.camera.lookAt(x+1,y+.8,0);a.camera.zoom=zoom;a.camera.updateProjectionMatrix();const p=a.camera.projectionMatrix.elements;p[8]=.22/16*zoom;p[9]=.3/9*zoom;p[12]=42*.22/16*zoom;p[13]=42*.3/9*zoom;a.render()},near);
 for(const delta of [0,.025,.055,.09,.16,.4]){
  const frame=await page.evaluate(({time})=>{const s=window.__game.scene.keys.Game,a=s.children.getByName('neon-2.5d-world').getData('art'),w=s.world,before=JSON.stringify([w.x,w.y,w.t,w.ev,[...w.tomb],[...w.trapT],w.tripped]);a.elapsed=time;a.render();return{immutable:before===JSON.stringify([w.x,w.y,w.t,w.ev,[...w.tomb],[...w.trapT],w.tripped]),power:a.stage.terrainGlitches.map(v=>v.uniforms.power.value)}},{time:peak.time+delta});assert.ok(frame.immutable);
  await page.screenshot({path:`${out}/frame-${String(delta).replace('.','_')}.png`,clip:{x:300,y:200,width:680,height:390}});
 }
 const settings=await page.evaluate(({cell,time})=>{
  const s=window.__game.scene.keys.Game,a=s.children.getByName('neon-2.5d-world').getData('art'),state=a.preferences.state,v=a.stage.terrainGlitches.find(v=>v.cell===cell);a.elapsed=time;a.render();const clock=v.uniforms.clock.value,x=v.tile.position.x;a.render();const paused=v.uniforms.clock.value===clock&&v.tile.position.x===x;
  state.enhancedEffects=false;a.render();const off=a.stage.terrainGlitches.every(v=>v.uniforms.power.value===0&&v.uniforms.pixelPower.value===0&&!v.overlay.visible);
  state.enhancedEffects=true;state.reduceMotion=true;a.render();const reduced=v.uniforms.quiet.value===1&&v.uniforms.clock.value===0&&v.uniforms.pixelPower.value===0&&v.tile.position.x===cell%32+.5;
  state.reduceMotion=false;state.artFlashes=false;a.render();const flashesOff=v.uniforms.quiet.value===1&&v.uniforms.pixelPower.value===0&&v.tile.position.x===cell%32+.5;
  state.artFlashes=true;s.world.reset();a.render();const reset=a.stage.terrainGlitches.every(v=>v.uniforms.power.value===0);return{paused,off,reduced,flashesOff,reset};
 },{cell:near.cell,time:peak.time});assert.ok(Object.values(settings).every(Boolean));checks.push({settings});
 // The same shader must compile for armed physical plates, whose opacity/depth behavior stays opaque.
 if(!process.env.GLITCH_ONLY)for(const stage of [2,14,19]){
  await page.goto(`http://127.0.0.1:5190/?stage=${stage}`);await page.waitForFunction(()=>window.__game?.scene.keys.Game?.children.getByName('neon-2.5d-world'),{},{timeout:60000});
  const armed=await page.evaluate(async()=>{
   const s=window.__game.scene.keys.Game,a=s.children.getByName('neon-2.5d-world').getData('art'),w=s.world;s.state='paused';
   const v=a.stage.terrainGlitches.find(v=>w.lv.kind[v.cell]!==3);if(!v)throw Error('No physical trap');const k=w.lv.kind[v.cell];
   if(k===7)w.trapT[v.cell]=1;if(k===2)w.crumble[v.cell]=1;if(k===8){const {qDelay}=await import('/src/core/sim.ts');w.tripped=qDelay(w.lv.qMode[v.cell],v.cell%32)-2;}
   a.render();return{kind:k,power:v.uniforms.power.value,opaque:a.stage.opacity.get(v.tile).some(m=>!m.transparent)};
  });assert.ok(armed.power>0&&armed.opaque,JSON.stringify(armed));checks.push({stage,armed});
 }
 if(!process.env.GLITCH_ONLY){
 await page.goto('http://127.0.0.1:5190/?stage=13');await page.waitForFunction(()=>window.__game?.scene.keys.Game?.children.getByName('neon-2.5d-world'),{},{timeout:60000});
 const walls=await page.evaluate(()=>{const s=window.__game.scene.keys.Game,a=s.children.getByName('neon-2.5d-world').getData('art');s.state='paused';a.render();let panels=0,solids=0,ghosts=0;a.stage.root.traverse(o=>{if(!o.isMesh)return;const mats=Array.isArray(o.material)?o.material:[o.material];for(const m of mats)if(m.color?.getHex()===0x587c94)panels++;});for(const k of s.lv.kind){if(k===1)solids++;if(k===3)ghosts++;}return{panels,solids,ghosts};});
 assert.ok(walls.panels>0&&walls.ghosts>0);await page.screenshot({path:`${out}/wall-13.png`});checks.push({walls});
 }
 assert.deepEqual(errors,[]);console.log(process.env.GLITCH_ONLY?'PASS luminous glitch: source approach,6GPU frames, bright-pixel settings/pause/reset':'PASS terrain glitch: source approach,6GPU frames, luminous settings, trap/Q/crumble and bright walls');
}finally{await writeFile(`${out}/${process.env.GLITCH_ONLY?'luminous-':''}report.json`,JSON.stringify({checks,errors},null,2));await browser.close();}
