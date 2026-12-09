import {chromium} from 'playwright';import assert from 'node:assert/strict';import {mkdir,readFile,writeFile} from 'node:fs/promises';
const browser=await chromium.launch({headless:true}),out='artifacts/ten-stages',errors=[],checks=[];await mkdir(out,{recursive:true});const tapes=JSON.parse(await readFile('tools/witnesses-01-10.json','utf8'));
try{
 const page=await browser.newPage({viewport:{width:1280,height:852},reducedMotion:'no-preference'});page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.addInitScript(()=>localStorage.setItem('neon-2.5d.preview.v1',JSON.stringify({unlocked:9,bestDeaths:{},bestTime:{},muted:true,lang:'ko',controlsIntroduced:true})));
 for(const stage of [2,3,4,5,6,7,8,9,10,1]){
  await page.goto(`http://127.0.0.1:5190/?stage=${stage}`);await page.waitForFunction(n=>{const s=window.__game?.scene.keys.Game;return s?.idx===n-1&&s.children.getByName('neon-2.5d-world')},stage,{timeout:60000});
  const initial=await page.evaluate(()=>{const s=window.__game.scene.keys.Game,a=s.children.getByName('neon-2.5d-world').getData('art');s.state='paused';a.render();return {profile:a.profile.title,sites:a.profile.sites.length,hidden:s.lv.hiddenCells.length,ghost:s.lv.kind.filter(k=>k===3).length,fallers:s.lv.fallers.length,spikes:s.lv.hspikes.length,flying:s.lv.zspikes.length,fakes:s.lv.fakes.length,hasCape:!!a.stage.robot.cape,transport:!!a.transport,oval:['left','right','jump'].every(k=>s.children.getByName('touch-'+k).input.hitArea.type===1)}});
  assert.ok(initial.hasCape&&initial.transport&&initial.oval);await page.screenshot({path:`${out}/stage-${String(stage).padStart(2,'0')}.png`});
  const scenery=await page.evaluate(async()=>{
   const {Vector3,Box3}=await import('/node_modules/.vite/deps/three.js');const s=window.__game.scene.keys.Game,a=s.children.getByName('neon-2.5d-world').getData('art');a.scene.updateMatrixWorld(true);let unsupported=0,roots=0;
   for(const site of a.cavern.minerals.sites){const support=new Box3().setFromObject(site.support);for(const r of site.roots)if(!support.containsPoint(r.point))roots++;
    if(!site.definition.front)continue;site.art.traverse(o=>{if(!o.isMesh)return;const pos=o.geometry.getAttribute('position');for(let j=0;j<pos.count;j++){const p=new Vector3().fromBufferAttribute(pos,j).applyMatrix4(o.matrixWorld).project(a.camera);const x=(p.x+1)*640,y=(1-p.y)*360,c=Math.floor(x/40);if(y>=640&&y<720&&c>=0&&c<32&&s.lv.kind[17*32+c]!==1)unsupported++;}});
   }return{unsupported,roots};
  });assert.equal(scenery.unsupported,0);assert.equal(scenery.roots,0);
  const replay=await page.evaluate(async({tape})=>{const {replayInput}=await import('/src/core/stages/replay-input.ts');const s=window.__game.scene.keys.Game,a=s.children.getByName('neon-2.5d-world').getData('art'),w=s.world;w.reset();a.render();let held=false,observed={hidden:false,falling:false,flying:false,warning:false,crumble:false};let mismatches=[];
   for(const action of tape){for(let f=0;f<5;f++){const inp=replayInput(action,f,held);held=inp.jumpHeld;w.ev.length=0;w.step(inp);const before=JSON.stringify([w.x,w.y,w.vx,w.vy,w.t,w.dead,w.won,Array.from(w.hspike),Array.from(w.fy),Array.from(w.zt)]);a.stage.update(w,w.t/60,false,1/60,true);
    if(before!==JSON.stringify([w.x,w.y,w.vx,w.vy,w.t,w.dead,w.won,Array.from(w.hspike),Array.from(w.fy),Array.from(w.zt)]))mismatches.push('world mutation');
    for(const [cell,tile]of a.stage.tiles){const k=w.lv.kind[cell],row=Math.floor(cell/32),col=cell%32;
     if(k===3&&!tile.visible&&!w.tomb[cell])mismatches.push('ghost missing');
     if(k===4){const mats=a.stage.opacity.get(tile);if(mats?.some(m=>Math.abs(m.opacity-(w.revealed[cell]?1:.06))>1e-6))mismatches.push('hidden alpha');if(w.revealed[cell])observed.hidden=true;}
     if(k===6){const j=w.lv.fallerAt[cell];if(tile.visible!==(w.fstate[j]!==2)||Math.abs(tile.position.y-(18-row-.5-w.fy[j]/40))>1e-5)mismatches.push('falling mismatch');if(w.fstate[j]===1)observed.falling=true;}
     if([2,7].includes(k)&&tile.visible!==(w.solid(col,row)&&!w.tomb[cell]))mismatches.push('floor mismatch');if(k===2&&w.crumble[cell]>=0)observed.crumble=true;
    }
    a.stage.hiddenSpikes.forEach((o,j)=>{const t=w.hspike[j];if(o.userData.arm!==t||Math.abs(o.scale.y-(t<0?.12:.2+.8*Math.min(1,t/14)))>1e-6)mismatches.push('pop spike mismatch')});
    a.stage.flyingSpikes.forEach((o,j)=>{const t=w.zt[j];if(o.lane.visible!==(t>=0&&t<24)||o.projectile.visible!==(t>=24))mismatches.push('flying timing');if(t>=0&&t<24)observed.warning=true;if(t>=24)observed.flying=true;});
    if(w.dead||w.won)break;}if(w.dead||w.won)break;}
   a.elapsed=w.t/60;a.render();a.exitRadiance.update(.45,a.preferences.read());a.render();return {won:w.won,dead:w.dead,tick:w.t,observed,mismatches,cut:a.transport.uniforms.cut.value};
  },{tape:tapes[String(stage)]});
  assert.equal(replay.won,true);assert.equal(replay.dead,false);assert.deepEqual(replay.mismatches,[]);assert.ok(replay.cut>0);await page.screenshot({path:`${out}/arrival-${String(stage).padStart(2,'0')}.png`});
  const reset=await page.evaluate(()=>{const s=window.__game.scene.keys.Game,a=s.children.getByName('neon-2.5d-world').getData('art');s.world.reset();a.render();return{visible:a.stage.robot.root.visible,cut:a.transport.uniforms.cut.value,fall:a.stage.fallIndicators.size,fx:a.stage.flyingSpikes.every(o=>!o.projectile.visible&&!o.lane.visible),hs:a.stage.hiddenSpikes.every(o=>o.userData.arm===-1)}});assert.ok(reset.visible&&reset.cut===-1&&reset.fx&&reset.hs);
  checks.push({stage,status:'PASS',initial,scenery,replay,reset});console.log('PASS stage '+stage+': '+initial.profile+', source replay '+replay.tick+' ticks, dynamic art/arrival/reset');
 }
 assert.deepEqual(errors,[]);
}finally{await writeFile(out+'/report.json',JSON.stringify({checks,errors},null,2));await browser.close()}
