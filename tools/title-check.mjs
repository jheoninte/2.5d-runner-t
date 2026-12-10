import {chromium} from 'playwright';
import {mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true});
await mkdir('artifacts/title',{recursive:true});
try {
 for(const [name,width,height] of [['desktop',1280,720],['phone',844,390]]) {
  const page=await browser.newPage({viewport:{width,height},reducedMotion:name==='desktop'?'no-preference':'reduce'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(process.env.GAME_URL??'http://127.0.0.1:5190');
  await page.waitForFunction(()=>window.__game?.scene.keys.Title?.children.getByName('title-play'));
  assert.equal(await page.evaluate(()=>!!window.__game.scene.keys.Title.children.getByName('idle-robot')),false);
  const info=await page.evaluate(()=>{
    const scene=window.__game.scene.keys.Title;
    return {copyright:scene.children.getByName('title-copyright').text,buttons:['title-play','title-settings','title-records'].map(name=>{
      const b=scene.children.getByName(name);return {name,finite:b.list[0].commandBuffer.every(Number.isFinite)};
    })};
  });
  assert.equal(info.copyright,'Interest LLC. & COMINO Inc. All Rights Reserved.');
  assert.ok(info.buttons.every(b=>b.finite),'button graphics must contain finite path coordinates');
  await page.screenshot({path:`artifacts/title/${name}.png`});
  async function click(name){const point=await page.evaluate(name=>{const s=window.__game.scene.keys.Title,o=s.children.getByName(name),c=s.cameras.main,r=s.game.canvas.getBoundingClientRect(),p=c.matrix.transformPoint(o.x-c.scrollX,o.y-c.scrollY);return {x:r.x+p.x*r.width/s.scale.gameSize.width,y:r.y+p.y*r.height/s.scale.gameSize.height};},name);await page.mouse.click(point.x,point.y);}
  await click('title-settings');await page.getByRole('dialog').waitFor();await page.locator('[data-action="confirm-settings"]').click();
  await click('title-records');await page.getByRole('dialog').waitFor();await page.locator('[data-action="close-records"]').click();
  await click('title-play');await page.waitForFunction(()=>window.__game.scene.isActive('Menu'));
  const initial=await page.evaluate(()=>window.__game.scene.keys.Menu.children.getByName('idle-robot').frame.name);
  if (name==='desktop') {
    await page.waitForFunction(frame=>window.__game.scene.keys.Menu.children.getByName('idle-robot').frame.name!==frame,initial);
  } else {
    assert.equal(await page.evaluate(()=>window.__game.scene.keys.Menu.children.getByName('idle-robot').anims.isPlaying),false);
  }
  await page.screenshot({path:`artifacts/title/${name}-stage-select.png`});
  assert.deepEqual(errors,[]);await page.close();console.log(`PASS ${name}: supplied title, exact copyright, settings, records and play`);
 }
}finally {await browser.close();}
