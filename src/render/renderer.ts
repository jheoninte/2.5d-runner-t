import * as T from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Factory } from './factory';
import { Robot } from './robot';
import { StageView } from './stage';
import { box, cylinder, materials as m } from './materials';
import { settings } from '../game/settings';
import type { Session } from '../game/session';

export class GameRenderer {
  renderer:T.WebGLRenderer;
  scene=new T.Scene();
  camera=new T.OrthographicCamera(-16,16,9,-9,.1,120);
  private composer:EffectComposer;
  private factory=new Factory();
  private hero=new Robot();
  private titleSet=new T.Group();
  private stage?:StageView;
  private currentWorld:unknown;
  private lastTitle=true;
  private quality='';
  private playHalfWidth=16.5;
  private playCenter=16;
  private sun:T.DirectionalLight;
  drawCalls=0;
  constructor(canvas:HTMLCanvasElement) {
    this.renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
    this.renderer.setClearColor(0x111e24);
    this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=T.PCFSoftShadowMap;
    this.renderer.toneMapping=T.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.15;
    this.scene.background=new T.Color(0x0c171f);
    this.scene.fog=new T.FogExp2(0x111e24,.025);
    const pmrem=new T.PMREMGenerator(this.renderer);const room=new RoomEnvironment();
    this.scene.environment=pmrem.fromScene(room,.04).texture;room.dispose();pmrem.dispose();
    this.scene.environmentIntensity=.5;
    this.scene.add(new T.HemisphereLight(0xa1c8ca,0x1d2226,1.4));
    // Soft front fill keeps the small playable puppet readable on a phone.
    const fill=new T.DirectionalLight(0xd4e9e3,1.2);fill.position.set(12,8,18);this.scene.add(fill);
    this.sun=new T.DirectionalLight(0xffdfaf,3.2);this.sun.position.set(9,22,12);this.sun.target.position.set(16,3,0);this.scene.add(this.sun,this.sun.target);
    this.sun.castShadow=true;this.sun.shadow.mapSize.set(2048,2048);
    Object.assign(this.sun.shadow.camera,{left:-22,right:22,top:18,bottom:-18,near:.1,far:70});
    this.sun.shadow.camera.updateProjectionMatrix();
    this.sun.shadow.bias=-.0004;this.sun.shadow.normalBias=.035;
    const rim=new T.DirectionalLight(0x8ae6db,1.4);rim.position.set(30,12,-3);this.scene.add(rim);
    this.scene.add(this.factory.root);
    this.hero.root.position.set(23,3.15,2);this.hero.root.scale.setScalar(5.8);this.titleSet.add(this.hero.root);
    cylinder(this.titleSet,3.1,.45,[23,2.85,1.8],m.dark,64);
    cylinder(this.titleSet,3.2,.12,[23,3.1,1.8],m.brass,64);
    cylinder(this.titleSet,2.65,.035,[23,3.18,1.8],m.steel,64);
    for(const x of [19.3,26.7]){
      box(this.titleSet,[.7,3.1,1.8],[x,1.45,1.5],m.dark,.08);
      box(this.titleSet,[.72,.1,1.85],[x,2.4,1.5],m.brass,.02);
    }
    this.scene.add(this.titleSet);
    this.composer=new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene,this.camera));
    this.composer.addPass(new UnrealBloomPass(new T.Vector2(1280,720),.22,.45,1.15));
    this.composer.addPass(new OutputPass());
    this.camera.position.set(16,10.5,40);this.camera.lookAt(16,8.5,0);
    this.resize();window.addEventListener('resize',()=>this.resize());
  }
  resize() {
    const w=innerWidth,h=innerHeight;
    const ratio=Math.min(devicePixelRatio,settings.quality==='high'?1.75:1.15);
    this.renderer.setPixelRatio(ratio);this.renderer.setSize(w,h,false);
    this.renderer.shadowMap.enabled=settings.quality==='high';
    this.composer.setPixelRatio(ratio);this.composer.setSize(w,h);
    this.frame(this.lastTitle);this.quality=settings.quality;
    if(this.sun)this.sun.shadow.needsUpdate=true;
  }
  private frame(title:boolean) {
    const w=innerWidth,h=innerHeight;
    if(title){
      const halfH=Math.max(9,16/(w/h));
      this.camera.left=-halfH*w/h;this.camera.right=halfH*w/h;this.camera.top=halfH;this.camera.bottom=-halfH;
      this.camera.position.set(16,10.5,40);this.camera.lookAt(16,8.5,0);
      this.renderer.setViewport(0,0,w,h);
    }else {
      // Use the entire canvas, but project into a safe viewport clear of HUD and deck.
      const top=h<550?65:92,bottom=matchMedia('(pointer:coarse)').matches?100:58;
      const vh=Math.max(100,h-top-bottom),aspect=w/vh;
      // Frame the original first-stage floor and full jump arc, rather than empty ceiling.
      // Portrait keeps a whole-room overview; wide screens track along the original X axis.
      const phone=matchMedia('(pointer:coarse)').matches&&w>h;
      const halfH=w<h?16.5/aspect:Math.max(phone?2.8:3.8,(phone?10.5:12)/aspect);
      this.playHalfWidth=Math.min(16.5,halfH*aspect);
      this.camera.left=-halfH*aspect;this.camera.right=halfH*aspect;this.camera.top=halfH;this.camera.bottom=-halfH;
      this.camera.position.set(this.playCenter,9.2,42);this.camera.lookAt(this.playCenter,4.2,0);
      // Asymmetric frustum reserves screen space without cropping or stretching the board.
      const totalHalf=halfH*h/vh;
      this.camera.top=totalHalf+(top-bottom)*halfH/vh;
      this.camera.bottom=-totalHalf+(top-bottom)*halfH/vh;
      this.renderer.setViewport(0,0,w,h);
    }
    this.camera.updateProjectionMatrix();
  }
  draw(session:Session,time:number) {
    if(this.quality!==settings.quality)this.resize();
    const title=session.phase==='title';
    const half=this.playHalfWidth;
    this.playCenter=half>=16?16:Math.max(half,Math.min(32-half,(session.world.x+13)/40));
    if(title!==this.lastTitle){this.lastTitle=title;this.frame(title);}
    if(!title){
      this.camera.position.set(this.playCenter,9.2,42);this.camera.lookAt(this.playCenter,4.2,0);
    }
    this.titleSet.visible=title;
    if(!title&&this.currentWorld!==session.world){
      this.stage?.dispose();this.stage=new StageView(session.world);this.scene.add(this.stage.root);this.currentWorld=session.world;
    }
    if(this.stage){this.stage.root.visible=!title;this.stage.update(session.world,time,settings.reduceMotion);}
    if(title)this.hero.animate(time,0,true,1,settings.reduceMotion);
    this.factory.update(time,settings.reduceMotion);
    this.sun.shadow.autoUpdate=true;
    if(settings.quality==='high')this.composer.render();else this.renderer.render(this.scene,this.camera);
    this.drawCalls=this.renderer.info.render.calls;
  }
}
