import * as T from 'three';
import {COLS,ROWS,TILE,EV,KIND,type World} from '../core/sim';
import {ART,type ArtPreferences} from './presentation';
import {box,cylinder,torus,materials as m} from './materials';

import {ceilingWalkFace} from './art-surfaces';

const D=ART.devices;
type Spring={root:T.Group;plate:T.Group;coil:T.Mesh;tick:number};
type Belt={root:T.Group;arrows:T.Group;tread:T.Mesh<T.PlaneGeometry,T.ShaderMaterial>;direction:number};
class Helix extends T.Curve<T.Vector3>{
 constructor(){super();}
 getPoint(t:number,target=new T.Vector3()){const a=t*Math.PI*7;return target.set(Math.cos(a)*.16,(t-.5)*.48,Math.sin(a)*.16);}
}

/** Existing B / < / > source cells. Animation never moves the collision surface. */
export class StageDevices{
 readonly root=new T.Group();
 readonly springs=new Map<number,Spring>();
 readonly belts=new Map<number,Belt>();
 private lastTick=0;
 private springInk=new T.MeshStandardMaterial({color:D.springColor,emissive:D.springColor,emissiveIntensity:.7,metalness:.45,roughness:.3});
 private beltInk=new T.MeshStandardMaterial({color:D.beltColor,emissive:D.beltColor,emissiveIntensity:.4,metalness:.25,roughness:.45});
 constructor(w:World){
  this.root.name='spring-and-conveyor-devices';
  const coilGeometry=new T.TubeGeometry(new Helix(),72,.025,7,false);
  const arrow=new T.Shape();arrow.moveTo(-.12,-.075);arrow.lineTo(-.035,-.075);arrow.lineTo(.12,0);arrow.lineTo(-.035,.075);arrow.lineTo(-.12,.075);arrow.lineTo(.035,0);arrow.closePath();
  const arrowGeometry=new T.ShapeGeometry(arrow);
  for(let cell=0;cell<w.lv.kind.length;cell++){
   const kind=w.lv.kind[cell];if(kind!==KIND.SPRING&&kind!==KIND.BELT)continue;
   const root=new T.Group();root.position.set(cell%COLS+.5,ROWS-Math.floor(cell/COLS),0);this.root.add(root);
   if(ceilingWalkFace(w.lv,cell)){root.scale.y=-1;root.position.y-=1;}
   if(kind===KIND.SPRING){
    root.name='spring-'+cell;
    box(root,[.94,.64,.12],[0,-.38,.09],m.dark,.05);
    const coil=new T.Mesh(coilGeometry,this.springInk);coil.position.set(0,-.35,.24);root.add(coil);
    for(const x of [-.32,.32]){cylinder(root,.04,.46,[x,-.34,.22],m.brass,10);cylinder(root,.075,.13,[x,-.51,.22],m.steel,10);}
    box(root,[.8,.075,.44],[0,-.61,.15],m.steel,.018);
    const plate=new T.Group();root.add(plate);
    box(plate,[.99,.075,1.75],[0,-.046,-.72],m.floorTop,.016);
    box(plate,[.85,.025,.025],[0,-.05,.185],this.springInk,.005);
    const upward=new T.Group();upward.rotation.z=Math.PI/2;upward.position.set(0,-.3,.44);root.add(upward);
    for(const x of [-.11,.11]){const mark=new T.Mesh(arrowGeometry,this.springInk);mark.position.x=x;mark.scale.setScalar(.7);upward.add(mark);}
    this.springs.set(cell,{root,plate,coil,tick:-1000});
   }else{
    root.name='conveyor-'+cell;
    box(root,[.94,.29,.12],[0,-.2,.09],m.rubber,.045);
    for(const x of [-.4,.4]){const wheel=cylinder(root,.1,.12,[x,-.2,.18],m.brass,12);wheel.rotation.x=Math.PI/2;torus(root,.065,.014,[x,-.2,.25],m.steel);}
    const tread=new T.Mesh(new T.PlaneGeometry(.94,1.6),new T.ShaderMaterial({
     uniforms:{clock:{value:0},direction:{value:w.lv.belt[cell]}},
     vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
     fragmentShader:`varying vec2 vUv;uniform float clock;uniform float direction;
      void main(){float rib=step(.77,fract(vUv.x*5.-clock*direction*${D.beltRate.toFixed(2)}));float edge=step(.42,abs(vUv.y-.5));vec3 c=mix(vec3(.14,.17,.2),vec3(.5,.39,.25),rib*.6);c=mix(c,vec3(.67,.49,.27),edge*.75);gl_FragColor=vec4(c,1.);}`
    }));tread.rotation.x=-Math.PI/2;tread.position.set(0,.003,-.8);root.add(tread);
    const arrows=new T.Group();arrows.position.set(0,-.2,.25);root.add(arrows);
    for(const x of [-.25,0,.25]){const mark=new T.Mesh(arrowGeometry,this.beltInk);mark.position.x=x;arrows.add(mark);}
    this.belts.set(cell,{root,arrows,tread,direction:w.lv.belt[cell]});
   }
  }
  // These geometries are unused in rooms that contain only one family.
  if(!this.springs.size){coilGeometry.dispose();this.springInk.dispose();}
  if(!this.belts.size)this.beltInk.dispose();
  if(!this.springs.size&&!this.belts.size)arrowGeometry.dispose();
 }
 event(code:number,data:number,w:World){if(code===EV.SPRING){const spring=this.springs.get(data);if(spring)spring.tick=w.t;}}
 update(w:World,options:ArtPreferences){
  if(w.t<this.lastTick)for(const s of this.springs.values())s.tick=-1000;
  if(w.t!==this.lastTick)for(let i=0;i<w.ev.length;i+=2)this.event(w.ev[i],w.ev[i+1],w);
  this.lastTick=w.t;
  for(const s of this.springs.values()){
   const age=(w.t-s.tick)/60,u=age>=0&&age<D.springLife?age/D.springLife:1;
   const compression=options.enhancedEffects&&!options.reduceMotion?Math.sin(Math.PI*u)*(1-u)*D.springCompression:0;
   s.plate.position.y=-compression;s.coil.scale.y=1-compression*2;
   s.coil.position.y=-.35-compression*.45;
  }
  for(const [cell,b]of this.belts){
   const binding=w.lv.stage.bindingAt[cell];
   b.direction=binding>=0&&w.stage.belts[binding]?w.stage.belts[binding]:w.lv.belt[cell];
   b.arrows.scale.x=b.direction;b.tread.material.uniforms.direction.value=b.direction;
   b.tread.material.uniforms.clock.value=options.ambientMotion&&!options.reduceMotion?w.t/60:0;
  }
 }
}
