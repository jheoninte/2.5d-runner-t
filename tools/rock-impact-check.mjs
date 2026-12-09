import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
const out='artifacts/rock-impact',checks=[],errors=[],browser=await chromium.launch({headless:true});
await mkdir(out,{recursive:true});const tapes=JSON.parse(await readFile('tools/witnesses-01-10.json','utf8'));
try{
 const page=await browser.newPage({viewport:{width:1280,height:852},reducedMotion:'no-preference'});
 page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.addInitScript(()=>localStorage.setItem('neon-2.5d.preview.v1',JSON.stringify({unlocked:9,bestDeaths:{},bestTime:{},muted:true,lang:'ko',controlsIntroduced:true})));
 for(const stage of [7,9,10]){
  await page.goto(`http://127.0.0.1:5190/?stage=${stage}&art=chapter-one`);
  await page.waitForFunction(()=>window.__game?.scene.keys.Game?.children.getByName('neon-2.5d-world'),{},{timeout:60000});
  const landing=await page.evaluate(async tape=>{
   const s=window.__game.scene.keys.Game,a=s.children.getByName('neon-2.5d-world').getData('art'),w=s.world;
   const {replayInput}=await import('/src/core/stages/replay-input.ts');s.state='paused';w.reset();a.render();let held=false;
   outer:for(const action of tape)for(let f=0;f<5;f++){
    const inp=replayInput(action,f,held);held=inp.jumpHeld;w.ev.length=0;w.step(inp);
    a.stage.update(w,w.t/60,false,1/60,true,a.preferences.read());
    if(a.stage.rockShatter.triggered>0)break outer;if(w.dead||w.won)throw Error('No impact before end');
   }
   s.syncWorld(16);a.elapsed=w.t/60;a.render();
   const k=w.fstate.findIndex(t=>t===2),f=w.lv.fallers[k];
   return{tick:w.t,index:k,x:f.col+.5,y:18-Math.floor(((f.row+1)*40+w.fy[k])/40),count:a.stage.rockShatter.triggered,active:a.stage.rockShatter.activeCount,dead:w.dead};
  },tapes[String(stage)]);
  assert.ok(!landing.dead&&landing.count===1&&landing.active===1,JSON.stringify(landing));
  await page.screenshot({path:`${out}/stage-${stage}-impact.png`});
  if(stage===7){
   await page.evaluate(({x,y})=>{const a=window.__game.scene.keys.Game.children.getByName('neon-2.5d-world').getData('art');a.camera.position.set(x,y+.8,42);a.camera.lookAt(x,y+.8,0);a.camera.zoom=2.7;a.camera.updateProjectionMatrix();a.render()},landing);
   let previous=0;
   for(const age of [0,.07,.16,.3,.6,1.31]){
    const state=await page.evaluate(({delta})=>{
     const s=window.__game.scene.keys.Game,a=s.children.getByName('neon-2.5d-world').getData('art'),v=a.stage.rockShatter;
     v.update(delta,a.preferences.read());a.render();
     return{finite:[...v.shards.instanceMatrix.array,...v.dust.instanceMatrix.array].every(Number.isFinite),active:v.activeCount,count:v.triggered};
    },{delta:age-previous});previous=age;assert.ok(state.finite);assert.equal(state.count,1);if(age>1.3)assert.equal(state.active,0);
    await page.screenshot({path:`${out}/age-${String(age).replace('.','_')}.png`,clip:{x:300,y:240,width:680,height:430}});
   }
  }
  const states=await page.evaluate(()=>{
   const s=window.__game.scene.keys.Game,a=s.children.getByName('neon-2.5d-world').getData('art'),v=a.stage.rockShatter,w=s.world,opts=a.preferences.read();
   const before=JSON.stringify({t:w.t,x:w.x,y:w.y,fy:[...w.fy],fs:[...w.fstate],ev:w.ev});
   const matrix=[...v.shards.instanceMatrix.array];v.update(0,opts);a.render();const paused=matrix.every((n,i)=>n===v.shards.instanceMatrix.array[i]);
   v.update(0,{...opts,reduceMotion:true});const reduced=!v.root.visible&&v.activeCount===0;
   v.update(0,{...opts,enhancedEffects:false});const off=!v.root.visible&&v.activeCount===0;
   v.update(0,opts);const noReplay=v.activeCount===0&&v.triggered===1;
   const immutable=before===JSON.stringify({t:w.t,x:w.x,y:w.y,fy:[...w.fy],fs:[...w.fstate],ev:w.ev});
   w.reset();a.render();const reset=v.activeCount===0&&v.triggered===0&&w.fstate.every(t=>t===0);
   return{paused,reduced,off,noReplay,immutable,reset};
  });assert.ok(Object.values(states).every(Boolean),JSON.stringify(states));
  checks.push({stage,landing,states});console.log(`PASS stage ${stage}: source landing ${landing.tick}, shatter/pause/off/reduced/reset`);
 }
 assert.deepEqual(errors,[]);
}finally{await writeFile(`${out}/report.json`,JSON.stringify({checks,errors},null,2));await browser.close();}
