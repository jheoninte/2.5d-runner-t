import * as T from 'three';
import {ART,type ArtPreferences} from './presentation';
import type {World} from '../core/sim';
import type {Robot} from './robot';

const B=ART.beacon;
const vertex=`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;

/** A short world-space light ribbon. It follows the actual rig tip, never a guessed head offset. */
export class HeadBeacon {
  readonly root=new T.Group();
  readonly positions=new Float32Array(B.points*3);
  readonly ages=new Float32Array(B.points);
  readonly corona:T.Mesh<T.PlaneGeometry,T.ShaderMaterial>;
  readonly ribbon:T.Mesh<T.BufferGeometry,T.ShaderMaterial>;
  private vertices=new Float32Array(B.points*2*3);
  private uv=new Float32Array(B.points*2*2);
  private alpha=new Float32Array(B.points*2);
  private tip=new T.Vector3();
  private lastTip=new T.Vector3();
  private light=new T.PointLight(0x6bd9ff,B.lightIntensity,B.lightRange,2);
  private clock=0;private tick=-1;private initialized=false;
  count=0;
  constructor(){
    const geometry=new T.BufferGeometry(),indices:number[]=[];
    for(let i=0;i<B.points;i++){
      this.uv.set([i/(B.points-1),0,i/(B.points-1),1],i*4);
      if(i+1<B.points)indices.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);
    }
    geometry.setAttribute('position',new T.BufferAttribute(this.vertices,3).setUsage(T.DynamicDrawUsage));
    geometry.setAttribute('uv',new T.BufferAttribute(this.uv,2));
    geometry.setAttribute('fade',new T.BufferAttribute(this.alpha,1).setUsage(T.DynamicDrawUsage));geometry.setIndex(indices);
    const material=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,toneMapped:false,uniforms:{visibility:{value:1}},
      vertexShader:`attribute float fade;varying float vFade;varying vec2 vUv;void main(){vFade=fade;vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`uniform float visibility;varying float vFade;varying vec2 vUv;void main(){float d=abs(vUv.y*2.-1.);float soft=exp(-d*d*6.)*(1.-smoothstep(.65,1.,d));float core=exp(-d*d*45.);vec3 c=mix(vec3(.12,.55,1.3),vec3(.65,1.7,2.7),core);gl_FragColor=vec4(c,(soft*.38+core*.32)*vFade*visibility);}`});
    this.ribbon=new T.Mesh(geometry,material);this.ribbon.frustumCulled=false;this.ribbon.renderOrder=1;this.root.add(this.ribbon);
    this.corona=new T.Mesh(new T.PlaneGeometry(B.corona,B.corona),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,uniforms:{visibility:{value:1}},
      vertexShader:vertex,fragmentShader:`uniform float visibility;varying vec2 vUv;void main(){float r=length(vUv-.5)*2.;float a=(exp(-r*r*8.)*.38+exp(-r*r*38.)*.5)*(1.-smoothstep(.65,1.,r));gl_FragColor=vec4(mix(vec3(.08,.4,1.2),vec3(.6,1.6,2.8),exp(-r*r*22.)),a*visibility);}`}));
    this.corona.renderOrder=2;this.root.add(this.corona,this.light);
  }
  clear(){this.count=0;this.clock=0;this.alpha.fill(0);this.ribbon.visible=false;this.initialized=false;}
  setTransportOpacity(opacity:number){
    this.ribbon.material.uniforms.visibility.value=opacity;this.corona.material.uniforms.visibility.value=opacity;
    this.light.intensity=B.lightIntensity*opacity;if(opacity<=0)this.root.visible=false;
  }
  update(dt:number,w:World,robot:Robot,options:ArtPreferences){
    robot.root.updateMatrixWorld(true);robot.beaconTip.getWorldPosition(this.tip);
    if(w.t<this.tick||w.dead||w.won||!options.enhancedEffects)this.clear();
    this.tick=w.t;this.root.visible=options.enhancedEffects&&!w.dead;
    this.corona.position.copy(this.tip);this.corona.position.z+=.035;
    this.light.position.copy(this.tip);this.light.position.z+=.15;this.light.visible=options.flashes;
    if(!this.root.visible)return;
    if(options.reduceMotion){this.clear();return;}
    if(this.initialized&&this.tip.distanceTo(this.lastTip)>B.teleportDistance)this.clear();
    if(!this.initialized){this.lastTip.copy(this.tip);this.initialized=true;}
    if(dt<=0)return;
    const step=Math.min(dt,.05),distance=this.tip.distanceTo(this.lastTip);
    for(let i=0;i<this.count;i++)this.ages[i]+=step;
    while(this.count>0&&this.ages[this.count-1]>B.life)this.count--;
    this.clock+=step;
    if(distance>B.minTravel&&this.clock>=B.interval){
      this.clock%=B.interval;
      this.positions.copyWithin(3,0,(B.points-1)*3);this.ages.copyWithin(1,0,B.points-1);
      this.tip.toArray(this.positions,0);this.ages[0]=0;this.count=Math.min(B.points,this.count+1);
      this.lastTip.copy(this.tip);
    }
    this.alpha.fill(0);
    for(let i=0;i<this.count;i++){
      const prev=Math.max(0,i-1)*3,next=Math.min(this.count-1,i+1)*3;
      const dx=this.positions[prev]-this.positions[next],dy=this.positions[prev+1]-this.positions[next+1],length=Math.hypot(dx,dy)||1;
      const life=Math.max(0,1-this.ages[i]/B.life),width=B.width*life*(1-i/Math.max(2,this.count))+.003;
      for(let side=0;side<2;side++){
        const sign=side===0?-1:1,index=(i*2+side)*3;
        this.vertices[index]=this.positions[i*3]-dy/length*width*sign;
        this.vertices[index+1]=this.positions[i*3+1]+dx/length*width*sign;
        this.vertices[index+2]=this.positions[i*3+2]-.04;
        this.alpha[i*2+side]=life*life;
      }
    }
    this.ribbon.visible=this.count>1;
    this.ribbon.geometry.setDrawRange(0,Math.max(0,this.count-1)*6);
    this.ribbon.geometry.getAttribute('position').needsUpdate=true;this.ribbon.geometry.getAttribute('fade').needsUpdate=true;
  }
}
