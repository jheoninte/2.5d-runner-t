import test from 'node:test';
import assert from 'node:assert/strict';
import { Clip } from '../src/neon/clip';

test('an encoder that never emits stop cannot indefinitely block a win panel', async () => {
  const timers = new Map<number,()=>void>(); let next = 0; let stopped = false;
  const original = Object.fromEntries(['window','MediaRecorder','HTMLCanvasElement'].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));
  const track = {stop(){stopped=true;}};
  class Canvas {captureStream(){return {getTracks:()=>[track]};}}
  class Recorder {static isTypeSupported(){return true;} state='inactive'; mimeType='video/webm';start(){this.state='recording';} stop(){this.state='inactive';}}
  Object.assign(globalThis,{window:{setTimeout(fn:()=>void){timers.set(++next,fn);return next;},clearTimeout(id:number){timers.delete(id);}},HTMLCanvasElement:Canvas,MediaRecorder:Recorder});
  try {
    const clip = new Clip(); clip.start(new Canvas() as unknown as HTMLCanvasElement);
    let settled = false; const done=clip.stop().then(()=>{settled=true;});
    for(const callback of [...timers.values()])callback();
    await Promise.resolve();await Promise.resolve();
    assert.equal(settled,true,'recording completion must have a bounded fallback');
    await done;assert.equal(stopped,true);
  } finally {
    for(const [key,descriptor] of Object.entries(original)) {
      if(descriptor)Object.defineProperty(globalThis,key,descriptor);else Reflect.deleteProperty(globalThis,key);
    }
  }
});
