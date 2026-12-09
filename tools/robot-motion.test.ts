import test from 'node:test';
import assert from 'node:assert/strict';
import {RobotMotion} from '../src/render/robot-motion';
import {Level,World} from '../src/core/sim';
import {CHAMBERS} from '../src/game/chambers';
const neutral={left:false,right:false,jumpDown:false,jumpHeld:false};
test('visual jump has anticipation, stretch, landing compression and a settled recovery',()=>{
 const world=new World(new Level(CHAMBERS[0].def)),motion=new RobotMotion();
 let lowAir=1,highAir=1,lowLand=1,last=1,landed=false;
 for(let tick=0;tick<130;tick++){
  world.step({...neutral,jumpDown:tick===5,jumpHeld:tick>=5&&tick<25});
  const before=[world.x,world.y,world.vx,world.vy,world.t,world.onGround];
  const p=motion.sample(1/60,world,true);
  assert.deepEqual([world.x,world.y,world.vx,world.vy,world.t,world.onGround],before);
  assert.ok(p.scaleY>=.72&&p.scaleY<=1.2);assert.ok(Math.abs(p.scaleX*p.scaleX*p.scaleY-1)<1e-9);
  if(!world.onGround&&tick>5){lowAir=Math.min(lowAir,p.scaleY);highAir=Math.max(highAir,p.scaleY);}
  if(tick>20&&world.onGround){landed=true;lowLand=Math.min(lowLand,p.scaleY);}last=p.scaleY;
 }
 assert.ok(lowAir<.91);assert.ok(highAir>1.17);assert.ok(landed&&lowLand<.85);assert.equal(last,1);
});
test('visual pose freezes on zero delta and returns to neutral for disabled effects, win and retry',()=>{
 const m=new RobotMotion(),w={t:1,vx:200,vy:-650,onGround:false,dead:false,won:false};m.sample(.05,w,true);w.t++;
 const first=m.sample(0,w,true),second=m.sample(0,w,true);assert.deepEqual(first,second);
 assert.equal(m.sample(.016,w,false).scaleY,1);assert.equal(m.sample(.016,{...w,won:true},true).scaleY,1);
 assert.deepEqual(m.sample(0,{...w,t:0,vx:0,vy:0,onGround:true},true),{scaleX:1,scaleY:1,lean:0,head:0,tuck:0,arms:0});
});
