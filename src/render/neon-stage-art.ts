import Phaser from 'phaser';
import * as T from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { W, H, TILE, EV, type World } from '../core/sim';
import { StageView } from './stage';
import { materials as m, disposeUnique } from './materials';
import { NeonCavern } from './neon-cavern';
import { NeonFeedback } from './neon-feedback';
import { ART, artPreferences, artState } from './presentation';
import { ExitRadiance } from './exit-radiance';
import { HeadBeacon } from './head-beacon';
import { ExitTransport } from './exit-transport';
import {stageArtProfile,type StageArtProfile} from './stage-art-profile';
import {goalPose} from './goal-pose';
import { platform } from '../neon/platform';

/** Replaces world artwork inside the original Phaser scene. No input, rules, UI or camera ownership. */
export class NeonStageArt {
  readonly renderer:T.WebGLRenderer;
  readonly scene=new T.Scene();
  readonly camera=new T.OrthographicCamera(-16,16,9,-9,.1,100);
  readonly stage:StageView;
  readonly feedback:NeonFeedback;
  readonly exitRadiance:ExitRadiance;
  readonly transport:ExitTransport;
  readonly beacon=new HeadBeacon();
  readonly cavern:NeonCavern;
  readonly profile:StageArtProfile;
  readonly image:Phaser.GameObjects.Image;
  readonly preferences={read:artPreferences,state:artState};
  private texture:Phaser.Textures.Texture;
  private canvas:HTMLCanvasElement;

  private composer:EffectComposer;
  private bloom:UnrealBloomPass;
  private output:OutputPass;
  private environment:T.WebGLRenderTarget;
  private sun:T.DirectionalLight;
  private pilot=new T.PointLight(0x73dfff,2.8,2.8,2);
  private elapsed=0;
  private quality='';
  private readonly compact: boolean;
  private shadowFrame = 0;
  private shadowWorldTick = -1;
  private shadowPhase = '';
  private lastDrawAt = -Infinity;
  private lastDrawPhase = '';
  private readonly portraitOverlay = window.matchMedia('(orientation: portrait) and (max-width: 900px)');
  private draw = () => {
    if (document.hidden || !platform.appActive || this.portraitOverlay.matches) {
      this.lastDrawAt = -Infinity;
      return;
    }
    const phase = (this.host as unknown as { state: string }).state;
    const limit = phase === 'paused' || phase === 'panel' ? 12 : platform.thermalLimited ? 30 : 0;
    const now = performance.now();
    const delta = now - this.lastDrawAt;
    if (limit && phase === this.lastDrawPhase && delta < 1000 / limit - 1) return;
    this.lastDrawAt = now;
    this.lastDrawPhase = phase;
    this.render(Number.isFinite(delta) && limit ? delta : undefined);
  };
  private deviceEvent=(code:number,data:number,w:World)=>{if(w!==this.world)return;if(code===EV.SPRING)this.stage.devices.event(code,data,w);this.stage.portals.event(code,data,w);};
  private key='neon-world-2.5d';
  private foundation?: Phaser.GameObjects.Image;

