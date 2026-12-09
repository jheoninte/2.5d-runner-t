import * as T from 'three';
import { box, cylinder, torus, bolt, materials as m } from './materials';
import { RobotMotion, type MotionInput } from './robot-motion';
import { Cape } from './cape';
import { ART } from './presentation';

/** A purpose-built articulated study model. Replaceable by the production GLB rig. */
export class Robot {
  root = new T.Group();
  private performance=new T.Group();
  readonly motion=new RobotMotion();
  private shellMaterial=new T.MeshPhysicalMaterial({color:0xf4eee0,roughness:.32,metalness:.12,clearcoat:.6,clearcoatRoughness:.26});
  readonly cape=new Cape();
  private gold=new T.MeshStandardMaterial({color:0xc3a263,metalness:.74,roughness:.3});
  private blue=new T.MeshStandardMaterial({color:0x2065a1,metalness:.48,roughness:.3});
  private visor=new T.MeshPhysicalMaterial({color:0x020811,roughness:.24,metalness:.08,clearcoat:.7,envMapIntensity:.12});
  private eyeMaterial=new T.MeshBasicMaterial({color:new T.Color(.3,1.7,3),toneMapped:false});
  readonly antenna=new T.Group();
  readonly beaconTip=new T.Object3D();
  private eyes=new T.Group();
  private springAngle=0;private springVelocity=0;private springClock=0;
  private gait=0;private gaze=0;private yaw=.35;private lastTick=0;
  private gravity=1;
  private previousVx=0;private previousVy=0;
  private body = new T.Group();
  private head = new T.Group();
  private legs: T.Group[] = [];
  private arms: T.Group[] = [];
  private knees:T.Group[]=[];
  constructor() {
    this.root.add(this.performance);this.performance.add(this.body);this.body.position.y=.32;
    box(this.body,[.43,.35,.31],[0,.12,0],this.shellMaterial,.1);
    box(this.body,[.28,.2,.02],[0,.12,.165],this.gold,.05);
    const core=cylinder(this.body,.072,.025,[0,.13,.184],m.teal);core.rotation.x=Math.PI/2;
    torus(this.body,.079,.012,[0,.13,.198],m.dark);
    for(const x of [-.135,.135]) for(const y of [.04,.2])bolt(this.body,x,y,.18,.5);
    cylinder(this.body,.095,.08,[0,.36,0],m.brass);
    this.head.position.y=ART.character.headHeight;this.body.add(this.head);
    const helmet=new T.Mesh(new T.SphereGeometry(1,40,28),this.shellMaterial);helmet.scale.set(.42,.34,.31);helmet.castShadow=true;this.head.add(helmet);
    box(this.head,[.685,.405,.11],[0,-.012,.247],this.gold,.16);
    box(this.head,[.635,.36,.115],[0,-.01,.27],this.visor,.15);
    this.head.add(this.eyes);
    for(const x of [-.145,.145]) {
      box(this.eyes,[.066,.12,.018],[x,.006,.337],this.eyeMaterial,.032);
      const glint=new T.Mesh(new T.SphereGeometry(.012,10,8),new T.MeshBasicMaterial({color:0xd7f8ff}));glint.position.set(x-.008,.032,.354);this.eyes.add(glint);
    }
    box(this.head,[.055,.01,.014],[0,-.105,.334],this.gold,.004);
    for(const s of [-1,1]) {
      const ear=cylinder(this.head,.11,.055,[s*.403,-.01,0],this.gold,24);ear.rotation.z=Math.PI/2;
      const hub=cylinder(this.head,.078,.061,[s*.419,-.01,0],this.blue,24);hub.rotation.z=Math.PI/2;
      const pin=cylinder(this.head,.026,.066,[s*.426,-.01,0],this.gold,16);pin.rotation.z=Math.PI/2;
      const arm=new T.Group();arm.position.set(s*.29,.22,0);this.body.add(arm);
      const joint=cylinder(arm,.07,.1,[0,0,0],m.brass);joint.rotation.z=Math.PI/2;
      box(arm,[.1,.23,.12],[0,-.14,0],this.shellMaterial,.04);
      box(arm,[.12,.12,.14],[0,-.29,.015],m.rubber,.04);
      this.arms.push(arm);
      const leg=new T.Group();leg.position.set(s*.14,.26,0);this.performance.add(leg);
      cylinder(leg,.055,.13,[0,-.035,0],m.brass);
      box(leg,[.14,.1,.16],[0,-.075,0],this.shellMaterial,.03);
      const knee=new T.Group();knee.position.y=-.13;leg.add(knee);this.knees.push(knee);
      const pivot=cylinder(knee,.052,.13,[0,0,0],m.brass,12);pivot.rotation.z=Math.PI/2;
      box(knee,[.13,.1,.14],[0,-.035,0],this.shellMaterial,.025);
      box(knee,[.2,.09,.3],[0,-.09,.045],m.rubber,.035);
      this.legs.push(leg);
    }
    this.antenna.position.set(-.22,.27,-.02);this.head.add(this.antenna);
    const aerial=cylinder(this.antenna,.012,.23,[-.037,.105,0],this.gold,12);aerial.rotation.z=.34;
    this.beaconTip.position.set(-.075,.22,0);this.antenna.add(this.beaconTip);
    const signal=new T.Mesh(new T.SphereGeometry(.052,20,16),new T.MeshBasicMaterial({color:new T.Color(.7,2.4,4),toneMapped:false}));this.beaconTip.add(signal);
    const coreLight=new T.Mesh(new T.SphereGeometry(.036,16,12),new T.MeshBasicMaterial({color:new T.Color(3,3.8,4),toneMapped:false}));coreLight.position.z=.025;this.beaconTip.add(coreLight);
    const scarf=torus(this.body,.143,.05,[0,.365,0],new T.MeshStandardMaterial({color:0xb91f32,roughness:.76}));scarf.rotation.x=Math.PI/2;
    box(this.body,[.11,.065,.05],[.1,.37,.14],this.gold,.025);
    this.cape.root.position.y=.4;this.body.add(this.cape.root);
    for(const x of [-.19,.19])box(this.body,[.025,.2,.035],[x,.12,-.16],m.brass,.01);
    box(this.body,[.24,.24,.1],[0,.1,-.18],m.dark,.04);
    for(const x of [-.19,.19])box(this.body,[.022,.17,.018],[x,.12,.18],m.teal,.005);
    this.root.rotation.y=.12;
  }
  animate(time:number,speed:number,grounded:boolean,face:number,reduced:boolean) {
    const stride=grounded?Math.min(1,Math.abs(speed)/300):0;
    const swing=reduced?0:Math.sin(this.gait)*ART.character.strideAngle*stride;
    this.legs.forEach((leg,i)=>{const sign=i===0?1:-1,phase=this.gait+i*Math.PI;
      leg.rotation.set(swing*sign*.25,0,swing*sign*face);
      leg.position.set((i===0?-.14:.14),.26+(reduced?0:Math.max(0,Math.cos(phase))*ART.character.stepLift*stride),0);
    });
    this.arms[0].rotation.x=-swing*.3;this.arms[1].rotation.x=swing*.3;
    this.arms[0].rotation.z=swing*.55*face;this.arms[1].rotation.z=-swing*.55*face;
    this.body.position.y=.32+(reduced?0:Math.cos(this.gait*2)*ART.character.bodyBob*stride+Math.sin(time*2)*.005*(1-stride));
    this.head.rotation.z=reduced?0:Math.sin(time*1.8)*.018*(1-stride);
  }
  applyMotion(world:MotionInput&{face?:number;gdir?:number},dt:number,enabled:boolean){
    const gravity=world.gdir??1;
    if(gravity!==this.gravity){this.motion.reset();this.previousVy=world.vy*gravity;this.springVelocity=0;this.springAngle=0;this.gravity=gravity;}
    // Expressive pose and cloth use local gravity; source velocities remain untouched.
    if(gravity===-1)world={...world,vy:-world.vy};
    const C=ART.character,face=world.face??1,step=Math.min(.05,Math.max(0,dt));
    if(world.t<this.lastTick||world.dead){this.springAngle=0;this.springVelocity=0;this.springClock=0;this.gait=0;this.previousVx=world.vx;this.previousVy=world.vy;this.yaw=face*.42;this.gaze=face*C.gazeShift;}
    this.lastTick=world.t;
    const follow=1-Math.exp(-C.turnFollow*step);
    this.yaw=enabled?T.MathUtils.lerp(this.yaw,face*.42,follow):face*.35;
    this.gaze=enabled?T.MathUtils.lerp(this.gaze,face*C.gazeShift,1-Math.exp(-C.gazeFollow*step)):0;
    this.root.rotation.y=this.yaw;this.eyes.position.set(this.gaze,Math.max(-.012,Math.min(.018,-world.vy/30000)),0);
    if(enabled&&world.onGround&&!world.won)this.gait+=step*C.strideRate*Math.min(1.3,Math.abs(world.vx)/260);
    const p=this.motion.sample(dt,world,enabled);
    this.performance.scale.set(p.scaleX,p.scaleY,p.scaleX);this.performance.rotation.z=p.lean;
    this.head.rotation.z+=p.head;this.head.position.y=C.headHeight+(1-p.scaleY)*.045;
    this.head.rotation.x=enabled?Math.max(-.08,Math.min(.08,world.vy/8000)):0;
    this.arms.forEach((arm,i)=>{arm.rotation.z+=(i===0?-1:1)*p.arms*.85;arm.rotation.x+=p.tuck*.2;});
    this.legs.forEach((leg,i)=>{leg.rotation.x+=p.tuck*.5;leg.rotation.z+=(i===0?-1:1)*p.tuck*.2;leg.position.y+=p.tuck*.06;this.knees[i].rotation.x=-p.tuck*.9;});
    this.cape.update(dt,{vx:world.won?0:world.vx,vy:world.won?0:world.vy,face:world.face??1,onGround:world.onGround,t:world.t},enabled);
    if(!enabled){this.springAngle=0;this.springVelocity=0;}else if(step>0){
      const kick=T.MathUtils.clamp((world.vx-this.previousVx)/900+(world.vy-this.previousVy)/2400*face,-.35,.35);
      this.springVelocity+=kick;this.springClock+=step;
      while(this.springClock>=C.antennaStep){
        this.springClock-=C.antennaStep;
        const target=T.MathUtils.clamp(world.vx/2800,-.14,.14);
        this.springVelocity+=((target-this.springAngle)*C.antennaStiffness-this.springVelocity*C.antennaDamping)*C.antennaStep;
        this.springAngle=T.MathUtils.clamp(this.springAngle+this.springVelocity*C.antennaStep,-C.antennaLimit,C.antennaLimit);
      }
      this.previousVx=world.vx;this.previousVy=world.vy;
    }
    this.antenna.rotation.z=this.springAngle;
  }
  setArrivalGlow(power:number){this.shellMaterial.emissive.setHex(0xb1ffe0);this.shellMaterial.emissiveIntensity=power;}
}
