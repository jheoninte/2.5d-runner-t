import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
const browser=await chromium.launch({headless:true}),errors=[],checks=[];
try{
 const page=await browser.newPage({viewport:{width:1280,height:852},reducedMotion:'no-preference'});
 page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.goto((process.env.GAME_URL??'http://127.0.0.1:5192')+'/?stage=1');
 await page.waitForFunction(()=>window.__game?.scene.keys.Game?.children.getByName('neon-2.5d-world'),{},{timeout:60000});
 await page.evaluate(()=>window.__game.scene.keys.Game.state='paused');
 for(const [name,vx,vy,ground,face]of [['idle',0,0,true,1],['run',320,0,true,1],['jump',320,-500,false,1],['fall',320,500,false,1],['turn',-320,0,true,-1]]){
  const result=await page.evaluate(({vx,vy,ground,face})=>{
   const s=window.__game.scene.keys.Game,a=s.children.getByName('neon-2.5d-world').getData('art'),r=a.stage.robot;
   s.world.reset();s.world.x=240;if(!ground)s.world.y-=100;s.world.vx=vx;s.world.vy=vy;s.world.face=face;s.world.onGround=ground;
   for(let i=0;i<24;i++){s.world.t++;a.stage.update(s.world,i/60,false,1/60,true)}a.render();
   return {positions:Array.from(r.cape.sim.positions),visible:r.cape.mesh.visible};
  },{vx,vy,ground,face});
  assert.ok(result.visible&&result.positions.every(Number.isFinite));checks.push({name,status:'PASS'});
  await page.screenshot({path:`artifacts/browser/cape-${name}.png`});
  if(name==='idle')await page.screenshot({path:'artifacts/browser/cape-character.png',clip:{x:205,y:565,width:110,height:85}});
 }
 const freezes=await page.evaluate(()=>{const s=window.__game.scene.keys.Game,a=s.children.getByName('neon-2.5d-world').getData('art'),p=a.stage.robot.cape.sim.positions;
  a.preferences.state.reduceMotion=true;a.render();const before=Array.from(p);a.render();return before.every((v,i)=>v===p[i]);});
 assert.ok(freezes);checks.push({name:'reduced motion holds cloth still',status:'PASS'});
 assert.deepEqual(errors,[]);checks.push({name:'no browser or shader errors',status:'PASS'});console.log(checks);
}finally{await writeFile('artifacts/browser/cape-report.json',JSON.stringify({checks,errors},null,2));await browser.close()}
