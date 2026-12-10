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

test('deferred capture cancels on stop and an old encoder cannot remove the next hook', async () => {
  const original = Object.fromEntries(['window','MediaRecorder','HTMLCanvasElement'].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));
  const listeners=new Set<()=>void>(), rates:number[]=[];
  const onRender=(callback:()=>void)=>{listeners.add(callback); return ()=>{listeners.delete(callback);};};
  const render=()=>[...listeners].forEach(callback=>callback());
  let failManual=false, requests=0, stops=0;
  class Canvas {
    captureStream(rate:number) {
      rates.push(rate);
      const track={stop(){stops++;},requestFrame(){if(failManual)throw Error('unsupported frame request'); requests++;}};
      return {getTracks:()=>[track],getVideoTracks:()=>[track]};
    }
  }
  class Recorder {
    static instances:Recorder[]=[];
    static isTypeSupported(){return true;}
    state='inactive'; mimeType='video/mp4';
    onstop?:()=>void;
    start(){Recorder.instances.push(this); this.state='recording';}
    stop(){this.state='inactive';}
    pause(){this.state='paused';}
    resume(){this.state='recording';}
  }
  Object.assign(globalThis,{window:{setTimeout:()=>1,clearTimeout:()=>{}},HTMLCanvasElement:Canvas,MediaRecorder:Recorder});
  try {
    const clip=new Clip(), canvas=new Canvas() as unknown as HTMLCanvasElement;
    clip.start(canvas,false,onRender);
    await clip.stop();
    render();
    assert.deepEqual(rates,[]);

    clip.start(canvas,false,onRender);
    clip.pause();
    render();
    assert.deepEqual(rates,[]);
    clip.resume();
    render();
    assert.deepEqual(rates,[0]);
    assert.equal(requests,1);
    assert.equal(listeners.size,1);

    const oldRecorder=Recorder.instances[0];
    clip.start(canvas,false,onRender);
    oldRecorder.onstop?.();
    assert.equal(listeners.size,1);
    failManual=true;
    render();
    assert.deepEqual(rates,[0,0,24]);
    assert.equal(listeners.size,0);
    const done=clip.stop();
    Recorder.instances[1].onstop?.();
    await done;
    assert.equal(stops,3);
  } finally {
    for(const [key,descriptor] of Object.entries(original)) {
      if(descriptor)Object.defineProperty(globalThis,key,descriptor);else Reflect.deleteProperty(globalThis,key);
    }
  }
});
