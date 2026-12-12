import { save, persist } from '../neon/save';
export const ART_STAGE_COUNT=150;
export { save as artState } from '../neon/save';

export interface ArtPreferences {
  enhancedEffects:boolean; quality:'high'|'balanced'; reduceMotion:boolean;
  flashes:boolean; shakeScale:number; hitStop:false; ambientMotion:boolean;
}
export function artPreferences():ArtPreferences {
  const reduced=save.reduceMotion===true||matchMedia('(prefers-reduced-motion: reduce)').matches;
  return {enhancedEffects:save.enhancedEffects!==false,quality:save.artQuality==='balanced'?'balanced':'high',
    reduceMotion:reduced,flashes:save.artFlashes!==false&&!reduced,
    shakeScale:reduced?0:Math.max(0,Math.min(1,save.shakeScale??1)),hitStop:false,
    ambientMotion:!reduced&&save.sceneryMotion!==false};
}
/** Extend the existing settings dialog; never add or move a HUD control. */
export function appendArtSettings(body:HTMLElement,changed:()=>void){
  const korean=document.documentElement.lang.startsWith('ko');
  const rows:[string,string,()=>boolean,()=>void][]=[
    ['enhanced-effects',korean?'입체 광원 · 이펙트':'3D lighting & effects',()=>save.enhancedEffects!==false,()=>{save.enhancedEffects=save.enhancedEffects===false;}],
    ['art-quality',korean?'고품질 반사 · 그림자':'High quality reflections & shadows',()=>save.artQuality!=='balanced',()=>{save.artQuality=save.artQuality==='balanced'?'high':'balanced';}],
    ['reduce-motion',korean?'모션 줄이기':'Reduce motion',()=>artPreferences().reduceMotion,()=>{save.reduceMotion=!save.reduceMotion;}],
    ['art-flashes',korean?'국소 발광 반응':'Local light accents',()=>save.artFlashes!==false,()=>{save.artFlashes=save.artFlashes===false;}],
    ['camera-shake',korean?'기존 화면 흔들림':'Camera shake',()=>save.shakeScale!==0,()=>{save.shakeScale=save.shakeScale===0?1:0;}],
  ];
  for(const [id,label,read,toggle]of rows){
    const button=document.createElement('button');button.type='button';button.className='settings-language';
    button.dataset.setting=id;button.style.fontFamily='system-ui,sans-serif';
    const paint=()=>{const enabled=read();button.textContent=`${label} · ${enabled?(korean?'켬':'On'):(korean?'끔':'Off')}`;button.setAttribute('aria-pressed',String(enabled));};
    button.onclick=()=>{toggle();persist();paint();changed();};paint();body.append(button);
  }
}

