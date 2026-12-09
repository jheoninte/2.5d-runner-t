import {ROWS,TILE,RUN_FRAMES,type World} from '../core/sim';

/** Same displayed hop as the original scene; no collision or progression ownership. */
export function goalPose(w:World){
 const lv=w.lv,st=w.runStage;
 const from=st<=1?lv.exit:lv.runDest[st-2],to=st===0?lv.exit:lv.runDest[st-1];
 const p=lv.runDest.length&&st>0?Math.min(1,w.runT/RUN_FRAMES):0,ease=1-(1-p)**2;
 const start=from??lv.exit,end=to??lv.exit;
 return {x:(start.x+(end.x-start.x)*ease)/TILE+.5,
  y:ROWS-(start.y+(end.y-start.y)*ease+TILE-Math.sin(p*Math.PI)*90)/TILE,
  moving:!!lv.runDest.length&&st>0&&w.runT<RUN_FRAMES,progress:p,
  visible:!lv.kdoors.length||w.tripped>=0};
}
