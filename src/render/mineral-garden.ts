import * as T from 'three';
import {ART,type ArtPreferences} from './presentation';
import {batchStatic} from './materials';

const M=ART.minerals;
const hash=(n:number)=>{const a=Math.sin(n*127.1+311.7)*43758.5453;return a-Math.floor(a);};
import {BASE_MINERAL_SITES,type MineralSite} from './stage-art-profile';

/** Unequal mineral outcrops. Every root penetrates a physical socket on a continuous rock mass. */
export class MineralGarden {
  readonly root=new T.Group();
  readonly sites:{definition:MineralSite;support:T.Mesh;art:T.Group;roots:{point:T.Vector3;socket:T.Mesh;height:number;tilt:number;facets:number}[]}[]=[];
  readonly particles:T.Points<T.BufferGeometry,T.ShaderMaterial>;
  private sheen:T.ShaderMaterial;
  private glows=new T.Group();
  private clock=0;
  constructor(sites:readonly MineralSite[]=BASE_MINERAL_SITES, facetedFinish=false){
    const stone=new T.MeshStandardMaterial({color:0x182a3d,roughness:.92,metalness:.07,flatShading:true,envMapIntensity:.24});
    const chips=new T.Group();this.root.add(chips);
    const glass=[0x81d8e8,0x8cbaed,0x67cfc4].map(color=>new T.MeshPhysicalMaterial({color,transparent:true,opacity:M.shellOpacity,
      depthWrite:false,metalness:.04,roughness:.13,clearcoat:1,clearcoatRoughness:.09,ior:1.46,envMapIntensity:1.15,
      emissive:color,emissiveIntensity:M.emission,vertexColors:true,side:T.FrontSide}));
    const nearGlass=glass.map(m=>{const c=m.clone();c.opacity=M.foregroundOpacity;return c;});
    const inner=new T.MeshStandardMaterial({color:0x74d5df,emissive:0x4fbacb,emissiveIntensity:.5,roughness:.25,
      transparent:true,opacity:.28,depthWrite:false,flatShading:true});
    this.sheen=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.FrontSide,
      uniforms:{clock:{value:0},power:{value:1}},
      vertexShader:`varying vec3 vNormal;varying vec3 vEye;varying vec3 vWorld;void main(){vec4 view=modelViewMatrix*vec4(position,1.);vNormal=normalize(normalMatrix*normal);vEye=-view.xyz;vWorld=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*view;}`,
      fragmentShader:`uniform float clock;uniform float power;varying vec3 vNormal;varying vec3 vEye;varying vec3 vWorld;void main(){float rim=pow(1.-abs(dot(normalize(vNormal),normalize(vEye))),3.);float band=pow(max(0.,sin(vWorld.y*2.8-vWorld.x*.6-clock)),36.);float face=max(0.,dot(normalize(vNormal),normalize(vec3(-.4,.7,1.))));float a=(rim*.11+band*face*.19)*power;gl_FragColor=vec4(vec3(.36,.91,1.15),a);}`});
    const glowMaterial=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      uniforms:{opacity:{value:M.glowOpacity}},vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 vUv;uniform float opacity;void main(){vec2 p=(vUv-.5)*2.;float a=exp(-dot(p,p)*4.)*(1.-smoothstep(.65,1.,length(p)));gl_FragColor=vec4(.18,.7,.84,a*opacity);}`});
    const facetsMaterial = facetedFinish ? new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,fog:false}) : undefined;
    this.root.add(this.glows);
    for(const site of sites){
      const direction=site.ceiling?-1:1;
      const bottom=site.ceiling?site.y-.12:site.front?-2.6:-1;
      const top=site.ceiling?20:site.y+.12;
      const support=new T.Mesh(this.rock(site.width*1.3,top-bottom,site.seed),stone);
      support.position.set(site.x,bottom,site.z-.08);this.root.add(support);
      const cluster=new T.Group();this.root.add(cluster);
      const record={definition:site,support,art:cluster,roots:[] as {point:T.Vector3;socket:T.Mesh;height:number;tilt:number;facets:number}[]};this.sites.push(record);
      for(let i=0;i<site.count;i++){
        const seed=site.seed+i*13,angle=hash(seed)*Math.PI*2,spread=i===0?0:(.2+hash(seed+1)*.65)*site.width;
        const root=new T.Vector3(site.x+Math.cos(angle)*spread,site.y,site.z+Math.sin(angle)*spread*.48);
        const height=site.height*(i===0?1:.2+hash(seed+2)*.57),radius=height*(.095+hash(seed+3)*.09);
        const tilt=(hash(seed+4)-.5)*.9,facets=5+(seed%3);
        const hue = facetedFinish ? new T.Color(site.ceiling && site.x > 9 ? 0xb5a4ff : 0x88dbff) : undefined;
        const geometry=this.shard(height,radius,facets,seed,hue);
        const stoneRoot=new T.Mesh(new T.IcosahedronGeometry(1,1),stone);
        stoneRoot.position.copy(root);stoneRoot.position.y+=direction*.03;
        stoneRoot.scale.set(radius*1.65,.14,radius*1.5);this.root.add(stoneRoot);
        record.roots.push({point:root,socket:stoneRoot,height,tilt,facets});
        const crystal=new T.Group();crystal.position.copy(root);crystal.rotation.set((hash(seed+5)-.5)*.28,hash(seed+6)*Math.PI,site.ceiling?Math.PI+tilt:tilt);cluster.add(crystal);
        const shell = new T.Mesh(geometry, facetsMaterial ?? (site.front?nearGlass:glass)[(site.seed+i)%glass.length]);
        shell.renderOrder=site.front?4:0;crystal.add(shell);
        if (!facetedFinish) {
          const heart=new T.Mesh(geometry,inner);heart.scale.set(.36,.85,.36);heart.position.y=height*.025;crystal.add(heart);
          const shimmer=new T.Mesh(geometry,this.sheen);shimmer.scale.setScalar(1.002);shimmer.renderOrder=site.front?5:1;crystal.add(shimmer);
        }
        for(let chip=0;chip<3;chip++){
          const a=hash(seed+chip+30)*Math.PI*2,r=radius*(1.1+hash(seed+chip+50));
          const fragment=new T.Mesh(new T.IcosahedronGeometry(1,0),stone);fragment.position.set(root.x+Math.cos(a)*r,site.y-direction*.03,root.z+Math.sin(a)*r);
          fragment.scale.set(.05+radius*.26,.05+hash(seed+chip)*.07,.05+radius*.18);fragment.rotation.set(a,a*.3,a*.7);chips.add(fragment);
        }
      }
      batchStatic(cluster);
      const haze=new T.Mesh(new T.PlaneGeometry(site.width*3.6,site.height*1.8),glowMaterial);haze.position.set(site.x,site.y+direction*site.height*.32,site.z+.6);this.glows.add(haze);
    }
    batchStatic(chips);
    const data=new Float32Array(M.particles*3),seeds=new Float32Array(M.particles*2);
    for(let i=0;i<M.particles;i++){
      const site=sites[(i*7)%sites.length],seed=hash(i+61);
      data.set([site.x+(hash(i+3)-.5)*site.width*2.1,site.y+(site.ceiling?-1:1)*(.18+seed*site.height),site.z+.4+(hash(i+7)-.5)*.7],i*3);
      seeds.set([hash(i+31),site.ceiling?-1:1],i*2);
    }
    const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.BufferAttribute(data,3));geometry.setAttribute('seed',new T.BufferAttribute(seeds,2));
    const particlesMaterial=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      uniforms:{clock:{value:0},drift:{value:M.drift}},
      vertexShader:`attribute vec2 seed;uniform float clock;uniform float drift;varying float vAlpha;void main(){vec3 p=position;float cycle=fract(seed.x+clock*drift);p.y+=sin(cycle*6.283185)*.23*seed.y;p.x+=sin(clock*.4+seed.x*37.)*.12;vAlpha=.2+pow(max(0.,sin(clock*.63+seed.x*53.)),8.)*.45;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);gl_PointSize=1.5+seed.x*2.4;}`,
      fragmentShader:`varying float vAlpha;void main(){vec2 p=(gl_PointCoord-.5)*2.;float a=exp(-dot(p,p)*4.5);float cross=(exp(-abs(p.x)*18.)+exp(-abs(p.y)*18.))*.16;gl_FragColor=vec4(.46,1.,1.2,(a*.55+cross)*vAlpha);}`});
    this.particles=new T.Points(geometry,particlesMaterial);this.particles.frustumCulled=false;this.root.add(this.particles);
    this.root.traverse(o=>{if(o instanceof T.Mesh){o.castShadow=false;o.receiveShadow=false;}});
  }
  private rock(radius:number,height:number,seed:number){
    const positions:number[]=[],n=7,rings:number[][]=[];
    for(let row=0;row<3;row++){
      const ring:number[]=[];for(let i=0;i<n;i++){
        const a=(i/n+(hash(seed+i+30)-.5)*.045)*Math.PI*2;
        const r=radius*(.71+hash(seed+i)*.29)*(row===1?1.12:1);
        const y=row===0?0:row*height/2+(hash(seed+i+73)-.5)*(row===2?.32:.45);
        ring.push(Math.cos(a)*r+(row===1?.12:0),y,Math.sin(a)*r*.7);
      }rings.push(ring);
    }
    const point=(row:number,i:number)=>rings[row].slice((i%n)*3,(i%n)*3+3);
    for(let row=0;row<2;row++)for(let i=0;i<n;i++)positions.push(...point(row,i),...point(row,i+1),...point(row+1,i),...point(row,i+1),...point(row+1,i+1),...point(row+1,i));
    for(let i=0;i<n;i++)positions.push(0,height,0,...point(2,i),...point(2,i+1));
    for(let i=0;i<positions.length;i+=9)for(let k=0;k<3;k++){const t=positions[i+3+k];positions[i+3+k]=positions[i+6+k];positions[i+6+k]=t;}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.computeVertexNormals();return g;
  }
  private shard(height:number,radius:number,facets:number,seed:number,hue?:T.Color){
    const positions:number[]=[],colors:number[]=[],rings:T.Vector3[][]=[];
    for(let row=0;row<2;row++){
      const ring:T.Vector3[]=[];for(let i=0;i<facets;i++){const a=i/facets*Math.PI*2,r=radius*(.82+hash(seed+i)*.2)*(row===0?1:.78);ring.push(new T.Vector3(Math.cos(a)*r,row*height*(.56+hash(seed+10)*.22),Math.sin(a)*r));}rings.push(ring);
    }
    const tip=new T.Vector3(radius*(hash(seed+12)-.5)*.8,height,radius*(hash(seed+13)-.5)*.55);
    const facetColor = new T.Color();
    const glint = new T.Color(0xd9f6ff);
    for(let i=0;i<facets;i++){
      const next=(i+1)%facets,shade=.64+hash(seed+i+17)*.36;
      for(const p of [rings[0][i],rings[0][next],rings[1][i],rings[0][next],rings[1][next],rings[1][i],rings[1][i],rings[1][next],tip]){
        positions.push(p.x,p.y,p.z);
        if (hue) {
          const strength = .26 + hash(seed+i+44) * .83;
          const highlight = p === tip ? .67 : p.y > 0 ? .22 : 0;
          facetColor.copy(hue).multiplyScalar(strength * (p.y > 0 ? 1 : .51)).lerp(glint,highlight);
          colors.push(facetColor.r,facetColor.g,facetColor.b);
        } else colors.push(shade*.86,shade,Math.min(1,shade*1.06));
      }
    }
    for(let i=0;i<positions.length;i+=9)for(let k=0;k<3;k++){const t=positions[i+3+k];positions[i+3+k]=positions[i+6+k];positions[i+6+k]=t;}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();return g;
  }
  update(dt:number,options:ArtPreferences){
    if(options.ambientMotion)this.clock+=dt;
    this.sheen.uniforms.clock.value=this.clock*M.glintSpeed;
    this.sheen.uniforms.power.value=options.enhancedEffects?1:0;
    this.glows.visible=options.enhancedEffects;
    this.particles.visible=options.enhancedEffects&&!options.reduceMotion&&options.ambientMotion;
    this.particles.material.uniforms.clock.value=this.clock;
    this.particles.geometry.setDrawRange(0,options.quality==='high'?M.particles:M.balancedParticles);
  }
}
