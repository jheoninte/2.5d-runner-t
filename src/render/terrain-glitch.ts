import * as T from 'three';
import {COLS,ROWS,TILE,PW,PH,KIND,qDelay,type World} from '../core/sim';
import {ART,type ArtPreferences} from './presentation';

const G=ART.terrainGlitch;
/** Presentation-only state; thresholds/solidity remain queries to the original world. */
export function terrainGlitchState(w:World,cell:number,time:number,options:ArtPreferences){
 const c=cell%COLS,r=Math.floor(cell/COLS),kind=w.lv.kind[cell];
 const near=Math.abs((c+.5)*TILE-w.x-PW/2)<G.rangeX&&Math.abs((r+.5)*TILE-w.y-PH/2)<G.rangeY;
 const shown=cell!==w.rescueCell&&!w.tomb[cell]&&(kind===KIND.GHOST||w.solid(c,r));
 let eligible=kind===KIND.GHOST&&near,power=0,clock=time;
 if(kind===KIND.TRAP){const t=w.trapT[cell];eligible=t>=0;clock=Math.max(0,t)/60;power=.45+.55*Math.min(1,Math.max(0,t)/G.warningTicks);}
 if(kind===KIND.CRUMBLE){const t=w.crumble[cell];eligible=t>=0;clock=Math.max(0,t)/60;power=.4+.6*Math.min(1,Math.max(0,t)/G.warningTicks);}
 if(kind===KIND.QDROP){const t=w.tripElapsedAt(cell),delay=qDelay(w.lv.qMode[cell],c);eligible=t>=0&&t>delay-G.warningTicks;clock=Math.max(0,t-delay+G.warningTicks)/60;power=.5+.5*Math.min(1,Math.max(0,t-delay+G.warningTicks)/G.warningTicks);}
 const enabled=shown&&eligible&&options.enhancedEffects;
 const quiet=options.reduceMotion||!options.flashes||(kind===KIND.GHOST&&!options.ambientMotion);
 if(!enabled)power=0;
 else if(quiet){power=G.staticPower;clock=0;}
 else if(kind===KIND.GHOST){
  // One short local burst per period; no high-frequency whole-tile alpha flashing.
  const phase=((time+(cell%5)*G.period/7)%G.period+G.period)%G.period;
  power=Math.min(1,phase/G.attack)*Math.max(0,1-phase/G.burst);
 }
 return{enabled,power,clock,quiet,shift:enabled&&!quiet?Math.sin(Math.floor(clock*G.noiseRate)+cell)*G.bodyShift*power:0};
}

