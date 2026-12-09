import * as T from 'three';
import {ROWS,TILE,PW,PH,type Zone,type World} from '../core/sim';

/** The original reversed-controls zone, with quiet amber brackets and paired arrows. */
export class ControlField {
 readonly root=new T.Group();
 readonly veil:T.Mesh<T.PlaneGeometry,T.ShaderMaterial>;
 private symbols:T.Group[]=[];
 private ink=new T.MeshBasicMaterial({color:0xffcb8f,transparent:true,opacity:.2,depthWrite:false});
 constructor(readonly zone:Zone){
  const width=zone.c1-zone.c0+1,height=zone.r1-zone.r0+1;
  const gravity=zone.type==='g';if(gravity)this.ink.color.setHex(0x87c5f1);
  this.root.name=gravity?'gravity-field':'reverse-control-field';this.root.position.set(zone.c0,ROWS-zone.r1-1,-.12);
  const material=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{size:{value:new T.Vector2(width,height)},fieldStrength:{value:0},tint:{value:new T.Color(gravity?0x80b9ed:0xe67326)}},
   vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 vUv;uniform vec2 size;uniform float fieldStrength;uniform vec3 tint;void main(){vec2 p=vUv*size;float edge=min(p.x,size.x-p.x);float bracket=(1.-smoothstep(.015,.06,edge))*(.35+.65*step(.27,fract(p.y*.8)));float haze=(1.-smoothstep(0.,.7,edge))*.025;float a=bracket*(.16+fieldStrength*.12)+haze;gl_FragColor=vec4(tint,a);}`});
  this.veil=new T.Mesh(new T.PlaneGeometry(width,height),material);this.veil.position.set(width/2,height/2,0);this.root.add(this.veil);
  const arrow=new T.Shape();arrow.moveTo(-.3,.06);arrow.lineTo(.1,.06);arrow.lineTo(.1,.16);arrow.lineTo(.3,0);arrow.lineTo(.1,-.16);arrow.lineTo(.1,-.06);arrow.lineTo(-.3,-.06);arrow.closePath();
  const geometry=new T.ShapeGeometry(arrow);
  for(let x=1.15;x<width-.6;x+=3.5)for(let y=.9;y<height-.5;y+=2.8){
   const pair=new T.Group();pair.position.set(x,y,.015);
   const top=new T.Mesh(geometry,this.ink);top.position.y=.12;
   const bottom=new T.Mesh(geometry,this.ink);bottom.position.y=-.12;bottom.rotation.z=Math.PI;
   if(gravity){pair.rotation.z=Math.PI/2;bottom.rotation.z=0;bottom.position.x=-.16;top.position.x=.16;top.position.y=bottom.position.y=0;}
   pair.add(top,bottom);this.symbols.push(pair);this.root.add(pair);
  }
 }
 update(w:World,goal:{x:number;y:number}){
  const z=this.zone,c=(w.x+PW/2)/TILE,r=(w.y+PH/2)/TILE,inside=c>=z.c0&&c<z.c1+1&&r>=z.r0&&r<z.r1+1;
  this.veil.material.uniforms.fieldStrength.value=inside?1:0;this.ink.opacity=inside?.26:.15;
  // Symbols cannot obscure any door, including deliberately deceptive ones.
  const doors=[{x:goal.x,y:goal.y},...w.lv.fakes.map(d=>({x:d.x/40+.5,y:ROWS-d.y/40-1})),...w.lv.kdoors.map(d=>({x:d.x/40+.5,y:ROWS-d.y/40-1}))];
  for(const p of this.symbols){const x=this.root.position.x+p.position.x,y=this.root.position.y+p.position.y;p.visible=!doors.some(d=>Math.abs(x-d.x)<2&&y>d.y-.5&&y<d.y+2);}
  this.root.visible=true;
 }
}
