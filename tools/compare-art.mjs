import {chromium} from 'playwright';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
const url=process.env.GAME_URL??'http://127.0.0.1:5192';
const out='artifacts/visual-review';await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true});const errors=[],captures=[];
try{
 const page=await browser.newPage({viewport:{width:1280,height:852}});
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.addInitScript(()=>localStorage.setItem('neon-2.5d.preview.v1',JSON.stringify({unlocked:0,bestDeaths:{},bestTime:{},muted:true,lang:'ko'})));
 await page.goto(url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.__game?.scene.isActive('Menu'),{},{timeout:60000});
 await page.screenshot({path:out+'/html-menu.png'});captures.push('html-menu.png');
 await page.goto(url+'/?stage=1',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.__game?.scene.keys.Game?.children.getByName('neon-2.5d-world'),{},{timeout:60000});
 await page.screenshot({path:out+'/html-stage.png'});captures.push('html-stage.png');
 await page.evaluate(()=>{const s=window.__game.scene.keys.Game;s.state='paused';s.world.reset();const a=s.children.getByName('neon-2.5d-world').getData('art');for(let t=0;t<10;t++){s.world.step({left:false,right:true,jumpDown:t===0,jumpHeld:true});for(let i=0;i<s.world.ev.length;i+=2)s.events.emit('sim-feedback',s.world.ev[i],s.world.ev[i+1],s.world);a.feedback.update(1/60,a.preferences.read());a.render();}});
 await page.screenshot({path:out+'/html-jump.png'});captures.push('html-jump.png');
 const witness=JSON.parse(await readFile('tools/witnesses.json','utf8'))['original-01'];
 const result=await page.evaluate(async tape=>{const s=window.__game.scene.keys.Game,a=s.children.getByName('neon-2.5d-world').getData('art');const {replayInput}=await import('/src/core/stages/replay-input.ts');s.world.reset();a.feedback.clear();let held=false;for(const action of tape){for(let f=0;f<5;f++){const input=replayInput(action,f,held);held=input.jumpHeld;s.world.step(input);for(let i=0;i<s.world.ev.length;i+=2)s.events.emit('sim-feedback',s.world.ev[i],s.world.ev[i+1],s.world);a.feedback.update(1/60,a.preferences.read());a.render();if(s.world.dead||s.world.won)break;}if(s.world.dead||s.world.won)break;}a.render();return{won:s.world.won,tick:s.world.t};},witness);
 if(!result.won||result.tick!==214)throw Error('Source arrival witness failed');
 await page.screenshot({path:out+'/html-arrival.png'});captures.push('html-arrival.png');
 if(errors.length)throw Error(errors.join('\n'));
 await writeFile(out+'/html-captures.json',JSON.stringify({url,captures,errors,result},null,2));
 console.log('PASS Playwright: menu / stage / jump / source arrival, no console errors');
}finally{await browser.close()}
