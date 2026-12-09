import {chromium} from 'playwright';import {readFile} from 'node:fs/promises';
const browser=await chromium.launch({headless:true});
try{
 const page=await browser.newPage({viewport:{width:1280,height:852}});
 await page.addInitScript(()=>localStorage.setItem('neon-2.5d.preview.v1',JSON.stringify({unlocked:29,bestDeaths:{},bestTime:{},muted:true,lang:'ko',controlsIntroduced:true})));
 const tapes=JSON.parse(await readFile('artifacts/chapter-five/before-witnesses.json','utf8'));
 for(const stage of [41,46,50]){
  await page.goto(`http://127.0.0.1:5190/?stage=${stage}`);await page.waitForFunction(n=>window.__game?.scene.keys.Game?.idx===n-1,stage);
  await page.evaluate(()=>{const s=window.__game.scene.keys.Game;s.state='paused';s.hintText.setAlpha(0)});
  await page.screenshot({path:`artifacts/chapter-five/before-${stage}.png`});
  if(!tapes[stage])continue;
  await page.evaluate(async({tape})=>{const s=window.__game.scene.keys.Game,w=s.world,{replayInput}=await import('/src/core/stages/replay-input.ts');let held=false;for(let n=0;n<24;n++)for(let f=0;f<5;f++){const i=replayInput(tape[n],f,held);held=i.jumpHeld;w.step(i);}s.syncWorld(16);},{tape:tapes[stage]});
  await page.screenshot({path:`artifacts/chapter-five/before-action-${stage}.png`});console.log('Captured baseline '+stage);
 }
}finally{await browser.close();}
