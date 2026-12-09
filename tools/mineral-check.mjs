import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
const url=process.env.GAME_URL??'http://127.0.0.1:5190',out='artifacts/minerals';await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true}),errors=[],checks=[];
const pass=(name,data={})=>{checks.push({name,status:'PASS',...data});console.log('PASS '+name)};
try{
 const page=await browser.newPage({viewport:{width:1280,height:852},reducedMotion:'no-preference'});page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.addInitScript(()=>localStorage.setItem('neon-2.5d.preview.v1',JSON.stringify({unlocked:0,bestDeaths:{},bestTime:{},muted:true,lang:'ko'})));
 await page.goto(url+'/?stage=1');await page.waitForFunction(()=>window.__game?.scene.keys.Game?.children.getByName('neon-2.5d-world'),{},{timeout:60000});
 await page.evaluate(()=>window.__game.scene.keys.Game.state='paused');await page.screenshot({path:out+'/stage.png'});
 const geometry=await page.evaluate(async()=>{
  const {Box3,Vector3,Raycaster}=await import('/node_modules/.vite/deps/three.js');const s=window.__game.scene.keys.Game,a=s.children.getByName('neon-2.5d-world').getData('art'),g=a.cavern.minerals;
  a.scene.updateMatrixWorld(true);const sites=g.sites.map(site=>{
   const support=new Box3().setFromObject(site.support);
   const roots=site.roots.map(r=>{const d=site.definition.ceiling?-1:1,ray=new Raycaster(r.point.clone().add(new Vector3(0,d*.5,0)),new Vector3(0,-d,0));const hits=ray.intersectObject(r.socket,false);return {attached:hits.length>0&&Math.abs(hits[0].point.y-r.point.y)<.18,onMass:support.containsPoint(r.point),height:r.height,tilt:r.tilt,facets:r.facets};});
   let unsafe=0,opacity=[];site.art.traverse(o=>{if(o.isMesh){if(o.material.isMeshPhysicalMaterial)opacity.push(o.material.opacity);if(site.definition.front){const pos=o.geometry.getAttribute('position');for(let i=0;i<pos.count;i++){const v=new Vector3().fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld).project(a.camera),x=(v.x+1)*640,y=(1-v.y)*360;if(!(y>650||x<80||x>1220))unsafe++;}}}});
   return{front:!!site.definition.front,ceiling:!!site.definition.ceiling,roots,unsafe,opacity};
  });return{sites,watermark:s.children.list.some(o=>o.type==='Text'&&/네온 트릭스터|NEON TRICKSTER/i.test(o.text)),particles:g.particles.geometry.getAttribute('position').count};
 });
 assert.equal(geometry.watermark,false);assert.ok(geometry.sites.every(s=>s.roots.every(r=>r.attached&&r.onMass)));pass('watermark removed; every mineral root intersects a socket on a connected rock mass',geometry);
 assert.ok(geometry.sites.filter(s=>s.front).every(s=>s.unsafe===0));assert.ok(geometry.sites.filter(s=>s.ceiling).length>=2);assert.ok(geometry.sites.every(s=>s.opacity.every(a=>a>0&&a<1)));pass('foreground is translucent and stays outside the player, trap and exit corridor');
 const variants=await page.evaluate(()=>{const s=window.__game.scene.keys.Game,a=s.children.getByName('neon-2.5d-world').getData('art'),g=a.cavern.minerals,save=a.preferences.state;
  const before=g.particles.material.uniforms.clock.value;for(let i=0;i<5;i++)a.render();const paused=g.particles.material.uniforms.clock.value===before;
  g.update(.5,a.preferences.read());const moving=g.particles.material.uniforms.clock.value>before;
  save.artQuality='balanced';a.render();const balanced=g.particles.geometry.drawRange.count;
  save.reduceMotion=true;a.render();const still=g.particles.material.uniforms.clock.value;g.update(.5,a.preferences.read());const reduced=!g.particles.visible&&g.particles.material.uniforms.clock.value===still;
  save.reduceMotion=false;save.enhancedEffects=false;a.render();const off=!g.particles.visible&&!g.glows.visible&&g.sheen.uniforms.power.value===0;
  save.enhancedEffects=true;save.artQuality='high';a.render();return{paused,moving,balanced,reduced,off};
 });assert.ok(variants.paused&&variants.moving&&variants.reduced&&variants.off);assert.equal(variants.balanced,28);pass('bounded particles and glints respect pause, balanced, reduced-motion and effects-off',variants);
 await page.screenshot({path:out+'/final-stage.png'});
 await page.setViewportSize({width:844,height:390});await page.screenshot({path:out+'/compact.png'});
 assert.deepEqual(errors,[]);pass('no shader or browser errors');
}finally{await writeFile(out+'/report.json',JSON.stringify({checks,errors},null,2));await browser.close()}
