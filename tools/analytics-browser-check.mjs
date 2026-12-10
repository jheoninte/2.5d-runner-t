import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser = await chromium.launch({headless:true});
try {
 const page=await browser.newPage({viewport:{width:844,height:390}});
 await page.addInitScript(()=>localStorage.setItem('trapzero.save.v1',JSON.stringify({muted:true,lang:'en',artQuality:'balanced',reduceMotion:true})));
 await page.goto((process.env.GAME_URL??'http://127.0.0.1:5190')+'/?stage=1&art=2d');
 await page.waitForFunction(()=>window.__game?.scene.isActive('Game'));
 const events=await page.evaluate(async()=>{
   const {clip}=await import('/src/neon/clip.ts');
   Object.defineProperty(clip,'supported',{get:()=>false});
   const scene=window.__game.scene.keys.Game;
   const output=[];scene.measurement.send=event=>output.push(event);
   scene.beginPlay();scene.deaths=3;scene.frames=180;
   scene.pause();await scene.replay();
   return output;
 });
 assert.equal(events[1].name,'level_end');
 assert.equal(events[1].parameters.deaths,3,'replay must close the outgoing attempt before resetting counters');
 assert.equal(events[1].parameters.duration_seconds,3);
 console.log('PASS actual scene pause/replay retains outgoing attempt metrics');
} finally {await browser.close();}
