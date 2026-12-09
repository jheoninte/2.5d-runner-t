import * as T from 'three';
import {ART,type ArtPreferences} from './presentation';
import {materials} from './materials';
import type {Robot} from './robot';
import type {World} from '../core/sim';

const C=ART.transport;
const smooth=(a:number,b:number,t:number)=>{const u=T.MathUtils.clamp((t-a)/(b-a),0,1);return u*u*(3-2*u);};
const hash=(n:number)=>{const x=Math.sin(n*127.1+61.7)*43758.5453;return x-Math.floor(x);};

/** One actor-only surface dissolve, synchronized to ExitRadiance's existing arrival clock. */
export class ExitTransport {
  readonly root=new T.Group();
  readonly particles:T.Points<T.BufferGeometry,T.ShaderMaterial>;
  private beam:T.Mesh<T.PlaneGeometry,T.ShaderMaterial>;
  private scan:T.Mesh<T.PlaneGeometry,T.ShaderMaterial>;
  private ring:T.Mesh<T.TorusGeometry,T.MeshBasicMaterial>;
  private anchor=new T.Vector3();
  private origins=new Float32Array(C.particles*3);
  private seeds=new Float32Array(C.particles*3);
  private surfaces:{mesh:T.Mesh;castShadow:boolean}[]=[];
  private originalTransparency=new Map<T.Material,boolean>();
  private wasWon=false;
  readonly uniforms={cut:{value:-1},charge:{value:0},alpha:{value:1},foot:{value:0},height:{value:C.height}};
  remnant=1;
  constructor(private robot:Robot){
    const shared=new Set<T.Material>(Object.values(materials)),copies=new Map<T.Material,T.Material>();
    robot.root.traverse(o=>{
      if(!(o instanceof T.Mesh))return;
      this.surfaces.push({mesh:o,castShadow:o.castShadow});
      const wrap=(source:T.Material)=>{
        let material=source;
        if(shared.has(source)){material=copies.get(source)??source.clone();copies.set(source,material);}
        if(this.originalTransparency.has(material))return material;
        this.originalTransparency.set(material,material.transparent);
        const compile=source.onBeforeCompile,key=source.customProgramCacheKey();
        material.onBeforeCompile=(shader,renderer)=>{
          compile.call(material,shader,renderer);
          Object.assign(shader.uniforms,{transportCut:this.uniforms.cut,transportCharge:this.uniforms.charge,
            transportAlpha:this.uniforms.alpha,transportFoot:this.uniforms.foot,transportHeight:this.uniforms.height});
          shader.vertexShader='varying vec3 vTransportWorld;\n'+shader.vertexShader.replace('#include <project_vertex>',
            '#include <project_vertex>\nvTransportWorld=(modelMatrix*vec4(transformed,1.)).xyz;');
          shader.fragmentShader=`varying vec3 vTransportWorld;uniform float transportCut;uniform float transportCharge;uniform float transportAlpha;uniform float transportFoot;uniform float transportHeight;\n`+shader.fragmentShader.replace('#include <opaque_fragment>',`#include <opaque_fragment>
            float transportY=(vTransportWorld.y-transportFoot)/transportHeight;
            vec3 cell=floor(vTransportWorld*vec3(65.,83.,61.));
            float noise=fract(sin(dot(cell,vec3(12.9898,78.233,41.317)))*43758.5453);
            float front=transportCut+(noise-.5)*${C.grain.toFixed(3)};
            if(transportCut>-.5 && transportY<front)discard;
            float edge=transportCut>-.5 ? 1.-smoothstep(0.,${C.edgeWidth.toFixed(3)},transportY-front) : 0.;
            gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.55,1.55,1.9),transportCharge*.56)+vec3(.55,2.1,2.7)*edge;
            gl_FragColor.a*=transportAlpha;`);
        };
        material.customProgramCacheKey=()=>key+'-actor-transport-v1';material.needsUpdate=true;
        return material;
      };
      o.material=Array.isArray(o.material)?o.material.map(wrap):wrap(o.material);
    });
    for(let i=0;i<C.particles;i++)this.seeds.set([hash(i+3),hash(i+19),hash(i+73)],i*3);
    const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.BufferAttribute(this.origins,3).setUsage(T.DynamicDrawUsage));geometry.setAttribute('seed',new T.BufferAttribute(this.seeds,3));
    const particleMaterial=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,
      uniforms:{age:{value:-1},power:{value:0}},
      vertexShader:`attribute vec3 seed;uniform float age;uniform float power;varying float vAlpha;varying vec3 vTint;void main(){
        float release=${C.charge.toFixed(3)}+clamp(position.y/${C.height.toFixed(3)},0.,1.)*${(C.dissolveEnd-C.charge).toFixed(3)};
        float t=max(0.,age-release);float life=clamp(t/${C.particleLife.toFixed(3)},0.,1.);
        vec3 p=position;p.x*=1.-smoothstep(0.,1.,life)*.92;p.x+=sin(seed.x*31.+life*7.)*.04*life;
        p.y+=t*${C.particleRise.toFixed(3)}+t*t*2.1;p.z+=sin(seed.y*21.+life*5.)*.08*life;
        vAlpha=step(release,age)*smoothstep(0.,.07,t)*(1.-smoothstep(.3,1.,life))*power;
        vTint=mix(vec3(.22,.9,1.6),vec3(1.8,2.4,2.5),seed.z);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);gl_PointSize=(1.2+seed.x*1.8)*(1.-life*.65);
      }`,fragmentShader:`varying float vAlpha;varying vec3 vTint;void main(){vec2 p=(gl_PointCoord-.5)*2.;float a=exp(-dot(p,p)*3.7)*(1.-smoothstep(.65,1.,length(p)));gl_FragColor=vec4(vTint,a*vAlpha);}`});
    this.particles=new T.Points(geometry,particleMaterial);this.particles.frustumCulled=false;this.root.add(this.particles);
    const vertex=`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
    const beamMaterial=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,
      uniforms:{power:{value:0},age:{value:0}},vertexShader:vertex,
      fragmentShader:`varying vec2 vUv;uniform float power;uniform float age;void main(){float x=(vUv.x-.5)*2.;float column=exp(-x*x*7.);float filaments=pow(.5+.5*cos(x*39.+sin(vUv.y*9.-age*3.)*.7),12.);float ends=smoothstep(0.,.08,vUv.y)*(1.-smoothstep(.6,1.,vUv.y));gl_FragColor=vec4(.38,1.2,1.8,column*ends*(.4+filaments*.6)*power*${C.beamOpacity.toFixed(3)});}`});
    this.beam=new T.Mesh(new T.PlaneGeometry(C.beamWidth,C.beamHeight),beamMaterial);this.beam.position.set(0,C.beamHeight/2,.58);this.root.add(this.beam);
    this.scan=new T.Mesh(new T.PlaneGeometry(1.12,.2),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,
      uniforms:{power:{value:0}},vertexShader:vertex,fragmentShader:`varying vec2 vUv;uniform float power;void main(){vec2 p=(vUv-.5)*2.;float a=exp(-p.y*p.y*18.)*pow(max(0.,1.-p.x*p.x),2.);gl_FragColor=vec4(.6,1.6,2.1,a*power*.45);}`}));
    this.scan.position.z=.64;this.root.add(this.scan);
    this.ring=new T.Mesh(new T.TorusGeometry(.48,.012,6,64),new T.MeshBasicMaterial({color:0x9aefff,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));
    this.ring.rotation.x=Math.PI/2;this.ring.position.set(0,.03,.1);this.root.add(this.ring);this.root.visible=false;
  }
  private capture(){
    this.robot.root.updateMatrixWorld(true);this.anchor.copy(this.robot.root.position);if(this.robot.root.scale.y<0)this.anchor.y-=C.height;this.root.position.copy(this.anchor);
    this.uniforms.foot.value=this.anchor.y;
    const triangles:number[][]=[],weights:number[]=[];let total=0;
    const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),ab=new T.Vector3(),ac=new T.Vector3();
    for(const {mesh} of this.surfaces){
      const p=mesh.geometry.getAttribute('position'),index=mesh.geometry.index,n=index?.count??p.count;
      for(let i=0;i+2<n;i+=3){
        a.fromBufferAttribute(p,index?index.getX(i):i).applyMatrix4(mesh.matrixWorld).sub(this.anchor);
        b.fromBufferAttribute(p,index?index.getX(i+1):i+1).applyMatrix4(mesh.matrixWorld).sub(this.anchor);
        c.fromBufferAttribute(p,index?index.getX(i+2):i+2).applyMatrix4(mesh.matrixWorld).sub(this.anchor);
        const area=ab.subVectors(b,a).cross(ac.subVectors(c,a)).length()*.5;if(area<1e-9)continue;
        total+=area;weights.push(total);triangles.push([...a.toArray(),...b.toArray(),...c.toArray()]);
      }
    }
    for(let i=0;i<C.particles;i++){
      const target=hash(i+137)*total;let lo=0,hi=weights.length-1;
      while(lo<hi){const mid=(lo+hi)>>1;if(weights[mid]<target)lo=mid+1;else hi=mid;}
      const tri=triangles[lo];if(!tri)continue;
      const u=Math.sqrt(hash(i+211)),v=hash(i+293);
      for(let k=0;k<3;k++)this.origins[i*3+k]=tri[k]*(1-u)+tri[k+3]*u*(1-v)+tri[k+6]*u*v;
    }
    this.particles.geometry.getAttribute('position').needsUpdate=true;
  }
  update(age:number,w:World,options:ArtPreferences){
    if(w.won&&!this.wasWon)this.capture();this.wasWon=w.won;
    const active=w.won&&age>=0&&options.enhancedEffects&&!w.dead;
    const t=active?age:0,reduced=options.reduceMotion;
    this.uniforms.cut.value=active&&!reduced?smooth(C.charge,C.dissolveEnd,t)*1.15-.08:-1;
    this.uniforms.charge.value=active?(options.flashes?1:.2)*smooth(0,C.charge,t)*(1-smooth(C.dissolveEnd,C.end,t)):0;
    this.uniforms.alpha.value=active&&reduced?1-smooth(C.charge,C.dissolveEnd,t):1;
    this.robot.root.visible=!w.dead&&(!active||t<C.vanish);
    this.remnant=active?1-smooth(.46,C.dissolveEnd,t):1;
    for(const [m,transparent]of this.originalTransparency){
      const want=transparent||(active&&reduced);if(m.transparent!==want){m.transparent=want;m.needsUpdate=true;}
    }
    for(const s of this.surfaces)s.mesh.castShadow=active?false:s.castShadow;
    this.root.visible=active&&!reduced&&t<C.end;
    const power=active?smooth(0,C.charge,t)*(1-smooth(.55,C.end,t)):0;
    this.beam.material.uniforms.power.value=power;this.beam.material.uniforms.age.value=t;
    this.scan.material.uniforms.power.value=power*(1-smooth(.6,C.vanish,t));
    this.scan.position.y=Math.max(0,this.uniforms.cut.value)*C.height;
    this.ring.material.opacity=power*.45;this.ring.scale.setScalar(1+smooth(0,C.end,t)*.5);
    this.particles.material.uniforms.age.value=active?t:-1;this.particles.material.uniforms.power.value=options.flashes?1:.4;
    this.particles.geometry.setDrawRange(0,options.quality==='high'?C.particles:C.balancedParticles);
  }
}
