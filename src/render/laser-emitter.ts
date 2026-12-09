import * as T from 'three';
import {type World} from '../core/sim';
import {box,materials as m} from './materials';
import {ART} from './presentation';
/** Beam core is exactly the existing8x32px danger rectangle; glow never owns collision. */
export class LaserEmitter{
 readonly root=new T.Group();
 readonly beam:T.Mesh;
 readonly warning:T.Group;
 readonly halo:T.Mesh<T.PlaneGeometry,T.ShaderMaterial>;
 readonly progress:T.Mesh;
 readonly guide:T.Mesh;
 readonly top=new T.Group();
 readonly bottom=new T.Group();
 readonly readyBars:T.Mesh[]=[];
 phaseState:'off'|'safe'|'warning'|'active'='off';
 safeRemaining=0;
 private statusInk=new T.MeshBasicMaterial({color:ART.laserStatus.off,toneMapped:false});
 constructor(){
  this.root.name='timed-laser-emitter';
  for(const [cap,y]of [[this.top,.45],[this.bottom,-.45]] as const){
   cap.position.y=y;this.root.add(cap);
   box(cap,[.48,.11,.56],[0,0,-.1],m.steel,.02);box(cap,[.22,.025,.16],[0,-Math.sign(y)*.063,.12],m.dark,.006);
   box(cap,[.055,.035,.025],[-.17,-Math.sign(y)*.045,.2],this.statusInk,.009);
   this.readyBars.push(box(cap,[.21,.022,.025],[.025,-Math.sign(y)*.045,.2],this.statusInk,.004));
  }
  this.beam=new T.Mesh(new T.PlaneGeometry(.2,.8),new T.ShaderMaterial({transparent:true,depthWrite:false,toneMapped:false,
   vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'varying vec2 vUv;void main(){float x=abs(vUv.x-.5)*2.;vec3 c=mix(vec3(1.15,.17,.34),vec3(1.65,.88,1.05),exp(-x*x*12.));gl_FragColor=vec4(c,1.);}'
  }));this.beam.position.z=.16;this.root.add(this.beam);
  this.halo=new T.Mesh(new T.PlaneGeometry(.62,1.02),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,
   vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'varying vec2 vUv;void main(){float x=(vUv.x-.5)*2.,y=abs(vUv.y-.5)*2.;float a=exp(-x*x*12.)*(1.-smoothstep(.65,1.,y))*.11;gl_FragColor=vec4(.95,.18,.37,a);}'
  }));this.halo.position.z=.14;this.root.add(this.halo);
  this.warning=new T.Group();this.root.add(this.warning);
  for(const x of [-.2,.2]){box(this.warning,[.025,.76,.025],[x,0,.13],m.amber,.004);for(const y of [-.38,.38])box(this.warning,[.1,.025,.025],[x*.85,y,.13],m.amber,.004);}
  this.progress=box(this.warning,[.025,.68,.025],[0,0,.13],m.amber,.003);
  this.guide=new T.Mesh(new T.PlaneGeometry(.025,.8),new T.ShaderMaterial({transparent:true,depthWrite:false,toneMapped:false,
   vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'varying vec2 vUv;void main(){float dash=1.-smoothstep(.48,.57,fract(vUv.y*6.));gl_FragColor=vec4(.28,.43,.48,dash*.32);}'
  }));this.guide.position.z=.13;this.root.add(this.guide);
 }
 setColumnEnds(top:boolean,bottom:boolean){this.top.visible=top;this.bottom.visible=bottom;}
 update(w:World,index:number,enhanced:boolean){
  const active=w.laserActiveAt(index),phase=w.laserPhaseAt(index),safe=w.laserSafeAt(index),warn=w.laserWarningAt(index);
  this.beam.visible=active;this.halo.visible=active&&enhanced;
  this.warning.visible=!active&&w.laserEnabledAt(index)&&phase>=safe-warn;
  const state=!w.laserEnabledAt(index)?'off':active?'active':this.warning.visible?'warning':'safe';
  if(state!==this.phaseState){this.phaseState=state;this.statusInk.color.setHex(ART.laserStatus[state]);}
  this.guide.visible=state==='safe';
  this.safeRemaining=state==='safe'?Math.max(0,1-phase/Math.max(1,safe-warn)):0;
  this.readyBars.forEach(b=>{b.visible=state==='safe';b.scale.x=Math.max(.02,this.safeRemaining);});
  const progress=Math.max(0,Math.min(1,(phase-safe+warn)/warn));
  this.progress.scale.y=Math.max(.025,progress);this.progress.position.y=(1-progress)*.34;
 }
}
