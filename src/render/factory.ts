import * as T from 'three';
import { box, cylinder, torus, bolt, batchStatic, materials as m } from './materials';

export class Factory {
  root = new T.Group();
  private gears:T.Group[]=[];
  private dust:T.Points;
  constructor() {
    box(this.root,[48,25,1],[16,10,-5.5],m.dark,.1);
    for(let x=-4;x<40;x+=4) {
      box(this.root,[3.92,19,.15],[x,10,-4.9],m.steel,.05);
      box(this.root,[.14,22,.32],[x-2,10,-4.65],m.brass,.03);
      for(const y of [2,8,14,19])bolt(this.root,x-2,y,-4.45,2);
      box(this.root,[3.65,.09,.12],[x,3.2,-4.7],m.dark);
      box(this.root,[3.65,.09,.12],[x,16.8,-4.7],m.dark);
    }
    // Monumental winding mechanisms sit behind the collision plane.
    for(const [x,y,r] of [[22,10,4.6],[14.5,13,2.5],[29.7,13.7,2.4],[7.2,8.2,2.2]]) {
      const gear=new T.Group();gear.position.set(x,y,-4.15);this.root.add(gear);
      const disc=cylinder(gear,r,.22,[0,0,0],m.dark,64);disc.rotation.x=Math.PI/2;
      torus(gear,r*.91,.11,[0,0,.18],m.brass);
      torus(gear,r*.7,.035,[0,0,.2],m.brass);
      torus(gear,.48,.1,[0,0,.35],m.brass);
      const cap=cylinder(gear,.32,.35,[0,0,.3],m.steel);cap.rotation.x=Math.PI/2;
      for(let i=0;i<12;i++) {
        const a=i/12*Math.PI*2;
        const spoke=box(gear,[r*.68,.12,.12],[Math.cos(a)*r*.48,Math.sin(a)*r*.48,.22],m.brass);spoke.rotation.z=a;
        const tooth=box(gear,[.43,.45,.3],[Math.cos(a)*r,Math.sin(a)*r,0],m.steel);tooth.rotation.z=a;
        bolt(gear,Math.cos(a)*r*.8,Math.sin(a)*r*.8,.27,2);
      }
      this.gears.push(gear);
    }
    // Copper pipe runs, collars and ceramic wall insulators.
    for(const [x,top] of [[2,16],[5,19],[32,19],[35,16]]) {
      cylinder(this.root,.1,top,[x,top/2,-3.5],m.brass);
      for(let y=2;y<top;y+=3)cylinder(this.root,.15,.2,[x,y,-3.5],m.dark);
    }
    for(const y of [4.6,18]) {const pipe=cylinder(this.root,.1,42,[16,y,-3.5],m.brass);pipe.rotation.z=Math.PI/2;}
    for(const x of [4,12,21,29]) {
      // Chain and glowing practical lamp; no per-lamp shadow map.
      cylinder(this.root,.025,5,[x,18,-1.8],m.brass,8);
      const shade=new T.Mesh(new T.ConeGeometry(.7,.35,32,1,true),m.dark);shade.rotation.z=Math.PI;shade.position.set(x,15.4,-1.8);this.root.add(shade);
      cylinder(this.root,.35,.08,[x,15.15,-1.8],m.amber);
      const light=new T.PointLight(0xffc28a,14,14,2);light.position.set(x,14.9,-1.2);this.root.add(light);
      const curve=new T.CatmullRomCurve3([new T.Vector3(x-3,19,-2.6),new T.Vector3(x,17.5,-2.6),new T.Vector3(x+3,19,-2.6)]);
      this.root.add(new T.Mesh(new T.TubeGeometry(curve,32,.025,6,false),m.rubber));
    }
    // Long workbench beneath the game board, on the far side of its edge.
    box(this.root,[38,.5,4],[16,-.8,-.8],m.brass,.1);
    for(const x of [1,10,22,31]) {
      box(this.root,[.4,5,2],[x,-3,-.8],m.dark,.04);
      box(this.root,[.6,.35,2.4],[x,-5.2,-.8],m.brass,.04);
    }
    // Depth-only set dressing: stacked spools and small workshop containers.
    for(let i=0;i<10;i++) {
      const x=i*3.8-1,y=1+(i%3)*.13;
      cylinder(this.root,.45,.9,[x,y,-2.8],i%2?m.brass:m.steel);
      cylinder(this.root,.62,.13,[x,y+.48,-2.8],m.dark);
      cylinder(this.root,.62,.13,[x,y-.48,-2.8],m.dark);
    }
    for(const gear of this.gears){gear.removeFromParent();batchStatic(gear);}
    batchStatic(this.root);
    this.root.add(...this.gears);
    const data=new Float32Array(160*3);
    // Deterministic decor: no gameplay RNG is consumed.
    for(let i=0;i<160;i++){data[i*3]=((i*17.31)%40)-4;data[i*3+1]=(i*7.71)%20;data[i*3+2]=-1-(i*3.17)%4;}
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(data,3));
    this.dust=new T.Points(geo,new T.PointsMaterial({color:0xffdc9a,size:.035,transparent:true,opacity:.28,depthWrite:false}));this.root.add(this.dust);
  }
  update(time:number,reduced:boolean) {
    for(let i=0;i<this.gears.length;i++)this.gears[i].rotation.z=reduced?0:time*.018*(i%2?-1:1);
    this.dust.position.y=reduced?0:Math.sin(time*.13)*.22;
  }
}
