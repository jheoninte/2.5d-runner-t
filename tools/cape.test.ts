import test from 'node:test';
import assert from 'node:assert/strict';
import {CapeSim,CLOTH} from '../src/render/cape-sim';
const input={vx:0,vy:0,face:1,onGround:true,t:1};
test('cloth stays pinned, finite and behind the body during running, jumping and turns',()=>{
 const cape=new CapeSim(),buffer=cape.positions,seam=buffer.slice(0,CLOTH.columns*3);
 for(let t=1;t<=3600;t++){
  const phase=t%90,face=t%120<60?1:-1;
  const w=Object.freeze({...input,t,face,vx:face*320,vy:phase<40?-650+phase*30:0,onGround:phase>=40});
  cape.update(1/60,w,true);
  assert.equal(cape.positions,buffer);assert.deepEqual(buffer.slice(0,seam.length),seam);
  for(let i=0;i<buffer.length;i+=3){
   assert.ok(Number.isFinite(buffer[i]+buffer[i+1]+buffer[i+2]));
   assert.ok(Math.hypot(buffer[i],buffer[i+1],buffer[i+2])<1.25);
   if(i>=CLOTH.columns*3)assert.ok(buffer[i+2]<=CLOTH.minBack+1e-6);
   if(w.onGround)assert.ok(buffer[i+1]>=-.620001);
  }
 }
});
test('cloth freezes on pause, rests when disabled and resets on retry',()=>{
 const cape=new CapeSim();cape.update(.05,input,true);const moving=cape.positions.slice();
 cape.update(0,{...input,t:2,vx:320},true);assert.deepEqual(cape.positions,moving);
 cape.update(.016,{...input,t:3},false);const rest=cape.positions.slice();
 cape.update(.05,{...input,t:4,vx:320},false);assert.deepEqual(cape.positions,rest);
 cape.update(.05,{...input,t:5},true);cape.update(0,{...input,t:0},true);
 assert.deepEqual(cape.positions,new CapeSim().positions);
});
test('fixed cloth substeps agree at 60 and 120 Hz for constant input',()=>{
 const a=new CapeSim(),b=new CapeSim();
 for(let i=0;i<120;i++)a.update(1/60,{...input,t:i+1,vx:200},true);
 for(let i=0;i<240;i++)b.update(1/120,{...input,t:i+1,vx:200},true);
 for(let i=0;i<a.positions.length;i++)assert.ok(Math.abs(a.positions[i]-b.positions[i])<1e-5);
});
