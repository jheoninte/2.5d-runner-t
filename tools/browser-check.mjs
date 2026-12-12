import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
const url=process.env.GAME_URL??'http://127.0.0.1:5192';
const out='artifacts/browser';await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,...(process.platform==='darwin'?{args:['--use-angle=metal','--enable-gpu']}: {})});
const errors=[],report=[];
const check=(name,details={})=>{report.push({name,status:'PASS',...details});console.log(`PASS ${name}`);};
const attach=page=>{page.on('pageerror',e=>errors.push(e.stack??e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});page.on('crash',()=>errors.push('page crashed'));};
async function clickObject(page,scene,name){
  const point=await page.evaluate(({scene,name})=>{
    const s=window.__game.scene.keys[scene],o=name==='panel-menu'?s.panel?.list.find(o=>o.type==='Container'&&o.list?.some(t=>t.type==='Text'&&t.text==='메뉴')):s.children.getByName(name);if(!o)throw Error('Missing '+name);
    const cam=scene==='Game'?s.cameras.cameras.find(c=>c.name==='hud-camera'):s.cameras.main;
    const r=s.game.canvas.getBoundingClientRect(),v=cam.matrix.transformPoint(o.x-cam.scrollX,o.y-cam.scrollY);
    return {x:r.x+v.x*r.width/s.scale.gameSize.width,y:r.y+v.y*r.height/s.scale.gameSize.height};
  },{scene,name});await page.mouse.click(point.x,point.y);
}
try{
  const page=await browser.newPage({viewport:{width:1280,height:852},reducedMotion:'reduce'});attach(page);
  await page.addInitScript(()=>{
    localStorage.setItem('trapzero.save.v1',JSON.stringify({unlocked:0,bestDeaths:{},bestTime:{},muted:true,lang:'ko'}));
    window.__captureRequests=0;
    const capture=HTMLCanvasElement.prototype.captureStream;
    if(capture)HTMLCanvasElement.prototype.captureStream=function(...args){window.__captureRequests++;return capture.apply(this,args);};
  });
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__game?.scene.isActive('Title'),{},{timeout:60000});
  await page.waitForFunction(()=>!!window.__game.scene.keys.Title.children.getByName('title-play'));
  await clickObject(page,'Title','title-play');
  await page.waitForFunction(()=>window.__game?.scene.isActive('Menu'),{},{timeout:60000});
  const menu=await page.evaluate(()=>{const s=window.__game.scene.keys.Menu;return{cards:s.cards.length,first:s.cards[0].name,positions:s.cards.map(c=>[c.x,c.y]),settings:!!s.children.getByName('home-settings'),language:!!s.children.getByName('home-language'),shop:!!s.children.getByName('home-remove-ads'),label:s.pageLabel.text};});
  assert.equal(menu.cards,20);assert.equal(new Set(menu.positions.map(p=>p[0])).size,5);assert.equal(new Set(menu.positions.map(p=>p[1])).size,4);assert.equal(menu.settings,true);assert.equal(menu.language,true);assert.equal(menu.shop,false);assert.match(menu.label,/150/);
  await page.screenshot({path:`${out}/neon-menu.png`});check('5x4 stage menu with pagination, language and settings',menu);
  await clickObject(page,'Menu','home-settings');
  await page.getByRole('dialog').waitFor();assert.equal(await page.locator('[data-setting="sound"]').count(),1);assert.equal(await page.locator('[data-setting="vibration"]').count(),1);
  await page.locator('[data-setting="enhanced-effects"]').click();
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('trapzero.save.v1')).enhancedEffects),false);
  await page.locator('[data-setting="enhanced-effects"]').click();
  await page.locator('[data-setting="art-quality"]').click();
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('trapzero.save.v1')).artQuality),'balanced');
  await page.locator('[data-setting="art-quality"]').click();
  await page.screenshot({path:out+'/neon-settings.png'});await page.locator('[data-action="confirm-settings"]').click();check('original settings dialog retains sound, vibration, scenery and language');
  await clickObject(page,'Menu','level-card-1');
  await page.waitForFunction(()=>window.__game?.scene.isActive('Game')&&window.__game.scene.keys.Game.children.getByName('neon-2.5d-world'),{},{timeout:60000});
  const renderCadence=await page.evaluate(async()=>{
    const source=performance.getEntriesByType('resource').find(entry=>new URL(entry.name).pathname==='/src/neon/platform.ts');
    const {platform}=await import(source?.name??'/src/neon/platform.ts');
    const s=window.__game.scene.keys.Game,art=s.children.getByName('neon-2.5d-world').getData('art');
    const original={phase:s.state,appActive:platform.appActive,limited:platform.thermalLimited,now:performance.now,render:art.render,last:art.lastDrawAt,lastPhase:art.lastDrawPhase};
    const sample=(limited,phase,appActive=true)=>{
      const before=s.world.t;
      s.state=phase;platform.thermalLimited=limited;platform.appActive=appActive;art.lastDrawAt=-Infinity;
      let calls=0,now=0;
      performance.now=()=>now;art.render=()=>{calls++;};
      for(let i=0;i<60;i++){now=(i+1)*1000/60;art.draw();}
      if(s.world.t!==before)throw Error('Render throttling changed the world clock');
      return calls;
    };
    try{return {normal:sample(false,'ready'),hot:sample(true,'ready'),paused:sample(true,'paused'),inactive:sample(false,'ready',false),recovered:sample(false,'ready')};}
    finally{s.state=original.phase;platform.appActive=original.appActive;platform.thermalLimited=original.limited;performance.now=original.now;art.render=original.render;art.lastDrawAt=original.last;art.lastDrawPhase=original.lastPhase;}
  });assert.deepEqual(renderCadence,{normal:60,hot:30,paused:12,inactive:0,recovered:60});check('thermal render cadence recovers without changing the simulation clock',renderCadence);
  const hud=await page.evaluate(()=>{const s=window.__game.scene.keys.Game;return{canvas:[s.scale.gameSize.width,s.scale.gameSize.height],title:s.children.getByName('hud-level-title').text,pause:!!s.children.getByName('hud-pause'),sound:!!s.children.getByName('hud-sound'),menu:!!s.children.getByName('hud-menu'),deck:['left','right','jump'].map(k=>{const o=s.children.getByName('touch-'+k);return{x:o.x,y:o.y,w:o.width,h:o.height}}),ads:s.children.list.some(o=>/remove-ads|rewarded-ad/.test(o.name)),art:!!s.children.getByName('neon-2.5d-world'),surround:s.children.getByName('cavern-surround').visible,hasDeck:!!s.children.getByName('touch-deck')};});
  assert.deepEqual(hud.canvas,[1280,852]);assert.deepEqual(hud.deck,[{x:0,y:720,w:256,h:132},{x:256,y:720,w:256,h:132},{x:896,y:720,w:384,h:132}]);assert.ok(hud.pause&&hud.sound&&hud.menu&&hud.art&&hud.surround&&!hud.hasDeck&&!hud.ads);
  await page.screenshot({path:`${out}/neon-stage-01.png`});check('full stage and HUD icons with touch controls over the rear scenery',hud);
  const start=await page.evaluate(()=>window.__game.scene.keys.Game.world.x);
  await page.keyboard.down('ArrowRight');await page.waitForFunction(x=>window.__game.scene.keys.Game.world.x>x+10,start,{timeout:30000});await page.keyboard.up('ArrowRight');
  assert.ok(await page.evaluate(()=>window.__game.scene.keys.Game.world.x)>start);check('original keyboard movement starts and drives the game');
  await page.keyboard.down('Space');await page.waitForFunction(()=>!window.__game.scene.keys.Game.world.onGround,{},{timeout:30000});await page.keyboard.up('Space');
  assert.equal(await page.evaluate(()=>window.__game.scene.keys.Game.world.onGround),false);check('original jump input reaches the shared simulation');
  await page.keyboard.press('Escape');await page.waitForFunction(()=>window.__game.scene.keys.Game.state==='paused');
  const tick=await page.evaluate(()=>window.__game.scene.keys.Game.world.t);await page.waitForTimeout(140);assert.equal(await page.evaluate(()=>window.__game.scene.keys.Game.world.t),tick);
  await page.screenshot({path:`${out}/neon-pause.png`});check('original pause panel freezes simulation');
  await page.keyboard.press('Escape');await page.waitForFunction(()=>window.__game.scene.keys.Game.state==='ready');
  await page.keyboard.press('r');await page.waitForFunction(()=>window.__game.scene.keys.Game.state==='play');check('original resume and instant retry controls work');
  const witness=JSON.parse(await readFile('tools/witnesses.json','utf8'))['original-01'];
  const won=await page.evaluate(async tape=>{
    const s=window.__game.scene.keys.Game;s.world.reset();s.frames=0;s.state='paused';
    const {replayInput}=await import('/src/core/stages/replay-input.ts');let held=false;
    for(const a of tape){for(let f=0;f<5;f++){const i=replayInput(a,f,held);held=i.jumpHeld;s.world.step(i);s.frames++;if(s.world.dead||s.world.won)break;}if(s.world.dead||s.world.won)break;}
    s.state='play';if(s.world.won)s.onWin();return{won:s.world.won,dead:s.world.dead,state:s.state};
  },witness);assert.ok(won.won&&!won.dead);await page.waitForFunction(()=>!!window.__game.scene.keys.Game.panel,{},{timeout:90000}).catch(async error=>{console.log('CLEAR DIAGNOSTIC',await page.evaluate(()=>{const s=window.__game.scene.keys.Game;return {state:s.state,alive:s.alive,epoch:s.effectEpoch,timers:s.runTimers.size,clock:s.time.now,scale:s.time.timeScale,paused:s.time.paused,events:s.time._active.map(e=>({delay:e.delay,elapsed:e.elapsed,paused:e.paused}))};}));throw error;});
  const capture=await page.evaluate(()=>{const s=window.__game.scene.keys.Game;return {streams:window.__captureRequests,labels:s.panel.list.flatMap(o=>o.list??[]).filter(o=>o.type==='Text').map(o=>o.text)};});
  assert.equal(capture.streams,0);assert.deepEqual(capture.labels,['다음 레벨','다시 하기','메뉴']);
  await page.screenshot({path:`${out}/neon-clear.png`});check('clean first-stage witness reaches clear panel without recording',capture);
  await clickObject(page,'Game','panel-menu');await page.waitForFunction(()=>window.__game.scene.isActive('Menu'));check('original HUD menu button returns to stage selection');
  await page.close();
  const mobile=await browser.newContext({viewport:{width:844,height:390},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  await mobile.addInitScript(()=>localStorage.setItem('trapzero.save.v1',JSON.stringify({unlocked:0,bestDeaths:{},bestTime:{},muted:true,lang:'ko'})));
  const touch=await mobile.newPage();attach(touch);await touch.goto(url+'/?stage=1',{waitUntil:'domcontentloaded'});await touch.waitForFunction(()=>window.__game?.scene.isActive('Game')&&window.__game.scene.keys.Game.children.getByName('neon-2.5d-world'),{},{timeout:60000});
  for (const [width,height,left,right,bottom] of [[736,414,0,0,0],[932,430,59,48,21],[844,390,48,42,18]]) {
    await touch.setViewportSize({width,height});
    await touch.evaluate(({left,right,bottom})=>{
      for (const [side,value] of Object.entries({left,right,bottom})) document.documentElement.style.setProperty(`--safe-${side}`,`${value}px`);
      window.dispatchEvent(new Event('resize'));
    },{left,right,bottom});
    const geometry=await touch.evaluate(()=>{
      const s=window.__game.scene.keys.Game,r=s.game.canvas.getBoundingClientRect(),hud=s.cameras.getCamera('hud-camera'),world=s.cameras.main;
      const scale=r.width/hud.width;
      const zone=s.children.getByName('touch-jump');
      const toX=x=>r.left+(x-hud.scrollX)*scale, toY=y=>r.top+(y-hud.scrollY)*scale;
      return {world:[world.x,world.y,world.width,world.height], canvas:[hud.width,hud.height], css:[r.left,r.top,r.width,r.height],
        extendedWorld:s.children.getByName('neon-2.5d-world')?.displayHeight,
        menu:toX(s.children.getByName('hud-menu').x), jumpRight:toX(zone.x+zone.width),
        jumpBottom:toY(zone.y+zone.height), targetHeight:zone.height*scale};
    });
    assert.deepEqual(geometry.world,[0,0,...geometry.canvas]);assert.equal(geometry.canvas[0],1280);assert.equal(geometry.extendedWorld,760);
    assert.ok(geometry.css.every((value,i)=>Math.abs(value-[0,0,width,height][i])<=1),JSON.stringify(geometry));
    assert.ok(geometry.menu>left&&geometry.jumpRight<=width-right&&geometry.jumpBottom<=height-bottom&&geometry.targetHeight>=44,JSON.stringify(geometry));
    await touch.screenshot({path:`${out}/neon-mobile-${width}x${height}.png`});
    check('full-width room and safe-area touch targets at '+width+'x'+height,geometry);
  }
  const points=await touch.evaluate(()=>{const s=window.__game.scene.keys.Game,r=s.game.canvas.getBoundingClientRect(),c=s.cameras.getCamera('hud-camera');
    const at=(flag,id)=>{const z=s.children.getByName('touch-'+flag);return {x:r.x+(z.x+z.width/2-c.scrollX)*r.width/c.width,y:r.y+(z.y+z.height/2-c.scrollY)*r.height/c.height,id};};
    return {right:at('right',1),jump:at('jump',2)};});
  const cdp=await mobile.newCDPSession(touch);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[points.right,points.jump]});await touch.waitForFunction(()=>{const w=window.__game.scene.keys.Game.world;return w.x>90&&w.y<600},{},{timeout:30000});
  const moving=await touch.evaluate(()=>{const s=window.__game.scene.keys.Game;return{x:s.world.x,y:s.world.y,held:s.touch}});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  assert.ok(moving.x>87&&moving.y<605&&moving.held.right&&moving.held.jump);await touch.screenshot({path:`${out}/neon-touch-landscape.png`});check('original touch zones support simultaneous movement and jump',moving);
  const projection=await touch.evaluate(()=>{
    const s=window.__game.scene.keys.Game,c=s.cameras.main,original=s.cameraTarget.y,state=s.state;
    s.state='paused';s.cameraTarget.y=638;s.events.emit('prerender');const floor=c.scrollY;
    s.cameraTarget.y=75;s.events.emit('prerender');const ceiling=c.scrollY;
    s.cameraTarget.y=original;s.state=state;s.events.emit('prerender');
    return {floor,ceiling};
  });assert.ok(projection.floor-projection.ceiling>100,JSON.stringify(projection));check('narrow vertical view pans up for upper hazards',projection);
  await touch.setViewportSize({width:390,height:844});assert.equal(await touch.locator('#rotate').isVisible(),true);await touch.screenshot({path:`${out}/neon-portrait.png`});check('original portrait rotation guidance retained');
  await touch.setViewportSize({width:844,height:390});await touch.waitForFunction(()=>window.__game.scene.keys.Game.mobileFrame?.width===1280);assert.equal(await touch.locator('#rotate').isVisible(),false);check('landscape restores the full-width framing');
  await mobile.close();assert.deepEqual(errors,[]);check('no browser console errors, uncaught exceptions or crashes');
}catch(e){report.push({name:'browser verification',status:'FAIL',error:String(e)});throw e;}
finally{await writeFile(`${out}/neon-report.json`,JSON.stringify({url,report,errors},null,2));await browser.close();}
