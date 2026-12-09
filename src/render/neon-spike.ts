import * as T from 'three';
import {ART,type ArtPreferences} from './presentation';

const S=ART.spikes;
/** Original-style triangular hazard: dark centre, pink light filament and soft local radiance. */
export class NeonSpike extends T.Group {
  readonly outline:T.Mesh<T.PlaneGeometry,T.ShaderMaterial>;
  readonly motes:T.Points<T.BufferGeometry,T.ShaderMaterial>;
  constructor(width:number=S.width,height:number=S.height,flying=false){
    super();this.name='neon-triangle-spike';
    const bevel=flying?ART.flight.bevel:S.bevel,lineWidth=flying?ART.flight.lineWidth:S.lineWidth;
    // A recessed triangular well and bevelled prism retain the reference silhouette at z=0.
    const outer=[new T.Vector2(-width/2,0),new T.Vector2(width/2,0),new T.Vector2(0,height)];
    const centre=new T.Vector2(0,height/3),inner=outer.map(p=>p.clone().lerp(centre,S.rimInset));
    const shape=new T.Shape(outer),hole=new T.Path([...inner].reverse());shape.holes.push(hole);
    const frameGeometry=new T.ExtrudeGeometry(shape,{depth:S.depth,steps:1,bevelEnabled:true,
      bevelSize:bevel,bevelThickness:bevel,bevelSegments:2});frameGeometry.translate(0,0,-S.depth);
    const frame=new T.Mesh(frameGeometry,new T.MeshStandardMaterial({color:S.frameColor,metalness:.48,roughness:.3,
      emissive:0x4d1269,emissiveIntensity:S.sideEmission}));frame.name='bevelled-spike-prism';frame.castShadow=true;frame.receiveShadow=true;this.add(frame);
    const vertices:number[]=[];
    for(let i=0;i<3;i++){const a=inner[i],b=inner[(i+1)%3];vertices.push(a.x,a.y,-S.depth+.01,b.x,b.y,-S.depth+.01,centre.x,centre.y,-S.depth*.64);}
    const faceGeometry=new T.BufferGeometry();faceGeometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));faceGeometry.computeVertexNormals();
    const face=new T.Mesh(faceGeometry,new T.MeshStandardMaterial({color:S.innerColor,metalness:.3,roughness:.43,side:T.DoubleSide}));face.name='recessed-spike-facets';this.add(face);
    if(flying)for(const material of [frame.material,face.material]){
      // Point lamps can be crossed at very short range; retain the head silhouette through them.
      material.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
        reflectedLight.directDiffuse=min(reflectedLight.directDiffuse,vec3(${ART.flight.diffuseCap.toFixed(3)}));
        reflectedLight.directSpecular=min(reflectedLight.directSpecular,vec3(${ART.flight.specularCap.toFixed(3)}));`);};
      material.customProgramCacheKey=()=> 'flight-light-cap-v1';
    }
    const material=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,toneMapped:false,
      uniforms:{size:{value:new T.Vector2(width,height)},opacity:{value:1},effects:{value:1}},
      vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 vUv;uniform vec2 size;uniform float opacity;uniform float effects;
      float segment(vec2 p,vec2 a,vec2 b){vec2 d=b-a;float t=clamp(dot(p-a,d)/dot(d,d),0.,1.);return length(p-a-d*t);}
      void main(){
        vec2 p=vUv*(size+vec2(${(S.padding*2).toFixed(3)}))-vec2(size.x*.5+${S.padding.toFixed(3)},${S.padding.toFixed(3)});
        vec2 a=vec2(-size.x*.5,0.),b=vec2(size.x*.5,0.),c=vec2(0.,size.y);
        float d=min(segment(p,a,b),min(segment(p,b,c),segment(p,c,a)));
        float core=1.-smoothstep(${(lineWidth*.35).toFixed(4)},${lineWidth.toFixed(4)},d);
        float aura=exp(-d*d/${(S.haloWidth*S.haloWidth).toFixed(5)})*effects;
        float tip=exp(-dot(p-c,p-c)/.0013)*effects;
        vec3 tint=mix(vec3(1.15,.15,1.75),vec3(2.6,1.15,2.45),core);
        gl_FragColor=vec4(tint,(core*${S.coreOpacity.toFixed(3)}+aura*${S.haloOpacity.toFixed(3)}+tip*.12)*opacity);
      }`});
    this.outline=new T.Mesh(new T.PlaneGeometry(width+S.padding*2,height+S.padding*2),material);this.outline.position.set(0,height/2,.04);this.add(this.outline);
    const positions=new Float32Array(S.particles*3),seed=new Float32Array(S.particles);
    for(let i=0;i<S.particles;i++){positions.set([(i%2?1:-1)*width*(.2+i*.045),height*.25,.06],i*3);seed[i]=(i*.381+.12)%1;}
    const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.BufferAttribute(positions,3));geometry.setAttribute('seed',new T.BufferAttribute(seed,1));
    this.motes=new T.Points(geometry,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,
      uniforms:{clock:{value:0},opacity:{value:1}},
      vertexShader:`attribute float seed;uniform float clock;uniform float opacity;varying float vAlpha;void main(){float phase=fract(seed+clock*${S.drift.toFixed(3)});vec3 p=position;p.y+=phase*.65;p.x+=sin(seed*19.+phase*5.)*.045;vAlpha=sin(phase*3.141593)*.35*opacity;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);gl_PointSize=1.1+seed*.8;}`,
      fragmentShader:`varying float vAlpha;void main(){vec2 p=(gl_PointCoord-.5)*2.;gl_FragColor=vec4(1.6,.55,1.8,exp(-dot(p,p)*4.)*vAlpha);}`}));
    this.motes.frustumCulled=false;this.add(this.motes);
  }
  update(time:number,options:ArtPreferences){
    this.outline.material.uniforms.effects.value=options.enhancedEffects?1:0;
    this.motes.material.uniforms.clock.value=time;
    this.motes.visible=options.enhancedEffects&&options.ambientMotion&&!options.reduceMotion&&this.outline.material.uniforms.opacity.value>.1;
  }
}
