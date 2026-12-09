import * as T from 'three';
import {COLS,ROWS,DISAP_PERIOD,DISAP_VISIBLE,type World} from '../core/sim';
import {box} from './materials';

/** Recessed timing hardware, separate from the actual disappearing collision tile. */
export class PhasePlatforms {
 readonly root=new T.Group();
 readonly cells=new Map<number,{root:T.Group;meter:T.Mesh;ink:T.MeshBasicMaterial}>();
 constructor(w:World){
  this.root.name='phase-platform-timing';
  for(const cell of w.lv.disapCells){
   const root=new T.Group();root.position.set(cell%COLS+.5,ROWS-Math.floor(cell/COLS)-.5,-.025);this.root.add(root);
   const metal=new T.MeshStandardMaterial({color:0x334960,metalness:.6,roughness:.45});
   const ink=new T.MeshBasicMaterial({color:0x8cceec,transparent:true,opacity:.7,depthWrite:false});
   // Small side sockets stay below the walk plane; no ghost horizontal floor when absent.
   for(const x of [-.47,.47]){box(root,[.07,.27,.18],[x,-.15,0],metal,.018);box(root,[.025,.15,.02],[x,-.15,.1],ink,.005);}
   const meter=box(root,[.68,.035,.02],[0,-.32,.105],ink,.006);
   this.cells.set(cell,{root,meter,ink});
  }
 }
 update(w:World){
  for(const [cell,p]of this.cells){
   const phase=(w.t+w.lv.disapPhase[cell])%DISAP_PERIOD,solid=w.solid(cell%COLS,Math.floor(cell/COLS));
   const remaining=phase<DISAP_VISIBLE?(DISAP_VISIBLE-phase)/DISAP_VISIBLE:(DISAP_PERIOD-phase)/(DISAP_PERIOD-DISAP_VISIBLE);
   p.meter.scale.x=Math.max(.015,remaining);p.meter.position.x=-(1-p.meter.scale.x)*.34;
   p.ink.color.setHex(solid?(phase>=DISAP_VISIBLE-24?0xffbf83:0x8cceec):0x536b85);
   p.ink.opacity=solid?.85:.3;p.meter.visible=solid;
  }
 }
}
