import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
const browser=await chromium.launch({headless:true}),errors=[];
try{
 const page=await browser.newPage({viewport:{width:1280,height:852}});page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.goto('http://127.0.0.1:5190/?stage=8');await page.waitForFunction(()=>window.__game?.scene.keys.Game?.children.getByName('neon-2.5d-world'),{},{timeout:60000});
 const checks=await page.evaluate(()=>{
  const s=window.__game.scene.keys.Game,a=s.children.getByName('neon-2.5d-world').getData('art'),w=s.world;s.state='paused';w.reset();w.x=600;const frames=[];
  // Explicit lifecycle probe: hold player above hazard lane to observe multiple complete cycles.
  for(let t=0;t<=400;t++){
   w.y=100;w.vy=0;w.step({left:false,right:false,jumpDown:false,jumpHeld:false});
   if([24,40,179,180,203,204,220,360,384,400].includes(t)){
    s.syncWorld(16);a.elapsed=w.t/60;a.render();const art=a.stage.flyingSpikes[0],before=JSON.stringify([w.zt[0],art.afterglow.length]);a.render();
    frames.push({t,phase:w.zt[0],warning:art.lane.visible,head:art.projectile.visible,trail:art.afterglow.root.visible,length:art.afterglow.length,paused:before===JSON.stringify([w.zt[0],art.afterglow.length]),finite:[...art.afterglow.particles.geometry.getAttribute('position').array].every(Number.isFinite)});
   }
  }
  return frames;
 });
 for(const c of checks){assert.equal(c.phase,c.t%180);assert.equal(c.warning,c.phase<24);assert.equal(c.head,c.phase>=24);assert.equal(c.trail,c.phase>24);assert.ok(c.paused&&c.finite);}
 assert.deepEqual(errors,[]);await writeFile('artifacts/challenges/repeat-browser-report.json',JSON.stringify({probe:'injected safe vertical position, authentic repeated source clock',checks,errors},null,2));console.log('PASS three arrow cycles: warning/head/afterglow reset and pause, zero browser/shader errors');
}finally{await browser.close();}
