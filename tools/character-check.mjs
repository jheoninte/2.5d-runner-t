import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
const url=process.env.GAME_URL??'http://127.0.0.1:5190',out='artifacts/character';await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true}),errors=[],checks=[];
const pass=(name,data={})=>{checks.push({name,status:'PASS',...data});console.log('PASS '+name)};
try{
 const page=await browser.newPage({viewport:{width:1280,height:852},reducedMotion:'no-preference'});
 page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.addInitScript(()=>localStorage.setItem('neon-2.5d.preview.v1',JSON.stringify({unlocked:0,bestDeaths:{},bestTime:{},muted:true,lang:'ko'})));
 await page.goto(url+'/?stage=1');await page.waitForFunction(()=>window.__game?.scene.keys.Game?.children.getByName('neon-2.5d-world'),{},{timeout:60000});
 await page.evaluate(()=>window.__game.scene.keys.Game.state='paused');
 const rig=await page.evaluate(()=>{const a=window.__game.scene.keys.Game.children.getByName('neon-2.5d-world').getData('art'),r=a.stage.robot;return {shell:r.shellMaterial.color.getHexString(),points:a.beacon.positions.length/3,cloth:r.cape.sim.positions.length/3,eye:r.eyeMaterial.color.toArray(),hasTip:!!r.beaconTip};});
 assert.equal(rig.shell,'f4eee0');assert.equal(rig.points,24);assert.ok(rig.cloth>=100&&rig.hasTip);pass('reference ivory helmet, blue eyes, fixed cloth and beacon pools',rig);
 for(const [name,vx,vy,onGround,face]of [['idle',0,0,true,1],['right',300,0,true,1],['rise',260,-500,false,1],['fall',260,500,false,1],['left',-300,0,true,-1]]){
  const result=await page.evaluate(({vx,vy,onGround,face,name})=>{
   const s=window.__game.scene.keys.Game,a=s.children.getByName('neon-2.5d-world').getData('art'),r=a.stage.robot,w=s.world;
   w.reset();w.x=240;w.y=onGround?606:510;w.face=face;w.vx=vx;w.vy=vy;w.onGround=onGround;a.beacon.clear();
   for(let i=0;i<42;i++){w.t++;w.x+=vx/60;w.y+=name==='rise'?-.6:name==='fall'?.6:0;
    const before=JSON.stringify([w.x,w.y,w.vx,w.vy,w.t,w.won,w.dead]);a.stage.update(w,i/60,false,1/60,true);a.beacon.update(1/60,w,r,a.preferences.read());
    if(JSON.stringify([w.x,w.y,w.vx,w.vy,w.t,w.won,w.dead])!==before)throw Error('Art mutated sim');
   }
   a.render();let span=0;for(let i=1;i<a.beacon.count;i++)span+=Math.hypot(...[0,1,2].map(k=>a.beacon.positions[i*3+k]-a.beacon.positions[(i-1)*3+k]));
   return {trail:a.beacon.count,span,face:r.root.rotation.y,eye:r.eyes.position.x,cloth:Array.from(r.cape.sim.positions),spring:r.antenna.rotation.z};
  },{name,vx,vy,onGround,face});
  assert.ok(result.cloth.every(Number.isFinite));assert.ok(Math.abs(result.spring)<.43);if(vx!==0)assert.ok(result.trail>3&&result.span>.1);if(name==='left')assert.ok(result.face<0&&result.eye<0);
  await page.screenshot({path:`${out}/${name}.png`});
  // A separate inspection camera enlarges the actual live rig; it is restored before the next pose.
  await page.evaluate(()=>{const a=window.__game.scene.keys.Game.children.getByName('neon-2.5d-world').getData('art'),r=a.stage.robot.root;a.camera.position.set(r.position.x,r.position.y+.75,42);a.camera.lookAt(r.position.x,r.position.y+.75,0);a.camera.zoom=4;a.camera.updateProjectionMatrix();a.render()});
  await page.screenshot({path:`${out}/${name}-detail.png`,clip:{x:430,y:170,width:420,height:350}});
  await page.evaluate(()=>{const a=window.__game.scene.keys.Game.children.getByName('neon-2.5d-world').getData('art');a.camera.position.set(16,9,42);a.camera.lookAt(16,9,0);a.camera.zoom=1;a.camera.updateProjectionMatrix();const p=a.camera.projectionMatrix.elements;p[8]=.22/16;p[9]=.3/9;p[12]=42*.22/16;p[13]=42*.3/9;a.camera.projectionMatrixInverse.copy(a.camera.projectionMatrix).invert();a.render()});
  pass(name+' cloth, direction, head spring and movement trail',{trail:result.trail,span:result.span,spring:result.spring});
 }
 const lifecycle=await page.evaluate(()=>{const s=window.__game.scene.keys.Game,a=s.children.getByName('neon-2.5d-world').getData('art'),w=s.world,r=a.stage.robot;
  const before=JSON.stringify([Array.from(a.beacon.positions),Array.from(a.beacon.ages),Array.from(r.cape.sim.positions),r.antenna.rotation.z]);
  for(let i=0;i<12;i++){a.stage.update(w,.7,false,0,true);a.beacon.update(0,w,r,a.preferences.read())}
  const paused=before===JSON.stringify([Array.from(a.beacon.positions),Array.from(a.beacon.ages),Array.from(r.cape.sim.positions),r.antenna.rotation.z]);
  for(let i=0;i<45;i++){w.t++;w.vx=0;w.vy=0;a.stage.update(w,.7+i/60,false,1/60,true);a.beacon.update(1/60,w,r,a.preferences.read())}const idle=a.beacon.count;
  a.preferences.state.reduceMotion=true;a.render();const reduced=a.beacon.count,source=a.beacon.corona.visible&&a.beacon.root.visible;
  a.preferences.state.reduceMotion=false;a.preferences.state.enhancedEffects=false;a.render();const off=!a.beacon.root.visible;
  a.preferences.state.enhancedEffects=true;w.reset();a.render();return{paused,idle,reduced,source,off,retry:a.beacon.count};
 });
 assert.ok(lifecycle.paused&&lifecycle.source&&lifecycle.off);assert.equal(lifecycle.idle,0);assert.equal(lifecycle.reduced,0);assert.equal(lifecycle.retry,0);pass('pause freezes; idle fades; reduced/off/retry remove old trails',lifecycle);
 assert.deepEqual(errors,[]);pass('no browser or shader errors');
}finally{await writeFile(out+'/report.json',JSON.stringify({checks,errors},null,2));await browser.close()}
