import * as T from 'three';
import { box, cylinder, torus, batchStatic } from './materials';
import { ART, type ArtPreferences } from './presentation';
import { MineralGarden } from './mineral-garden';
import type {StageArtProfile} from './stage-art-profile';
import {CelestialBackdrop} from './celestial-backdrop';

/** A layered crystal excavation: no decorative surface enters the z=0 play plane. */
export class NeonCavern {
  root=new T.Group();
  readonly minerals:MineralGarden;
  readonly celestial?:CelestialBackdrop;
  private halo=new T.Group();
  private motes:T.Points;
  private beams:T.Group=new T.Group();
  private glowMaterials:T.MeshStandardMaterial[]=[];
  private baselineIntensity:number[]=[];
  private elapsed=0;
  private portal:T.Mesh<T.PlaneGeometry,T.ShaderMaterial>;
  private goalVisible=true;
  private terrain=new T.MeshStandardMaterial({color:0x0c1428,roughness:.94,metalness:.08,flatShading:true,envMapIntensity:.15});
  private farRock=new T.MeshStandardMaterial({color:0x070d1e,roughness:1,flatShading:true,envMapIntensity:.06});
  private edgeRock=new T.MeshStandardMaterial({color:0x18283e,roughness:.82,metalness:.18,flatShading:true,envMapIntensity:.25});
  private metal=new T.MeshStandardMaterial({color:0x334669,metalness:.8,roughness:.34});
  constructor(profile?:StageArtProfile){
    const vaultFinish = !!profile;
    this.minerals=new MineralGarden(profile?.sites,vaultFinish);
    if (vaultFinish) {
      this.terrain.color.setHex(0x1a2d46);
      this.edgeRock.color.setHex(0x273a55);
    }
    for (const material of [this.terrain, this.edgeRock, this.farRock, this.metal]) material.color.multiplyScalar(0.86);
    const staticArt=new T.Group();this.root.add(staticArt);
    const background=new T.ShaderMaterial({depthWrite:false,uniforms:{vault:{value:vaultFinish?1:0}},vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 vUv;uniform float vault;void main(){vec3 c=mix(vec3(.012,.019,.055),vec3(.035,.075,.15),vUv.y);float h=exp(-length((vUv-vec2(.52,.55))*vec2(2.,1.4))*4.);c+=vec3(.052,.026,.105)*h;vec3 fill=vec3(.025,.053,.096)*vault*(.35+.65*h);gl_FragColor=vec4((c*.18+fill)*.87,1.);}`});
    const sky=new T.Mesh(new T.PlaneGeometry(48,28),background);sky.position.set(16,9,-17);staticArt.add(sky);
    if(profile?.celestial){this.celestial=new CelestialBackdrop(profile.celestial);this.root.add(this.celestial.root);}
    const glow=(color:number,intensity:number)=>{const m=new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:intensity,roughness:.3,metalness:.4});this.glowMaterials.push(m);this.baselineIntensity.push(intensity);return m;};
    const cyan=glow(0x41d9ff,3.2),violet=glow(0x8368ff,2.85),mint=glow(0x60e6d5,2.85);
    const stoneGeo=new T.DodecahedronGeometry(1,0);
    // Interlocking, irregular strata replace the old repeated rectangular pillars.
    for(let layer=0;layer<3;layer++){
      const z=-13+layer*3.6;
      for(let i=0;i<17;i++){
        const x=-3+i*2.45+(layer%2)*1.2;
        for(const ceiling of [false,true]){
          const rock=new T.Mesh(stoneGeo,layer===0?this.farRock:layer===1?this.terrain:this.edgeRock);
          const height=ceiling?2.2+(i*7%5)*.45:1.6+(i*11%7)*.35;
          rock.position.set(x,ceiling?18.8-height*.1:-.25,z+(i%3)*.35);
          rock.scale.set(1.8+(i%3)*.35,height,1.5+(i%4)*.15);
          rock.rotation.set((i%3)*.2,i*.71,(i%2?1:-1)*.35);staticArt.add(rock);
        }
      }
    }
    // Distant faceted columns have separate silhouettes, not a uniform city skyline.
    for(const [x,y,s]of [[2,9,2.1],[8,11,1.7],[12,10,1.5],[25,10,2],[32,11,2.4]]){
      const rock=new T.Mesh(new T.IcosahedronGeometry(1,1),this.farRock);rock.position.set(x,y,-12);rock.scale.set(s,6.4,s);rock.rotation.z=x*.06;staticArt.add(rock);
    }
    const coreGlass=new T.MeshPhysicalMaterial({color:0x6756c6,metalness:.22,roughness:.12,clearcoat:1,emissive:0x6756c6,emissiveIntensity:.18,flatShading:true});
    this.root.add(this.minerals.root);
    // Excavated arches, recessed metal collars and emissive seams create depth at a distance.
    for(const [x,y,r]of profile?.arches??[[6,9,3.8],[18.8,10.1,4.8],[30,9.1,3.4]]){
      const arch=new T.Group();arch.position.set(x,y,-6.3);staticArt.add(arch);
      arch.rotation.y=x<10?-.25:x>25?.25:.1;arch.rotation.x=.08;
      torus(arch,r,.19,[0,0,0],this.terrain);torus(arch,r-.23,.035,[0,0,.1],x<10?cyan:violet);
      for(let i=0;i<12;i++){
        const a=(i/12)*Math.PI*2;
        const brace=box(arch,[.45,.5,.7],[Math.cos(a)*r,Math.sin(a)*r,0],this.metal,.06);brace.rotation.z=a;
      }
    }
    // A suspended violet resonator remains dimmer than the actual mint exit.
    this.halo.position.set(18.8,10.1,-5.8);this.root.add(this.halo);
    if(profile&&profile.stage>1)this.halo.position.x+=profile.wheelOffset;
    const ringMat=new T.MeshStandardMaterial({color:0x5670a0,metalness:.9,roughness:.22});
    for(let i=0;i<18;i++){
      const a=i/18*Math.PI*2,r=2.5;
      const segment=box(this.halo,[.13,.64,.3],[Math.cos(a)*r,Math.sin(a)*r,0],ringMat,.035);segment.rotation.z=a-Math.PI/2;
      const edge=box(this.halo,[.035,.5,.035],[Math.cos(a)*(r-.08),Math.sin(a)*(r-.08),.18],violet,.012);edge.rotation.z=a-Math.PI/2;
    }
    torus(this.halo,1.45,.06,[0,0,-.2],ringMat);torus(this.halo,1.38,.018,[0,0,-.14],violet);
    const core=new T.Mesh(new T.IcosahedronGeometry(.65,1),coreGlass);core.rotation.set(.2,.3,.4);this.halo.add(core);
    for(let i=0;i<5;i++){
      const x=2+i*7.3;
      cylinder(staticArt,.09,12,[x,10,-4.8],this.metal,10);
      for(const y of [5,8,12,15])cylinder(staticArt,.15,.14,[x,y,-4.8],this.edgeRock,10);
    }
    // Back-wall electrical routes are quiet and never resemble a live hazard beam.
    for(const y of [5.8,13.2]){
      box(staticArt,[38,.12,.2],[16,y,-7.5],this.metal,.025);
      for(let i=0;i<24;i++)box(staticArt,[.55,.022,.04],[-.5+i*1.4,y+.025,-7.36],i<8?cyan:i<16?violet:mint,.005);
    }
    batchStatic(staticArt);batchStatic(this.halo);
    // Background rock keeps broad material shading, without giant stage-cast shadow silhouettes.
    this.root.traverse(o=>{if(o instanceof T.Mesh){o.castShadow=false;o.receiveShadow=false;}});
    this.buildBeams();this.root.add(this.beams);
    const data=new Float32Array(ART.ambientCount*3);
    for(let i=0;i<ART.ambientCount;i++){data[i*3]=(i*17.31)%34-1;data[i*3+1]=3+(i*7.71)%12;data[i*3+2]=-1.2-(i*3.17)%5;}
    const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.BufferAttribute(data,3));
    const moteMat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{opacity:{value:ART.ambientOpacity}},
      vertexShader:`void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=2.5;}`,
      fragmentShader:`uniform float opacity;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(.38,.8,1.,pow(max(0.,1.-d),2.)*opacity);}`});
    this.motes=new T.Points(geometry,moteMat);this.root.add(this.motes);
    const portalMaterial=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{time:{value:0}},
      vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 vUv;uniform float time;void main(){vec2 p=(vUv-.5)*2.;float r=length(p);float a=atan(p.y,p.x);float ring=exp(-pow((r-.63)*16.,2.));float spiral=pow(.5+.5*sin(a*5.-time*1.8+r*12.),6.)*ring;float haze=exp(-r*r*5.)*.12;gl_FragColor=vec4(vec3(.28,1.,.65)*(1.3+spiral*2.),ring*.18+spiral*.32+haze);}`});
    this.portal=new T.Mesh(new T.PlaneGeometry(1.75,1.9),portalMaterial);this.root.add(this.portal);
  }
  private buildBeams(){
    for(const [x,y,w,h,angle,color]of [[3,10,2,15,-.35,0x398cff],[16,11,3,13,.25,0x836eff],[29,10,2.6,15,-.28,0x43d9df]]){
      const material=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,uniforms:{tint:{value:new T.Color(color)},opacity:{value:ART.beamOpacity*.9}},
        vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader:`varying vec2 vUv;uniform vec3 tint;uniform float opacity;void main(){float a=pow(sin(vUv.x*3.141593),3.)*smoothstep(0.,.4,vUv.y)*(1.-smoothstep(.76,1.,vUv.y));gl_FragColor=vec4(tint,a*opacity);}`});
      const beam=new T.Mesh(new T.PlaneGeometry(w,h),material);beam.position.set(x,y,-1.2);beam.rotation.z=angle;this.beams.add(beam);
    }
  }
  update(dt:number,options:ArtPreferences){
    if(options.ambientMotion)this.elapsed+=dt;
    const time=this.elapsed;
    this.minerals.update(dt,options);
    this.celestial?.update(dt,options);
    this.halo.rotation.z=time*ART.haloSpin;
    this.motes.position.y=Math.sin(time*ART.ambientSpeed)*.3;
    this.motes.visible=options.enhancedEffects;
    this.beams.visible=options.enhancedEffects&&options.quality==='high';
    this.portal.visible=options.enhancedEffects&&this.goalVisible;this.portal.material.uniforms.time.value=time;
    this.glowMaterials.forEach((m,i)=>{m.emissiveIntensity=this.baselineIntensity[i]*(options.ambientMotion?1+Math.sin(time*.7+i)*ART.crystalPulse:1);});
  }
  placeExit(x:number,y:number,visible=true){this.goalVisible=visible;this.portal.position.set(x,y,-.2);if(!visible)this.portal.visible=false;}
}