/** Local scanline dropout + displaced chromatic strips. No framebuffer copy or sim mutation. */
export class TerrainGlitch {
 readonly overlay:T.Mesh<T.PlaneGeometry,T.ShaderMaterial>;
 readonly uniforms={clock:{value:0},power:{value:0},pixelPower:{value:0},quiet:{value:0},centre:{value:new T.Vector2()}};
 constructor(readonly tile:T.Group,readonly cell:number){
  this.uniforms.centre.value.set(cell%COLS+.5,ROWS-Math.floor(cell/COLS)-.5);
  const wrapped=new Set<T.Material>();
  tile.traverse(o=>{
   if(!(o instanceof T.Mesh))return;
   for(const material of Array.isArray(o.material)?o.material:[o.material]){
    if(!(material instanceof T.MeshStandardMaterial))continue;
    if(wrapped.has(material))continue;wrapped.add(material);
    // StageView isolates the affected tile materials before this hook is installed.
    const previous=material.onBeforeCompile.bind(material),key=material.customProgramCacheKey.bind(material);
    const baseKey=key();
    material.onBeforeCompile=(shader,renderer)=>{
     previous(shader,renderer);
     shader.uniforms.terrainClock=this.uniforms.clock;shader.uniforms.terrainPower=this.uniforms.power;
     shader.uniforms.terrainQuiet=this.uniforms.quiet;shader.uniforms.terrainCentre=this.uniforms.centre;
     shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vTerrainWorld;')
      .replace('#include <project_vertex>','vTerrainWorld=(modelMatrix*vec4(transformed,1.)).xyz;\n#include <project_vertex>');
     shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
      varying vec3 vTerrainWorld;uniform float terrainClock;uniform float terrainPower;uniform float terrainQuiet;uniform vec2 terrainCentre;
      float terrainHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}`)
      .replace('#include <color_fragment>',`#include <color_fragment>
      float row=floor((vTerrainWorld.y-terrainCentre.y+.5)*${G.bands.toFixed(1)});
      float stamp=floor(terrainClock*${G.noiseRate.toFixed(1)});
      float noise=terrainHash(vec2(row,stamp+terrainCentre.x*7.));
      float stripe=step(.78,noise);
      float cut=stripe*terrainPower*(1.-terrainQuiet);
      diffuseColor.rgb*=1.-cut*${G.cut.toFixed(3)};
      diffuseColor.a*=1.-cut*.5;
      diffuseColor.rgb+=vec3(.015,.055,.07)*stripe*terrainPower;`);
    };
    material.customProgramCacheKey=()=>baseKey+'|terrain-glitch-v1';material.needsUpdate=true;
   }
  });
  const material=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,
   uniforms:this.uniforms,vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 vUv;uniform float clock;uniform float power;uniform float pixelPower;uniform float quiet;uniform vec2 centre;
   float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
   void main(){
    vec2 p=(vUv-.5)*vec2(${G.planeWidth.toFixed(3)},${G.planeHeight.toFixed(3)});
    float row=floor((p.y+.5)*${G.bands.toFixed(1)}),stamp=floor(clock*${G.noiseRate.toFixed(1)});
    float n=hash(vec2(row,stamp+centre.x*7.));
    float offset=(hash(vec2(row+13.,stamp))-.5)*${(G.shift*2).toFixed(3)}*(1.-quiet);
    float edge=abs(abs(p.x-offset)-.43),rim=1.-smoothstep(.006,.025,edge);
    float chosen=step(.72,n),grain=step(.66,hash(vec2(floor((p.x-offset)*80.),row+stamp)));
    float band=(1.-smoothstep(.25,.5,abs(p.x-offset)))*grain*chosen*.36;
    float line=(1.-smoothstep(.012,.025,abs(p.y-.42)))*chosen;
    float inside=1.-smoothstep(.48,.51,abs(p.y));
    vec3 tint=p.x-offset>0.?vec3(.85,.22,1.):vec3(.18,.85,1.1);
    vec2 cellCount=vec2(${G.pixelColumns.toFixed(1)},${G.pixelRows.toFixed(1)});
    vec2 grid=(p+vec2(.5))*cellCount,id=floor(grid),sub=(fract(grid)-.5)/cellCount;
    float pixelStamp=floor(clock*${G.pixelRate.toFixed(1)}),seed=hash(id+vec2(pixelStamp,centre.x*11.+centre.y*17.));
    float sizePick=hash(id+vec2(pixelStamp+4.,centre.y*13.));
    float side=mix(${G.pixelSmall.toFixed(3)},${G.pixelMedium.toFixed(3)},step(${G.pixelSmallShare.toFixed(3)},sizePick));
    side=mix(side,${G.pixelLarge.toFixed(3)},step(${G.pixelLargeThreshold.toFixed(3)},sizePick));
    vec2 jitter=(vec2(hash(id+pixelStamp+7.),hash(id+pixelStamp+17.))-.5)*(1./cellCount-vec2(side))*${G.pixelJitter.toFixed(3)};
    vec2 squareDistance=abs(sub-jitter);
    float pixel=step(max(squareDistance.x,squareDistance.y),side*.5)*step(${(1-G.pixelDensity).toFixed(3)},seed);
    pixel*=step(0.,id.x)*step(0.,id.y)*step(id.x,cellCount.x-1.)*step(id.y,cellCount.y-1.);
    float hue=hash(id+pixelStamp+29.);
    vec3 pixelTint=mix(vec3(.18,.9,1.1),vec3(.9,.25,1.),step(.53,hue));
    pixelTint=mix(pixelTint,vec3(1.),step(.88,hue))*${G.pixelEmission.toFixed(3)};
    float scanAlpha=(rim*chosen+band+line*.45)*inside*power*${G.overlayOpacity.toFixed(3)};
    float pixelAlpha=pixel*pixelPower*${G.pixelOpacity.toFixed(3)};
    float alpha=scanAlpha+pixelAlpha;
    gl_FragColor=vec4((tint*scanAlpha+pixelTint*pixelAlpha)/max(alpha,.0001),min(1.,alpha));
   }`});
  this.overlay=new T.Mesh(new T.PlaneGeometry(G.planeWidth,G.planeHeight),material);this.overlay.position.z=.15;
  this.overlay.name='terrain-glitch-scanlines';this.overlay.visible=false;tile.add(this.overlay);
 }
 update(w:World,time:number,options:ArtPreferences){
  const state=terrainGlitchState(w,this.cell,time,options);
  this.uniforms.clock.value=state.clock;this.uniforms.power.value=state.power;this.uniforms.quiet.value=state.quiet?1:0;
  this.uniforms.pixelPower.value=state.enabled&&!state.quiet?G.pixelIdle+(1-G.pixelIdle)*state.power:0;
  this.overlay.visible=state.enabled&&(state.power>0||this.uniforms.pixelPower.value>0);this.tile.position.x=this.cell%COLS+.5+state.shift;
 }
}
