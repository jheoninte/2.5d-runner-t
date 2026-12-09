import './ui/style.css';
import { Session, RULES } from './game/session';
import { Controls } from './game/input';
import { Interface } from './ui/interface';
import { GameRenderer } from './render/renderer';

const session=new Session();
// A shareable preview link opens directly into the converted first stage.
if(new URLSearchParams(location.search).get('stage')==='1')session.start(0);
let controls:Controls;
let accumulator=0;
const changed=()=>{controls?.clear();accumulator=0;};
const ui=new Interface(document.querySelector('#interface')!,session,changed);
controls=new Controls(code=>{
  if(code==='Escape'){if(session.phase==='play')session.pause();else if(session.phase==='paused')session.resume();changed();ui.update();}
  if(code==='KeyR'&&['play','dead'].includes(session.phase)){session.retry();changed();ui.update();}
});
try {
  const view=new GameRenderer(document.querySelector('#world')!);
  let previous=performance.now();let visualTime=0;
  const frame=(now:number)=>{
    const dt=Math.min((now-previous)/1000,RULES.fixedStep*RULES.maxCatchUp);previous=now;
    if(session.phase==='play'){
      accumulator+=dt;
      while(accumulator>=RULES.fixedStep&&session.phase==='play'){session.tick(controls.read());accumulator-=RULES.fixedStep;}
    }else{
      accumulator=0;
      if(session.phase==='dead'){session.deathWait+=dt;if(session.deathWait>=RULES.retryDelay){session.retry();changed();}}
    }
    if(session.phase==='title'||session.phase==='play')visualTime+=dt;
    ui.update();view.draw(session,visualTime);
    requestAnimationFrame(frame);
  };
  window.addEventListener('blur',()=>{session.pause();changed();ui.update();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){session.pause();changed();ui.update();}previous=performance.now();});
  document.querySelector('#world')!.addEventListener('webglcontextlost',e=>{e.preventDefault();session.pause();changed();showFatal('The graphics device was interrupted. Reload this page to restore the workshop.');});
  if(import.meta.env.DEV || import.meta.env.VITE_TEST_HOOKS==='true'){
    Object.assign(window,{__afterlight:{session,view,controls,step:(n:number,input={left:false,right:false,jumpDown:false,jumpHeld:false})=>{for(let i=0;i<n;i++)session.tick(input);ui.update();}}});
  }
  ui.update();requestAnimationFrame(frame);
}catch(error){console.error(error);showFatal('The workshop needs WebGL 2 graphics. Please enable hardware acceleration or try a recent desktop browser.');}
function showFatal(message:string){const el=document.querySelector<HTMLElement>('#fatal')!;el.textContent=message;el.hidden=false;}
