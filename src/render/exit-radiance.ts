import * as T from 'three';
import { ROWS,TILE,type World } from '../core/sim';
import { ART,type ArtPreferences } from './presentation';
import {goalPose} from './goal-pose';

/** A single local arrival ceremony. It reads won; it never delays the original clear panel. */
export class ExitRadiance {
  readonly root=new T.Group();
  private age=-1;private wasWon=false;private time=0;
  private iris:T.Mesh<T.PlaneGeometry,T.ShaderMaterial>;
  private beam:T.Mesh<T.PlaneGeometry,T.ShaderMaterial>;
  private stars:T.InstancedMesh;
  private rings:T.Mesh<T.TorusGeometry,T.MeshBasicMaterial>[]=[];
  private light=new T.PointLight(0xacffdf,0,6,2);
  private dummy=new T.Object3D();
  glowPower=0;
  get arrivalAge(){return this.age;}
  constructor(private world:World){
    const vertex=`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
    const irisMaterial=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      uniforms:{power:{value:0},time:{value:0}},vertexShader:vertex,
      fragmentShader:`varying vec2 vUv;uniform float power;uniform float time;void main(){vec2 p=(vUv-.5)*2.;float r=length(p);float a=atan(p.y,p.x);float halo=exp(-r*r*3.8);float rim=exp(-pow((r-.49)*18.,2.));float rays=pow(max(0.,cos(a*8.+time*.25)),20.)*exp(-r*2.);float opening=smoothstep(.18,.48,r);vec3 c=mix(vec3(.22,1.,.63),vec3(.85,1.,.94),min(1.,power));gl_FragColor=vec4(c*(1.5+power*2.),(halo*.16+rim*.13+rays*.08)*(1.+power*1.6)*opening);}`});
    this.iris=new T.Mesh(new T.PlaneGeometry(2.8,3),irisMaterial);this.iris.position.z=.12;this.root.add(this.iris);
    const beamMaterial=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      uniforms:{power:{value:0}},vertexShader:vertex,
      fragmentShader:`varying vec2 vUv;uniform float power;void main(){float side=exp(-pow((vUv.x-.5)*7.,2.));float cap=smoothstep(0.,.1,vUv.y)*(1.-smoothstep(.5,1.,vUv.y));gl_FragColor=vec4(vec3(.68,1.,.83)*2.,side*cap*power*.28);}`});
    this.beam=new T.Mesh(new T.PlaneGeometry(2.1,ART.arrival.beamHeight),beamMaterial);this.beam.position.set(0,ART.arrival.beamHeight/2-.5,.2);this.root.add(this.beam);
    for(let i=0;i<3;i++){
      const ring=new T.Mesh(new T.TorusGeometry(1,.018-i*.004,6,64),new T.MeshBasicMaterial({color:i===1?0xeefff6:0x92ffd1,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));
      ring.position.z=.24+i*.02;ring.visible=false;this.root.add(ring);this.rings.push(ring);
    }
    this.stars=new T.InstancedMesh(new T.OctahedronGeometry(.035,0),new T.MeshBasicMaterial({color:new T.Color(1.8,2.8,2.1),toneMapped:false}),ART.arrival.orbitCount);
    this.stars.frustumCulled=false;this.stars.visible=false;this.root.add(this.stars,this.light);
    const e=world.lv.exit;this.root.position.set(e.x/TILE+.5,ROWS-e.y/TILE-.45,0);
  }
  update(dt:number,options:ArtPreferences){
    const goal=goalPose(this.world);this.root.position.set(goal.x,goal.y+.55,0);
    if(this.world.won&&!this.wasWon)this.age=0;
    if(!this.world.won)this.age=-1;this.wasWon=this.world.won;
    if(this.age>=0)this.age+=dt;
    if(options.ambientMotion)this.time+=dt;
    this.root.visible=options.enhancedEffects&&goal.visible;
    const t=this.age<0?0:Math.min(1,this.age/ART.arrival.duration);
    const peak=ART.arrival.peak/ART.arrival.duration;
    const u=Math.max(0,Math.min(1,t<peak?t/peak:(1-t)/(1-peak)));
    const envelope=this.age<0?0:u*u*(3-2*u);
    const power=!options.enhancedEffects?0:options.flashes?envelope:(this.world.won ? .28 : 0);
    this.glowPower=power*ART.arrival.glow;
    this.iris.material.uniforms.power.value=power*ART.transport.arrivalIris;this.iris.material.uniforms.time.value=this.time;
    this.beam.material.uniforms.power.value=options.reduceMotion?0:power*ART.transport.arrivalBeam;
    this.light.intensity=options.enhancedEffects?power*ART.transport.arrivalLight:0;
    const moving=options.enhancedEffects&&!options.reduceMotion&&this.age>=0&&t<1;
    this.rings.forEach((r,i)=>{
      const local=Math.max(0,Math.min(1,(t-i*.09)/(1-i*.09)));r.visible=moving&&local>0;
      const size=.35+ART.arrival.ringRadius*(1-Math.pow(1-local,3));r.scale.set(size,size*(.8+i*.1),1);r.material.opacity=(1-local)*.62*ART.transport.arrivalRing;
    });
    this.stars.visible=moving;
    if(moving){
      for(let i=0;i<ART.arrival.orbitCount;i++){
        const angle=i/ART.arrival.orbitCount*Math.PI*2+t*1.8;
        const radius=t<.3?1.35-t*3.2:.39+(1-Math.pow(1-(t-.3)/.7,2))*1.8;
        this.dummy.position.set(Math.cos(angle)*radius,Math.sin(angle)*radius*.8+.1,Math.sin(i*3.1)*.18+.3);
        this.dummy.rotation.set(t*2+i,0,t*3);this.dummy.scale.setScalar(Math.sin(Math.PI*t)*(1+i%3*.35));this.dummy.updateMatrix();this.stars.setMatrixAt(i,this.dummy.matrix);
      }
      this.stars.instanceMatrix.needsUpdate=true;
    }
  }
  destroy(){this.stars.dispose();}
}
