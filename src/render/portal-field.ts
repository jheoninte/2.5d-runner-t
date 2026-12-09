import * as T from 'three';
import {EV,ROWS,TILE,type World} from '../core/sim';
import {ART,type ArtPreferences} from './presentation';
import {box,torus,bolt,materials as m} from './materials';
const P=ART.portals;
type Endpoint={root:T.Group;iris:T.Mesh<T.PlaneGeometry,T.ShaderMaterial>;pulse:T.Mesh<T.TorusGeometry,T.MeshBasicMaterial>;tick:number;};
const vertex='varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';

/** Source portal endpoints, pair identities and cooldown only. No teleport decision or delayed input. */
export class PortalField{
 readonly root=new T.Group();
 readonly endpoints:Endpoint[]=[];
 private lastTick=0;
 constructor(w:World){
  this.root.name='paired-transit-portals';
  w.lv.portals.forEach(p=>{
   const root=new T.Group();root.name=`portal-${p.pair}-${p.id}`;root.position.set(p.col+.5,ROWS-p.row-1,-.1);this.root.add(root);
   const color=P.colors[p.pair],rim=new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.55,metalness:.4,roughness:.3});
   box(root,[1.12,.1,.85],[0,-.04,-.17],m.steel,.03);
   torus(root,.53,.075,[0,.53,-.08],m.steel);torus(root,.45,.017,[0,.53,.04],rim);
   // Opaque recessed lens masks bright far scenery, keeping pair colours readable.
   const lens=new T.Mesh(new T.CircleGeometry(.42,48),new T.MeshBasicMaterial({color:0x071323,fog:false}));lens.position.set(0,.53,.015);root.add(lens);
   for(let i=0;i<8;i++){const a=i/8*Math.PI*2;const stud=box(root,[.09,.14,.18],[Math.cos(a)*.52,.53+Math.sin(a)*.52,-.02],m.brass,.02);stud.rotation.z=a-Math.PI/2;}
   for(const x of [-.4,.4])bolt(root,x,.04,.28);
   // One or two fixed ticks identify the pair even with all optional motion/effects off.
   for(let i=0;i<=p.pair;i++)box(root,[.035,.1,.03],[(i-p.pair/2)*.09,1.13,.025],rim,.005);
   const iris=new T.Mesh(new T.PlaneGeometry(1.16,1.16),new T.ShaderMaterial({transparent:true,depthWrite:false,toneMapped:false,
    uniforms:{clock:{value:0},tint:{value:new T.Color(color)},ready:{value:1},motion:{value:1}},vertexShader:vertex,
    fragmentShader:`varying vec2 vUv;uniform float clock;uniform vec3 tint;uniform float ready;uniform float motion;
    void main(){vec2 p=(vUv-.5)*2.;float r=length(p),a=atan(p.y,p.x);float inside=1.-smoothstep(.65,.85,r);float rim=exp(-pow((r-.77)*32.,2.));
     float turn=.5+.5*cos(a*3.-clock*${P.swirlRate.toFixed(3)}+r*11.);float spiral=pow(turn,6.)*smoothstep(.06,.35,r)*inside;
     float haze=exp(-r*r*6.)*.13;float alpha=(haze+spiral*${P.swirlOpacity.toFixed(3)}*motion+rim*${P.rimOpacity.toFixed(3)})*(.36+.64*ready);
     gl_FragColor=vec4(tint*(.65+rim*.6),alpha);}`
   }));iris.position.set(0,.53,.07);root.add(iris);
   const pulse=new T.Mesh(new T.TorusGeometry(.46,.016,6,64),new T.MeshBasicMaterial({color,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));pulse.position.set(0,.53,.12);pulse.visible=false;root.add(pulse);
   this.endpoints.push({root,iris,pulse,tick:-1000});
  });
 }
 event(code:number,cell:number,w:World){
  if(code!==EV.TELEPORT||w.cool<=0)return;
  const target=w.lv.portals.find(p=>p.row*32+p.col===cell);if(!target)return;
  w.lv.portals.forEach((p,i)=>{if(p.pair===target.pair)this.endpoints[i].tick=w.t;});
 }
 update(w:World,options:ArtPreferences){
  if(w.t<this.lastTick)this.endpoints.forEach(e=>e.tick=-1000);
  if(w.t!==this.lastTick)for(let i=0;i<w.ev.length;i+=2)this.event(w.ev[i],w.ev[i+1],w);
  this.lastTick=w.t;
  this.endpoints.forEach(e=>{
   if(!options.enhancedEffects||options.reduceMotion)e.tick=-1000;
   const moving=options.ambientMotion&&!options.reduceMotion;
   e.iris.material.uniforms.clock.value=moving?w.t/60:0;
   e.iris.material.uniforms.ready.value=w.cool>0?.25:1;
   e.iris.material.uniforms.motion.value=options.enhancedEffects&&moving?1:0;
   const age=(w.t-e.tick)/60,t=Math.max(0,Math.min(1,age/P.pulseLife));
   e.pulse.visible=options.enhancedEffects&&!options.reduceMotion&&age>=0&&age<P.pulseLife;
   e.pulse.scale.setScalar(1+t*P.pulseRadius);e.pulse.material.opacity=(1-t)**2*.5;
  });
 }
}
