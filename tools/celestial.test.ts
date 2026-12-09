import test from 'node:test';import assert from 'node:assert/strict';
import {CelestialBackdrop} from '../src/render/celestial-backdrop';
import {stageArtProfile} from '../src/render/stage-art-profile';
import {LEVELS} from '../src/neon/levels';import {Level} from '../src/core/sim';
import {disposeUnique} from '../src/render/materials';import type {ArtPreferences} from '../src/render/presentation';
const options:ArtPreferences={enhancedEffects:true,quality:'high',reduceMotion:false,ambientMotion:true,flashes:false,shakeScale:0,hitStop:false};
test('celestial vistas are sparse authored scenery and keep the accepted opening stage quiet',()=>{
 const views=LEVELS.slice(0,30).map((m,i)=>stageArtProfile(i,new Level(m.def)));
 assert.equal(views[0].celestial,undefined);assert.equal(views.filter(p=>p.celestial).length,8);
 assert.equal(views[20].celestial?.kind,'ringed');assert.equal(views[23].celestial?.kind,'moon');
});
test('cosmic animation has a bounded rare lifecycle and respects pause, still, reduced and effects settings',()=>{
 for(const kind of ['ringed','moon'] as const){
  const c=new CelestialBackdrop({kind,x:12,y:11,radius:2.5,seed:211});let stars=0,meteors=0,last=false;
  const children=c.root.children.length;
  for(let i=0;i<1200;i++){
   c.update(.05,options);if(c.streak.visible&&!last){if(c.meteor.visible)meteors++;else stars++;}last=c.streak.visible;
   assert.equal(c.root.children.length,children);assert.ok(Number.isFinite(c.planet.material.uniforms.clock.value));
  }
  assert.equal(stars,2);assert.equal(meteors,1);
  const time=c.elapsed;c.update(0,options);assert.equal(c.elapsed,time);
  for(const quiet of [{reduceMotion:true},{ambientMotion:false}]){c.update(.05,{...options,...quiet});assert.equal(c.elapsed,time);assert.equal(c.streak.visible,false);assert.equal(c.meteor.visible,false);assert.equal(c.planet.visible,true);}
  c.update(.05,{...options,enhancedEffects:false});assert.equal(c.streak.visible,false);assert.equal(c.planet.visible,true);
  assert.ok(c.planet.renderOrder>c.stars.renderOrder);
  assert.ok(c.planet.material.uniforms.craters.value.every((v:any)=>Number.isFinite(v.x+v.y+v.z+v.w)&&v.w>0));
  disposeUnique(c.root);
 }
});