/** Presentation tuning only. No member may be read by the deterministic core. */
export const ART=Object.freeze({
  exposure:1.1,bloomStrength:.62,bloomRadius:.55,bloomThreshold:1.05,
  shadowSize:1024,shadowBias:-.0003,shadowNormalBias:.025,
  maxParticles:192,balancedParticles:72,ringPool:6,
  jumpParticles:14,landParticles:22,trapParticles:26,deathParticles:44,winParticles:64,
  particleMinLife:.26,particleMaxLife:.85,particleSpeed:2.2,particleGravity:4.2,
  ringLife:.52,ringRadius:1.05,lightLife:.22,minLightInterval:.35,lightIntensity:9,
  ambientCount:100,ambientSize:.055,ambientOpacity:.65,ambientSpeed:.08,
  haloSpin:.09,crystalPulse:.10,beamOpacity:.09,trailInterval:.07,
  celestial:Object.freeze({opacity:.78,craters:18,stars:72,spin:.009,
    first:2.6,interval:22,duration:1.35,tail:3,meteorOpacity:.65}),
  terrainGlitch:Object.freeze({rangeX:150,rangeY:150,period:.68,burst:.2,attack:.012,
    bands:22,noiseRate:28,shift:.085,bodyShift:.025,cut:.72,overlayOpacity:.62,
    pixelColumns:5,pixelRows:5,pixelRate:18,pixelDensity:.2,pixelEmission:3,pixelOpacity:.95,pixelIdle:.48,
    pixelSmall:.075,pixelMedium:.125,pixelLarge:.175,pixelSmallShare:.5,pixelLargeThreshold:.86,pixelJitter:.7,
    warningTicks:12,staticPower:.1,ghostOpacity:.92,planeWidth:1.18,planeHeight:1.02}),
  devices:Object.freeze({springColor:0x69ddea,beltColor:0xf3c387,keyColor:0xffd284,
    springLife:.36,springCompression:.14,springParticles:16,keyParticles:14,
    beltRate:1.4,keyBob:.045,keySpin:.65,lockedLight:3.4}),
  portals:Object.freeze({colors:[0x55d9ff,0xffbc73] as const,particles:12,
    center:.81,apertureX:.49,apertureY:.70,fieldWidth:2.15,fieldHeight:2.42,
    pulseLife:.60,swirlRate:1.15,
    motes:42,balancedMotes:22,beamIdle:.12,beamSurge:.56,beamQuietSurge:.29}),
  laserStatus:Object.freeze({safe:0x73d4ae,warning:0xffc47d,active:0xff7189,off:0x354655}),
  spikes:Object.freeze({width:.7,height:.55,padding:.3,lineWidth:.018,haloWidth:.095,
    haloOpacity:.14,particles:4,drift:.19,innerColor:0x170b29,depth:.5,rimInset:.24,
    bevel:.012,coreOpacity:.48,frameColor:0x9567b1,sideEmission:.22}),
  flight:Object.freeze({narrow:.86,bevel:.005,lineWidth:.014,life:.36,maxLength:2.25,
    width:.56,ribbonOpacity:.23,echoes:3,echoOpacity:.12,particles:36,balancedParticles:16,
    particleSpread:.2,particleMinSize:1.7,particleSizeRange:2.3,particleOpacity:.6,ramp:.12,
    diffuseCap:.45,specularCap:.18}),
  rockBreak:Object.freeze({pool:4,shards:20,balancedShards:12,dust:12,balancedDust:7,
    life:1.3,fade:.35,gravity:8.8,restitution:.26,drag:2.1,
    speedMin:.7,speedMax:3.5,liftMin:1.1,liftMax:3.5,
    chipMin:.065,chipMax:.19,spinMin:2,spinMax:9,
    dustLife:.8,dustOpacity:.19,dustSizeMin:.24,dustSizeMax:.65,
    dustDrift:1.6,dustLift:.32,stoneColor:0x8399aa,dustColor:0x9bafbd}),
  minerals:Object.freeze({particles:72,balancedParticles:28,drift:.12,glintSpeed:.07,
    glowOpacity:.08,shellOpacity:.58,foregroundOpacity:.5,emission:.24}),
  character:Object.freeze({turnFollow:12,gazeFollow:20,gazeShift:.035,headHeight:.61,
    strideRate:12,strideAngle:.58,stepLift:.055,bodyBob:.012,
    antennaStiffness:145,antennaDamping:18,antennaLimit:.42,antennaStep:1/120}),
  beacon:Object.freeze({points:24,life:.28,interval:1/90,width:.075,corona:.48,
    minTravel:.018,teleportDistance:1.8,lightIntensity:1.2,lightRange:2.1}),
  motion:Object.freeze({anticipate:.045,launch:.13,recoverJump:.36,launchSquash:.85,launchStretch:1.19,
    landCompressTime:.055,landReboundTime:.16,landSettleTime:.43,landSquash:.27,landRebound:.085,
    headFollow:13,lean:.095,apexVelocity:210,tuck:.7,armLift:.9}),
  arrival:Object.freeze({duration:.9,peak:.24,glow:3.1,beamHeight:4.8,ringRadius:1.9,orbitCount:24,
    exitEmission:5.2,exitLight:12,exitLightRange:5.5}),
  transport:Object.freeze({charge:.12,dissolveEnd:.68,vanish:.73,end:.9,height:1.85,
    particles:256,balancedParticles:112,particleLife:.32,particleRise:1.65,
    beamHeight:4.5,beamWidth:1.05,beamOpacity:.19,edgeWidth:.09,grain:.075,
    shellGlow:.28,exitSpill:.4,arrivalIris:.3,arrivalBeam:.25,arrivalRing:.22,arrivalLight:3.2}),
});
