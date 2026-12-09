import * as T from 'three';
import {ROWS,TILE,type World} from '../core/sim';
import {ART,type ArtPreferences} from './presentation';

const S=ART.rockBreak;
const hash=(n:number)=>{const a=Math.sin(n*127.1+31.7)*43758.5453;return a-Math.floor(a);};
type Impact={age:number;x:number;y:number;seed:number;active:boolean};

/** Cosmetic, bounded fragments; the existing simulator alone decides when/where a rock lands. */
export class RockShatter {
  readonly root=new T.Group();
  readonly shards:T.InstancedMesh;
  readonly dust:T.InstancedMesh<T.PlaneGeometry,T.ShaderMaterial>;
  private impacts:Impact[]=Array.from({length:S.pool},()=>({age:0,x:0,y:0,seed:0,active:false}));
  private previous:Int8Array;
  private lastTick:number;
  private cursor=0;
  private dummy=new T.Object3D();
  private dustFade:T.InstancedBufferAttribute;
  /** Evidence counters are renderer-only and never affect the world. */
  triggered=0;
  constructor(private world:World){
    this.root.name='rock-impact-fragments';this.previous=world.fstate.slice();this.lastTick=world.t;
    this.shards=new T.InstancedMesh(new T.DodecahedronGeometry(1,0),
      new T.MeshStandardMaterial({color:0xffffff,roughness:.94,metalness:.03,flatShading:true}),S.pool*S.shards);
    this.shards.name='stone-impact-chips';this.shards.instanceMatrix.setUsage(T.DynamicDrawUsage);this.shards.frustumCulled=false;this.shards.receiveShadow=true;
    const color=new T.Color();
    for(let i=0;i<S.pool*S.shards;i++)this.shards.setColorAt(i,color.setHex(S.stoneColor).multiplyScalar(.55+hash(i+7)*.65));
    const geometry=new T.PlaneGeometry(1,1);
    this.dustFade=new T.InstancedBufferAttribute(new Float32Array(S.pool*S.dust),1);geometry.setAttribute('fade',this.dustFade);
    this.dust=new T.InstancedMesh(geometry,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,
      uniforms:{tint:{value:new T.Color(S.dustColor)}},
      vertexShader:`attribute float fade;varying vec2 vUv;varying float vFade;void main(){vUv=uv;vFade=fade;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
      fragmentShader:`uniform vec3 tint;varying vec2 vUv;varying float vFade;void main(){vec2 p=(vUv-.5)*2.;float r=dot(p,p);float edge=1.-smoothstep(.15,1.,r);float billow=.87+.13*sin(p.x*9.+p.y*7.);gl_FragColor=vec4(tint,edge*edge*billow*vFade);}`
    }),S.pool*S.dust);
    this.dust.name='stone-impact-dust';this.dust.instanceMatrix.setUsage(T.DynamicDrawUsage);this.dust.frustumCulled=false;
    this.root.add(this.shards,this.dust);this.hideInstances();
  }
  private hideInstances(){
    this.dummy.scale.setScalar(0);this.dummy.updateMatrix();
    for(let i=0;i<this.shards.count;i++)this.shards.setMatrixAt(i,this.dummy.matrix);
    for(let i=0;i<this.dust.count;i++){this.dust.setMatrixAt(i,this.dummy.matrix);this.dustFade.setX(i,0);}
    this.shards.instanceMatrix.needsUpdate=true;this.dust.instanceMatrix.needsUpdate=true;this.dustFade.needsUpdate=true;
  }
  reset(){for(const b of this.impacts)b.active=false;this.previous.set(this.world.fstate);this.lastTick=this.world.t;this.cursor=0;this.triggered=0;this.hideInstances();}
  update(dt:number,options:ArtPreferences){
    if(this.world.t<this.lastTick||this.world.fstate.some((v,i)=>v===0&&this.previous[i]!==0))this.reset();
    const enabled=options.enhancedEffects&&!options.reduceMotion;
    for(const b of this.impacts)if(b.active){b.age+=dt;if(b.age>=S.life)b.active=false;}
    for(let k=0;k<this.previous.length;k++){
      if(enabled&&this.world.fstate[k]===2&&this.previous[k]!==2){
        const f=this.world.lv.fallers[k],bottom=(f.row+1)*TILE+this.world.fy[k],row=Math.floor(bottom/TILE);
        // Off-map disappearance has no ground contact. Use the same contacted row as the source.
        if(row<ROWS&&this.world.solid(f.col,row)){
          const b=this.impacts[this.cursor++%S.pool];Object.assign(b,{age:0,x:f.col+.5,y:ROWS-row,seed:k*101+this.world.t,active:true});this.triggered++;
        }
      }
      this.previous[k]=this.world.fstate[k];
    }
    this.lastTick=this.world.t;this.root.visible=enabled&&this.activeCount>0;
    if(!enabled){for(const b of this.impacts)b.active=false;this.hideInstances();return;}
    if(!this.root.visible)return;
    for(let n=0;n<S.pool;n++){
      const b=this.impacts[n],t=b.age;
      for(let i=0;i<S.shards;i++){
        const id=n*S.shards+i,seed=b.seed+i*19;
        const show=b.active&&i<(options.quality==='high'?S.shards:S.balancedShards);
        if(show){
          const h=hash(seed+1),side=h<.5?-1:1,speed=S.speedMin+hash(seed+2)*(S.speedMax-S.speedMin);
          const vy=S.liftMin+hash(seed+3)*(S.liftMax-S.liftMin),y0=.08+hash(seed+4)*.65;
          const size=S.chipMin+hash(seed+5)*(S.chipMax-S.chipMin),hit=(vy+Math.sqrt(vy*vy+2*S.gravity*y0))/S.gravity;
          let y=y0+vy*t-S.gravity*t*t/2;
          if(t>hit){const bounceV=(S.gravity*hit-vy)*S.restitution,bounceT=t-hit;y=Math.max(0,bounceV*bounceT-S.gravity*bounceT*bounceT/2);}
          const travel=(1-Math.exp(-S.drag*t))/S.drag;
          this.dummy.position.set(b.x+(h-.5)*.65+side*speed*travel,b.y+size*.5+Math.max(0,y),.12+hash(seed+6)*.35);
          const spin=S.spinMin+hash(seed+7)*(S.spinMax-S.spinMin),settled=t>hit+.2?Math.min(t,hit+.2):t;
          this.dummy.rotation.set(seed+settled*spin,seed*.3+settled*spin*.7,side*settled*spin);
          const fade=Math.min(1,Math.max(0,(S.life-t)/S.fade));this.dummy.scale.set(size*fade,size*(.55+hash(seed+8)) *fade,size*.7*fade);
        }else this.dummy.scale.setScalar(0);
        this.dummy.updateMatrix();this.shards.setMatrixAt(id,this.dummy.matrix);
      }
      for(let i=0;i<S.dust;i++){
        const id=n*S.dust+i,seed=b.seed+i*23,p=t/S.dustLife;
        const show=b.active&&p<1&&i<(options.quality==='high'?S.dust:S.balancedDust);
        if(show){
          const side=i%2?1:-1,travel=1-Math.exp(-t*S.drag),size=S.dustSizeMin+hash(seed+9)*(S.dustSizeMax-S.dustSizeMin);
          this.dummy.position.set(b.x+side*(.08+hash(seed+10)*S.dustDrift)*travel,b.y+.07+t*S.dustLift*(.4+hash(seed+11)),.2+hash(seed+12)*.18);
          this.dummy.rotation.set(0,0,hash(seed+13)*Math.PI);this.dummy.scale.set(size*(.35+p*1.5),size*(.2+p*.8),1);
          this.dustFade.setX(id,S.dustOpacity*Math.min(1,p/.07)*(1-p)**2);
        }else{this.dummy.scale.setScalar(0);this.dustFade.setX(id,0);}
        this.dummy.updateMatrix();this.dust.setMatrixAt(id,this.dummy.matrix);
      }
    }
    this.shards.instanceMatrix.needsUpdate=true;this.dust.instanceMatrix.needsUpdate=true;this.dustFade.needsUpdate=true;
  }
  get activeCount(){return this.impacts.filter(b=>b.active).length;}
  dispose(){this.shards.dispose();this.dust.dispose();}
}
