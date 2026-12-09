import {chromium} from 'playwright';import assert from 'node:assert/strict';import {mkdir,readFile,writeFile} from 'node:fs/promises';
const out='artifacts/next-ten',checks=[],errors=[],browser=await chromium.launch({headless:true});await mkdir(out,{recursive:true});
const tapes=JSON.parse(await readFile('tools/witnesses-11-20.json','utf8'));
try{
 const page=await browser.newPage({viewport:{width:1280,height:852},reducedMotion:'no-preference'});
 page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.addInitScript(()=>localStorage.setItem('neon-2.5d.preview.v1',JSON.stringify({unlocked:19,bestDeaths:{},bestTime:{},muted:true,lang:'ko',controlsIntroduced:true})));
 for(const stage of (process.env.CHECK_STAGES?process.env.CHECK_STAGES.split(',').map(Number):process.env.CHECK_STAGE?[Number(process.env.CHECK_STAGE)]:[11,12,13,14,15,16,17,18,19,20])){
  await page.goto(`http://127.0.0.1:5190/?stage=${stage}&art=chapter-two`);
  await page.waitForFunction(n=>{const s=window.__game?.scene.keys.Game;return s?.idx===n-1&&s.children.getByName('neon-2.5d-world')},stage,{timeout:60000});
  const initial=await page.evaluate(async()=>{
   const s=window.__game.scene.keys.Game,a=s.children.getByName('neon-2.5d-world').getData('art');s.state='paused';a.render();a.scene.updateMatrixWorld(true);
   const {Box3,Vector3}=await import('/node_modules/.vite/deps/three.js');let roots=0,unsupported=0;
   for(const site of a.cavern.minerals.sites){const support=new Box3().setFromObject(site.support);for(const r of site.roots)if(!support.containsPoint(r.point))roots++;
    if(!site.definition.front)continue;site.art.traverse(o=>{if(!o.isMesh)return;const pos=o.geometry.getAttribute('position');for(let j=0;j<pos.count;j++){const p=new Vector3().fromBufferAttribute(pos,j).applyMatrix4(o.matrixWorld).project(a.camera),x=(p.x+1)*640,y=(1-p.y)*360,c=Math.floor(x/40);if(y>=640&&y<720&&c>=0&&c<32&&s.lv.kind[17*32+c]!==1)unsupported++;}});
   }
   return{profile:a.profile.title,roots,unsupported,goalVisible:a.stage.exit.visible,glowVisible:a.exitRadiance.root.visible,backdropVisible:a.cavern.portal.visible,
    fakeFinish:s.lv.kdoors.length,tripArt:a.stage.tripDoors.length,back:s.lv.backDoors.length,backArt:a.stage.backDoors.length,fields:a.stage.controlFields.length,zones:s.lv.zones.length,
    cape:!!a.stage.robot.cape,transport:!!a.transport,oval:['left','right','jump'].every(k=>s.children.getByName('touch-'+k).input.hitArea.type===1)};
  });
  assert.equal(initial.roots,0);assert.equal(initial.unsupported,0);assert.equal(initial.fields,initial.zones);assert.equal(initial.tripArt,initial.fakeFinish);assert.equal(initial.backArt,initial.back);assert.ok(initial.cape&&initial.transport&&initial.oval);
  if(initial.fakeFinish)assert.ok(!initial.goalVisible&&!initial.glowVisible&&!initial.backdropVisible);
  await page.screenshot({path:`${out}/stage-${stage}.png`});
  assert.deepEqual(errors,[],'Startup shader/browser error in stage '+stage);
  // Replays are stepped in the real browser. Render native frames at each new source state.
  const tape=tapes[String(stage)];let offset=0,held=false;const observed={},actions=[];
  for(let guard=0;guard<20;guard++){
   const replay=await page.evaluate(async({tape,offset,held,observed})=>{
    const s=window.__game.scene.keys.Game,a=s.children.getByName('neon-2.5d-world').getData('art'),w=s.world,{replayInput}=await import('/src/core/stages/replay-input.ts'),{goalPose}=await import('/src/render/goal-pose.ts');
    let event='',mismatches=[];
    for(;offset<tape.length*5;offset++){
     const action=tape[Math.floor(offset/5)],f=offset%5,input=replayInput(action,f,held);held=input.jumpHeld;w.ev.length=0;w.step(input);
     const before=JSON.stringify([w.x,w.y,w.t,w.won,w.dead,w.runStage,w.runT,w.tripped,w.rev,[...w.hspike],[...w.fstate],[...w.fy],[...w.zt],[...w.revealed]]);
     a.stage.update(w,w.t/60,false,1/60,true,a.preferences.read());
     if(before!==JSON.stringify([w.x,w.y,w.t,w.won,w.dead,w.runStage,w.runT,w.tripped,w.rev,[...w.hspike],[...w.fstate],[...w.fy],[...w.zt],[...w.revealed]]))mismatches.push('world mutation');
     for(const cell of w.lv.qCells)if(a.stage.tiles.get(cell).visible!==(w.solid(cell%32,Math.floor(cell/32))&&!w.tomb[cell]))mismatches.push('q mismatch');
     const g=goalPose(w),door=a.stage.exit;
     if(Math.abs(door.position.x-g.x)>1e-6||Math.abs(door.position.y-g.y)>1e-6||door.visible!==g.visible)mismatches.push('goal mismatch');
     const candidates=[];
     if(w.runStage>0&&w.runT>=6&&w.runT<18)candidates.push('hop-'+w.runStage);
     if(w.rev)candidates.push('reverse');
     if(w.tripped>=0&&w.lv.kdoors.length)candidates.push('real-reveal');
     if(w.lv.qCells.some(c=>!w.solid(c%32,Math.floor(c/32))))candidates.push('collapse');
     if(w.revealed.some(t=>t>0))candidates.push('hidden-reveal');
     if(w.fstate.some(t=>t===1))candidates.push('fall');
     if(w.zt.some(t=>t>=24))candidates.push('projectile');
     event=candidates.find(k=>!observed[k])??'';
     if(event||w.dead||w.won){offset++;break;}
    }
    s.syncWorld(16);a.elapsed=w.t/60;a.render();
    return{event,offset,held,mismatches,tick:w.t,won:w.won,dead:w.dead,goal:{x:a.stage.exit.position.x,y:a.stage.exit.position.y},goalGlow:{x:a.exitRadiance.root.position.x,y:a.exitRadiance.root.position.y},backdrop:{x:a.cavern.portal.position.x,y:a.cavern.portal.position.y},hidden:s.lv.kdoors.length?a.stage.exit.visible:null,revBanner:s.revText?.text??''};
   },{tape,offset,held,observed});
   offset=replay.offset;held=replay.held;assert.deepEqual(replay.mismatches,[]);assert.equal(replay.dead,false);
   assert.equal(replay.goalGlow.x,replay.goal.x);assert.ok(Math.abs(replay.goalGlow.y-replay.goal.y-.55)<1e-6);assert.equal(replay.backdrop.x,replay.goal.x);
   if(replay.event){observed[replay.event]=true;actions.push({event:replay.event,tick:replay.tick});await page.screenshot({path:`${out}/action-${stage}-${replay.event}.png`});}
   if(replay.won){observed.won=true;break;}if(offset>=tape.length*5)throw Error('Incomplete tape '+stage);
  }
  assert.equal(observed.won,true,'stage '+stage);
  const arrival=await page.evaluate(()=>{const s=window.__game.scene.keys.Game,a=s.children.getByName('neon-2.5d-world').getData('art');a.exitRadiance.update(.45,a.preferences.read());a.render();return{cut:a.transport.uniforms.cut.value,goalVisible:a.stage.exit.visible}});
  assert.ok(arrival.cut>0&&arrival.goalVisible);await page.screenshot({path:`${out}/arrival-${stage}.png`});
  assert.deepEqual(errors,[],'Action shader/browser error in stage '+stage);
  const reset=await page.evaluate(()=>{const s=window.__game.scene.keys.Game,a=s.children.getByName('neon-2.5d-world').getData('art');s.world.reset();a.render();return{cut:a.transport.uniforms.cut.value,actor:a.stage.robot.root.visible,hiddenGoal:s.lv.kdoors.length?!a.stage.exit.visible&&!a.exitRadiance.root.visible&&!a.cavern.portal.visible:true,fx:a.stage.rockShatter.activeCount===0&&a.stage.flyingSpikes.every(o=>!o.projectile.visible&&!o.lane.visible)}});
  assert.ok(reset.cut===-1&&reset.actor&&reset.hiddenGoal&&reset.fx);checks.push({stage,initial,observed,actions,arrival,reset});console.log(`PASS ${stage}: ${initial.profile}, ${actions.length} actual action captures, arrival/reset`);
 }
 assert.deepEqual(errors,[]);
}finally{await writeFile(`${out}/${process.env.CHECK_STAGES?'targeted-':process.env.CHECK_STAGE?'stage-'+process.env.CHECK_STAGE+'-':''}report.json`,JSON.stringify({checks,errors},null,2));await browser.close();}