  showFoundation(visible: boolean): void {
    if (visible && !this.foundation) {
      const key = 'neon-mobile-foundation';
      const texture = this.host.textures.createCanvas(key, W, TILE)!;
      this.stage.paintFoundation(texture.context, TILE);
      texture.refresh();
      this.foundation = this.host.add.image(W / 2, H + TILE / 2, key).setDepth(20.2).setName(key);
    }
    this.foundation?.setVisible(visible);
  }
  constructor(private host:Phaser.Scene,private world:World,_reduced:boolean,index=0){
    this.profile=stageArtProfile(index,world.lv);this.cavern=new NeonCavern(this.profile);
    this.canvas=document.createElement('canvas');

    const compact = window.matchMedia('(max-width: 960px), (max-height: 540px) and (pointer: coarse)').matches;
    this.compact = compact;
    const resolution = compact ? .85 : 1;
    const width = Math.round(W * resolution), height = Math.round(H * resolution);
    this.renderer=new T.WebGLRenderer({canvas:this.canvas,antialias:!compact,alpha:false,preserveDrawingBuffer:false});
    this.renderer.setSize(width,height,false);
    this.renderer.setClearColor(0x080e29);
    this.renderer.toneMapping=T.ACESFilmicToneMapping;this.renderer.toneMappingExposure=ART.exposure;
    this.renderer.shadowMap.type=T.PCFSoftShadowMap;
    this.renderer.shadowMap.autoUpdate = !compact;
    this.scene.background=new T.Color(0x060d24);
    this.scene.fog=new T.FogExp2(0x0a1230,.024);
    const pmrem=new T.PMREMGenerator(this.renderer),room=new RoomEnvironment();
    this.environment=pmrem.fromScene(room,.06);this.scene.environment=this.environment.texture;
    this.scene.environmentIntensity=.55;room.dispose();pmrem.dispose();
    this.scene.add(new T.HemisphereLight(0x8bb9f2,0x15152e,.85));
    this.sun=new T.DirectionalLight(0xc7e8ff,2.6);this.sun.position.set(8,21,15);this.sun.target.position.set(16,6,0);this.sun.castShadow=true;
    this.sun.shadow.mapSize.set(ART.shadowSize,ART.shadowSize);
    Object.assign(this.sun.shadow.camera,{left:-19,right:19,top:13,bottom:-13,near:.1,far:60});this.sun.shadow.camera.updateProjectionMatrix();
    this.sun.shadow.bias=ART.shadowBias;this.sun.shadow.normalBias=ART.shadowNormalBias;
    this.scene.add(this.sun,this.sun.target);
    const rim=new T.DirectionalLight(this.profile.rim,1.5);rim.position.set(29,11,-1);this.scene.add(rim);
    const front=new T.DirectionalLight(0xc0dae8,.55);front.position.set(14,5,20);this.scene.add(front);
    for(const [x,y,color]of [[4,5.8,index===0?0x3b9dff:this.profile.accent],[this.profile.centreLightX??16,7,index===0?0x9a6cff:this.profile.rim],[28,5,0x4be6c7]]){
      const light=new T.PointLight(color,18,12,2);light.position.set(x,y,y===7?(this.profile.centreLightZ??-.5):-.5);this.scene.add(light);
    }
    m.ivory.color.setHex(0xc7e4ea);m.ivory.roughness=.22;m.ivory.clearcoat=.9;
    m.brass.color.setHex(0x758aa3);m.brass.roughness=.28;
    m.steel.color.setHex(0x233a57);m.steel.roughness=.42;
    m.dark.color.setHex(0x101a31);m.dark.roughness=.6;
    m.teal.color.setHex(0x6be6ed);m.teal.emissive.setHex(0x38bfc9);m.teal.emissiveIntensity=2.3;
    this.stage=new StageView(world,true,true);this.scene.add(this.stage.root,this.cavern.root,this.pilot);
    this.cavern.placeExit(world.lv.exit.x/40+.5,18-world.lv.exit.y/40-.45);
    this.feedback=new NeonFeedback(host,world,artPreferences());this.scene.add(this.feedback.root);
    this.exitRadiance=new ExitRadiance(world);this.scene.add(this.exitRadiance.root);
    this.transport=new ExitTransport(this.stage.robot);this.scene.add(this.transport.root);
    this.scene.add(this.beacon.root);
    this.camera.position.set(16,9,42);this.camera.lookAt(16,9,0);this.camera.updateMatrixWorld();
    // Depth shear reveals real side/top surfaces, preserving the exact original z=0 tile grid.
    const p=this.camera.projectionMatrix.elements;
    p[8]=.22/16;p[9]=.3/9;p[12]=42*.22/16;p[13]=42*.3/9;
    this.camera.projectionMatrixInverse.copy(this.camera.projectionMatrix).invert();
    this.composer=new EffectComposer(this.renderer);this.composer.setSize(width,height);
    this.composer.addPass(new RenderPass(this.scene,this.camera));
    this.bloom=new UnrealBloomPass(new T.Vector2(width,height),ART.bloomStrength,ART.bloomRadius,ART.bloomThreshold);this.composer.addPass(this.bloom);
    if (compact) this.bloom.setSize(Math.ceil(width / 2), Math.ceil(height / 2));
    this.output=new OutputPass();this.composer.addPass(this.output);
    // A plain canvas-backed texture has no 2D context. Upload synchronously before
    // the browser can discard Three's default drawing buffer.
    this.render();
    this.texture=host.textures.create(this.key,this.canvas)!;
    this.texture.add('__BASE',0,0,0,width,height);
    this.image=host.add.image(W/2,H/2,this.key).setDisplaySize(W,H).setDepth(19).setName('neon-2.5d-world');
    if(import.meta.env.DEV)this.image.setData('art',this);
    host.events.on(Phaser.Scenes.Events.PRE_RENDER,this.draw);host.events.on('sim-feedback',this.deviceEvent);
  }
  render(deltaMs = this.host.game.loop.delta || 16.67){
    const options=artPreferences();
    const phase=(this.host as unknown as {state:string}).state;
    const dt=['paused','panel','break'].includes(phase)?0:Math.min(.05,deltaMs/1000)*this.host.time.timeScale;
    if(!options.reduceMotion)this.elapsed+=dt;
    this.stage.update(this.world,this.elapsed,options.reduceMotion,dt,options.enhancedEffects,options);
    const goal=goalPose(this.world);this.cavern.placeExit(goal.x,goal.y+.55,goal.visible);
    this.cavern.update(dt,options);this.feedback.update(dt,options);
    this.exitRadiance.update(dt,options);this.stage.robot.setArrivalGlow(this.exitRadiance.glowPower*ART.transport.shellGlow);
    this.stage.setArrivalLight(this.world.won?ART.transport.exitSpill:1);
    this.transport.update(this.exitRadiance.arrivalAge,this.world,options);
    this.beacon.update(dt,this.world,this.stage.robot,options);
    this.beacon.setTransportOpacity(this.transport.remnant);
    const robot = this.stage.robot.root.position;
    this.pilot.position.set(robot.x, robot.y + .65 * this.world.gdir, robot.z + .9);
    this.pilot.visible=options.enhancedEffects&&!this.world.dead&&this.stage.robot.root.visible;
    this.pilot.intensity=2.8*this.transport.remnant;
    const shadowMap = this.renderer.shadowMap;
    if (this.quality !== options.quality) {
      this.quality = options.quality;
      shadowMap.enabled = options.quality === 'high';
      shadowMap.needsUpdate = shadowMap.enabled;
    }
    if (this.compact && shadowMap.enabled) {
      const boundary = phase !== this.shadowPhase || this.world.t < this.shadowWorldTick;
      if (boundary || (dt > 0 && ++this.shadowFrame % 2 === 0)) shadowMap.needsUpdate = true;
      if (shadowMap.needsUpdate) this.shadowFrame = 0;
      this.shadowPhase = phase;
      this.shadowWorldTick = this.world.t;
    }
    if(options.enhancedEffects&&options.quality==='high')this.composer.render();else this.renderer.render(this.scene,this.camera);
    this.texture?.source[0].update();
  }
  destroy(){
    this.host.events.off('sim-feedback',this.deviceEvent);
    this.host.events.off(Phaser.Scenes.Events.PRE_RENDER,this.draw);this.feedback.destroy();this.exitRadiance.destroy();
    this.stage.disposeEffects();
    if (this.foundation) {
      this.foundation.destroy();
      this.host.textures.remove('neon-mobile-foundation');
    }
    this.image.destroy();this.host.textures.remove(this.key);
    this.bloom.dispose();this.output.dispose();this.composer.dispose();this.environment.dispose();
    disposeUnique(this.scene);this.renderer.dispose();this.renderer.forceContextLoss();this.canvas.remove();
  }
}
