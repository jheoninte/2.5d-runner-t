import {chromium} from 'playwright';
import {mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true});
await mkdir('artifacts/title',{recursive:true});
try {
 for(const [name,width,height,still] of [['desktop',1280,720,false],['phone',844,390,false],['small-reduced',736,414,true]]) {
  const page=await browser.newPage({viewport:{width,height},locale:'ko-KR',reducedMotion:still?'reduce':'no-preference',isMobile:name!=='desktop',hasTouch:name!=='desktop'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(process.env.GAME_URL??'http://127.0.0.1:5190');
  await page.waitForFunction(()=>window.__game?.scene.keys.Title?.children.getByName('title-play'));
  if (name==='phone') await page.evaluate(()=>{
    for(const [side,value] of Object.entries({left:48,right:42,bottom:18})) document.documentElement.style.setProperty('--safe-'+side,value+'px');
    window.dispatchEvent(new Event('resize'));
  });
  assert.equal(await page.evaluate(()=>!!window.__game.scene.keys.Title.children.getByName('idle-robot')),false);
  const info=await page.evaluate(()=>{
    const scene=window.__game.scene.keys.Title;
    const fit=scene.game.canvas.getBoundingClientRect().width/scene.scale.gameSize.width;
    return {copyright:scene.children.getByName('title-copyright').text,buttons:['title-play','title-settings','title-records'].map(name=>{
      const b=scene.children.getByName(name);return {name,finite:[b.x,b.y,b.width,b.height].every(Number.isFinite),hitHeight:b.height*b.scaleY*fit};
    }), frames:['title-cape','title-water'].map(name=>scene.children.getByName(name).frame.name),
    beacon:scene.children.getByName('title-beacon').alpha,logo:scene.children.getByName('title-logo-halo').alpha,
    play:scene.children.getByName('title-play').getByName('title-play-glow').alpha};
  });
  assert.equal(info.copyright,'Interest LLC. & COMINO Inc. All Rights Reserved.');
  assert.ok(info.buttons.every(b=>b.finite&&b.hitHeight>=43.5),'title buttons must retain 44px touch targets');
  if (still) {
    await page.waitForTimeout(350);
    assert.deepEqual(await page.evaluate(()=>['title-cape','title-water'].map(name=>window.__game.scene.keys.Title.children.getByName(name).frame.name)),info.frames);
  } else {
    await page.waitForFunction(initial=>{
      const s=window.__game.scene.keys.Title;
      return ['title-cape','title-water'].every((name,i)=>s.children.getByName(name).frame.name!==initial.frames[i])
        && s.children.getByName('title-beacon').alpha!==initial.beacon && s.children.getByName('title-logo-halo').alpha!==initial.logo
        && s.children.getByName('title-play').getByName('title-play-glow').alpha!==initial.play;
    },info);
  }
  await page.waitForFunction(()=>!window.__game.scene.keys.Title.cameras.main.fadeEffect.isRunning);
  await page.screenshot({path:`artifacts/title/${name}.png`});
  async function click(name){const point=await page.evaluate(name=>{const s=window.__game.scene.keys.Title,o=s.children.getByName(name),c=s.cameras.main,r=s.game.canvas.getBoundingClientRect(),p=c.matrix.transformPoint(o.x-c.scrollX,o.y-c.scrollY);return {x:r.x+p.x*r.width/s.scale.gameSize.width,y:r.y+p.y*r.height/s.scale.gameSize.height};},name);await page.mouse.click(point.x,point.y);}
  await click('title-settings');await page.getByRole('dialog').waitFor();await page.locator('[data-action="confirm-settings"]').click();
  await click('title-records');await page.getByRole('dialog').waitFor();await page.locator('[data-action="close-records"]').click();
  await click('title-play');await page.waitForFunction(()=>window.__game.scene.isActive('Menu'));
  const initial=await page.evaluate(()=>window.__game.scene.keys.Menu.children.getByName('idle-robot').frame.name);
  if (!still) {
    await page.waitForFunction(frame=>window.__game.scene.keys.Menu.children.getByName('idle-robot').frame.name!==frame,initial);
  } else {
    assert.equal(await page.evaluate(()=>window.__game.scene.keys.Menu.children.getByName('idle-robot').anims.isPlaying),false);
  }
  await page.screenshot({path:`artifacts/title/${name}-stage-select.png`});
  assert.deepEqual(errors,[]);await page.close();console.log(`PASS ${name}: supplied title, exact copyright, settings, records and play`);
 }
}finally {await browser.close();}
