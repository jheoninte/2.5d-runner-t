import * as T from 'three';
import Phaser from 'phaser';
import { EV, PW, PH, COLS, ROWS, TILE, type World } from '../core/sim';
import { ART, type ArtPreferences } from './presentation';

type Spark={life:number;total:number;x:number;y:number;z:number;vx:number;vy:number;vz:number;size:number;gravity:number};
type Ring={mesh:T.Mesh<T.TorusGeometry,T.MeshBasicMaterial>;life:number;total:number;radius:number};
/** Scene-owned, bounded visual feedback, fed by original sim events without consuming them. */
export class NeonFeedback {
  root=new T.Group();
  readonly particles:T.InstancedMesh;
  readonly light=new T.PointLight(0x8dffff,0,4,2);
  private slots:Spark[]=Array.from({length:ART.maxParticles},()=>({life:0,total:1,x:0,y:0,z:0,vx:0,vy:0,vz:0,size:0,gravity:1}));
  private rings:Ring[]=[];
  private dummy=new T.Object3D();
  private color=new T.Color();
  private cursor=0;private serial=0;private lastTick=0;private lastLight=-Infinity;private lightUntil=0;private now=0;
  private trailAt=0;private trapGone=new Set<number>();
  private preferences:ArtPreferences;
  private listener=(code:number,data:number,world:World)=>this.event(code,data,world);
  constructor(private host:Phaser.Scene,private world:World,options:ArtPreferences){
    this.preferences=options;
    this.particles=new T.InstancedMesh(new T.OctahedronGeometry(.05,0),new T.MeshBasicMaterial({color:0xffffff,toneMapped:false}),ART.maxParticles);
    this.particles.instanceMatrix.setUsage(T.DynamicDrawUsage);this.particles.frustumCulled=false;
    this.root.add(this.particles,this.light);
    for(let i=0;i<ART.ringPool;i++){
      const mesh=new T.Mesh(new T.TorusGeometry(1,.015,5,40),new T.MeshBasicMaterial({color:0x83ffff,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}));
      mesh.visible=false;this.root.add(mesh);this.rings.push({mesh,life:0,total:ART.ringLife,radius:ART.ringRadius});
    }
    this.clear();host.events.on('sim-feedback',this.listener);
  }
  private random(){this.serial++;return((Math.sin(this.serial*127.1+13.7)*43758.5453)%1+1)%1;}
  private emit(x:number,y:number,count:number,tint:number,power=1,gravity=1){
    if(!this.preferences.enhancedEffects||this.preferences.reduceMotion)return;
    const cap=this.preferences.quality==='high'?ART.maxParticles:ART.balancedParticles;
    for(let i=0;i<count;i++){
      const s=this.slots[this.cursor++%cap],angle=this.random()*Math.PI*2;
      const speed=(.35+this.random())*ART.particleSpeed*power;
      s.x=x;s.y=y;s.z=.08+this.random()*.1;
      s.vx=Math.cos(angle)*speed;s.vy=Math.abs(Math.sin(angle))*speed*gravity;s.gravity=gravity;s.vz=(this.random()-.5)*.9;
      s.life=s.total=ART.particleMinLife+this.random()*(ART.particleMaxLife-ART.particleMinLife);s.size=.45+this.random()*1.3;
      this.color.setHex(tint).multiplyScalar(1.5+this.random()*1.5);this.particles.setColorAt((this.cursor-1)%cap,this.color);
    }
    if(this.particles.instanceColor)this.particles.instanceColor.needsUpdate=true;
    if(this.preferences.flashes&&this.now-this.lastLight>=ART.minLightInterval){
      this.light.position.set(x,y+.1,.8);this.light.color.setHex(tint);this.lightUntil=this.now+ART.lightLife;this.lastLight=this.now;
    }
  }
  private ring(x:number,y:number,tint:number,scale=1){
    if(!this.preferences.enhancedEffects||this.preferences.reduceMotion)return;
    const r=this.rings.find(r=>r.life<=0)??this.rings[0];r.life=r.total=ART.ringLife;r.radius=ART.ringRadius*scale;
    r.mesh.position.set(x,y,.06);r.mesh.material.color.setHex(tint);r.mesh.scale.set(.1,.025,1);r.mesh.visible=true;
  }
  private event(code:number,data:number,w:World){
    if(w===this.world&&w.t<this.lastTick)this.clear();
    const x=(w.x+PW/2)/TILE,y=ROWS-(w.gdir===-1?w.y:w.y+PH)/TILE;
    if(code===EV.TELEPORT&&w.cool>0){const p=w.lv.portals.find(p=>p.row*COLS+p.col===data);if(p){this.emit(p.col+.5,ROWS-p.row-.5,ART.portals.particles,ART.portals.colors[p.pair],.35);}}
    if(code===EV.SPRING){this.emit(data%COLS+.5,ROWS-Math.floor(data/COLS),ART.devices.springParticles,ART.devices.springColor,.75);this.ring(x,y,ART.devices.springColor,.8);}
    if(code===EV.KEY){const k=w.lv.keys[data];if(k){this.emit(k.col+.5,ROWS-k.row-.5,ART.devices.keyParticles,ART.devices.keyColor,.5);this.ring(k.col+.5,ROWS-k.row-.5,ART.devices.keyColor,.6);}}
    if(code===EV.JUMP){this.emit(x,y,ART.jumpParticles,0x62eaff,.7,w.gdir);this.ring(x,y,0x7df5ff,.7);}
    if(code===EV.LAND){this.emit(x,y,ART.landParticles,0x87e7ff,.55+data*.3,w.gdir);this.ring(x,y,0x9bd9ff);}
    if(code===EV.TRAP)this.emit(data%COLS+.5,ROWS-Math.floor(data/COLS),6,0xbaa5ff,.35);
    if(code===EV.DIE){this.emit(x,y+.35,ART.deathParticles,0xe295ff);this.ring(x,y+.25,0xc89aff,1.2);}
    if(code===EV.WIN){this.emit(x,y+.4,ART.winParticles,0x83ffd5,1.5);this.ring(x,y+.45,0x83ffd5,1.7);}
  }
  update(dt:number,options:ArtPreferences){
    if(this.preferences.quality!==options.quality)this.clear();
    this.preferences=options;
    if(this.world.t<this.lastTick)this.clear();this.lastTick=this.world.t;
    this.now+=dt;
    const active=options.enhancedEffects&&!options.reduceMotion;this.root.visible=active;
    if(!active){this.clear();return;}
    for(const cell of this.world.lv.trapCells){
      const gone=this.world.trapT[cell]>=this.world.lv.trapDelay[cell];
      if(gone&&!this.trapGone.has(cell)){this.emit(cell%COLS+.5,ROWS-Math.floor(cell/COLS),ART.trapParticles,0xb8a3ff,.8);this.trapGone.add(cell);}
    }
    const w=this.world;
    if(Math.abs(w.vx)>60&&!w.onGround&&!w.dead&&this.now>=this.trailAt){this.emit((w.x+PW/2)/TILE,ROWS-(w.y+PH*.65)/TILE,2,0x67dfff,.15);this.trailAt=this.now+ART.trailInterval;}
    let alive=0;
    for(let i=0;i<this.slots.length;i++){
      const s=this.slots[i];s.life=Math.max(0,s.life-dt);
      if(s.life>0){alive++;s.x+=s.vx*dt;s.y+=s.vy*dt;s.z+=s.vz*dt;s.vy-=ART.particleGravity*dt*s.gravity;
        this.dummy.position.set(s.x,s.y,s.z);this.dummy.rotation.set(this.now+i,this.now*2,0);this.dummy.scale.setScalar(s.size*Math.min(1,s.life/.18));
      }else this.dummy.scale.setScalar(0);
      this.dummy.updateMatrix();this.particles.setMatrixAt(i,this.dummy.matrix);
    }
    this.particles.visible=alive>0;this.particles.instanceMatrix.needsUpdate=true;
    for(const r of this.rings){r.life=Math.max(0,r.life-dt);r.mesh.visible=r.life>0;
      if(r.life>0){const t=1-r.life/r.total,size=.12+r.radius*(1-(1-t)**3);r.mesh.scale.set(size,size*.18,1);r.mesh.material.opacity=.7*(1-t)**2;}}
    this.light.intensity=options.flashes?Math.max(0,(this.lightUntil-this.now)/ART.lightLife)*ART.lightIntensity:0;
  }
  clear(){for(const s of this.slots)s.life=0;for(const r of this.rings){r.life=0;r.mesh.visible=false;}this.lastTick=this.world.t;this.light.intensity=0;this.lightUntil=0;this.trapGone.clear();for(const i of this.world.lv.trapCells)if(this.world.trapT[i]>=this.world.lv.trapDelay[i])this.trapGone.add(i);this.trailAt=0;this.particles.visible=false;}
  destroy(){this.host.events.off('sim-feedback',this.listener);this.particles.dispose();}
  get activeCount(){return this.slots.filter(s=>s.life>0).length;}
}
