import * as T from 'three';
import {FPS,Z_WARN,zX,TILE,type World} from '../core/sim';
import {ART,type ArtPreferences} from './presentation';

const F=ART.flight;
const hash=(n:number)=>{const a=Math.sin(n*127.1+31.7)*43758.5453;return a-Math.floor(a);};
const vertex=`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;

/** Source-clock afterimages of an existing projectile. No history, collision or independent movement rule. */
export class FlyingAfterglow {
 readonly root=new T.Group();
 readonly ribbon:T.Mesh<T.PlaneGeometry,T.ShaderMaterial>;
 readonly echoes:T.InstancedMesh<T.PlaneGeometry,T.ShaderMaterial>;
 readonly particles:T.Points<T.BufferGeometry,T.ShaderMaterial>;
 private echoFade=new T.InstancedBufferAttribute(new Float32Array(F.echoes),1);
 private positions=new Float32Array(F.particles*3);
 private particleFade=new T.BufferAttribute(new Float32Array(F.particles),1);
 private dummy=new T.Object3D();
 length=0;
 constructor(readonly index:number,readonly dir:number,private height:number,private bodyLength:number){
  this.root.name='flying-neon-afterglow';this.root.visible=false;
  this.ribbon=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,toneMapped:false,
   uniforms:{direction:{value:dir},clock:{value:0},power:{value:0}},vertexShader:vertex,
   fragmentShader:`varying vec2 vUv;uniform float direction;uniform float clock;uniform float power;
   void main(){float u=direction>0.?1.-vUv.x:vUv.x;float taper=max(.04,1.-u);float y=(vUv.y-.5)*2./taper;
    float haze=exp(-y*y*4.)*.2,core=exp(-y*y*75.)*.36;
    float curl=sin(u*13.-clock*2.)*.075;
    float thread=exp(-pow((y-curl-.27)*30.,2.))+exp(-pow((y+curl+.27)*30.,2.));
    float endFade=smoothstep(0.,.06,u)*pow(1.-u,1.35);
    vec3 tint=mix(vec3(.25,.7,1.8),vec3(1.7,.3,2.2),1.-u);
    gl_FragColor=vec4(tint,(haze+core+thread*.16)*endFade*power*${F.ribbonOpacity.toFixed(3)});
   }`}));
  this.ribbon.position.z=-.025;this.root.add(this.ribbon);
  const echoGeometry=new T.PlaneGeometry(1,1);echoGeometry.setAttribute('echoFade',this.echoFade);
  this.echoes=new T.InstancedMesh(echoGeometry,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,toneMapped:false,
   uniforms:{direction:{value:dir}},
   vertexShader:`attribute float echoFade;varying float vFade;varying vec2 vUv;void main(){vUv=uv;vFade=echoFade;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 vUv;varying float vFade;uniform float direction;
   float segment(vec2 p,vec2 a,vec2 b){vec2 d=b-a;return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.));}
   void main(){vec2 p=vUv-.5;p.x*=direction;vec2 a=vec2(-.47,-.47),b=vec2(-.47,.47),c=vec2(.47,0.);float d=min(segment(p,a,b),min(segment(p,b,c),segment(p,c,a)));float line=exp(-d*d/.00012)+exp(-d*d/.0013)*.2;gl_FragColor=vec4(.65,.65,1.8,line*vFade);}`
  }),F.echoes);this.echoes.instanceMatrix.setUsage(T.DynamicDrawUsage);this.echoes.frustumCulled=false;this.root.add(this.echoes);
  const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.BufferAttribute(this.positions,3).setUsage(T.DynamicDrawUsage));geometry.setAttribute('fade',this.particleFade);
  const seeds=Float32Array.from({length:F.particles},(_,i)=>hash(i+index*73));geometry.setAttribute('seed',new T.BufferAttribute(seeds,1));
  this.particles=new T.Points(geometry,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,
   uniforms:{},vertexShader:`attribute float seed;attribute float fade;varying float vFade;varying float vSeed;void main(){vFade=fade;vSeed=seed;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=${F.particleMinSize.toFixed(3)}+seed*${F.particleSizeRange.toFixed(3)};}`,
   fragmentShader:`varying float vFade;varying float vSeed;void main(){vec2 p=(gl_PointCoord-.5)*2.;float r=dot(p,p);float glow=exp(-r*4.)*.5+step(max(abs(p.x),abs(p.y)),.34)*.5;vec3 tint=mix(vec3(.3,1.5,2.),vec3(1.8,.6,2.2),vSeed);gl_FragColor=vec4(tint,glow*vFade);}`
  }));this.particles.frustumCulled=false;this.root.add(this.particles);
 }
 update(w:World,head:T.Vector3,options:ArtPreferences){
  const tick=w.zt[this.index],elapsed=Math.max(0,tick-Z_WARN)/FPS;
  const speed=Math.abs(zX(this.dir,Z_WARN+FPS)-zX(this.dir,Z_WARN))/TILE;
  const duration=Math.min(F.life,F.maxLength/speed),ramp=Math.min(1,elapsed/F.ramp);
  this.length=Math.min(F.maxLength,speed*Math.min(elapsed,F.life));
  this.root.visible=options.enhancedEffects&&!options.reduceMotion&&tick>Z_WARN&&this.length>0;
  if(!this.root.visible){this.length=0;return;}
  this.root.position.copy(head);this.root.position.x-=this.dir*this.bodyLength/2;
  this.ribbon.position.x=-this.dir*this.length/2;this.ribbon.scale.set(this.length,F.width,1);
  this.ribbon.material.uniforms.clock.value=options.ambientMotion?elapsed:0;this.ribbon.material.uniforms.power.value=ramp;
  for(let i=0;i<F.echoes;i++){
   const fraction=(i+1)/(F.echoes+1),age=Math.min(elapsed,duration)*fraction;
   const distance=(zX(this.dir,tick)-zX(this.dir,Math.max(Z_WARN,tick-age*FPS)))/TILE;
   const scale=1-fraction*.3;
   this.dummy.position.set(this.dir*this.bodyLength/2-distance,0,-.04-i*.005);this.dummy.scale.set(this.bodyLength*scale,this.height*scale,1);this.dummy.updateMatrix();this.echoes.setMatrixAt(i,this.dummy.matrix);
   this.echoFade.setX(i,F.echoOpacity*(1-fraction)**1.5*ramp);
  }
  this.echoFade.needsUpdate=true;this.echoes.instanceMatrix.needsUpdate=true;
  this.particles.visible=options.ambientMotion;
  const count=options.quality==='high'?F.particles:F.balancedParticles;this.particles.geometry.setDrawRange(0,count);
  for(let i=0;i<F.particles;i++){
   const seed=hash(i+this.index*73),age=((seed+elapsed/duration)%1)*duration;
   const past=tick-age*FPS,distance=(zX(this.dir,tick)-zX(this.dir,Math.max(Z_WARN,past)))/TILE;
   const fraction=age/duration;
   const offset=i*3;this.positions[offset]=-distance;this.positions[offset+1]=Math.sin(seed*53.+fraction*5.)*F.particleSpread*(.25+fraction);this.positions[offset+2]=.02+seed*.045;
   this.particleFade.setX(i,past>=Z_WARN?Math.sin(Math.PI*fraction)*(1-fraction)*F.particleOpacity*ramp:0);
  }
  this.particles.geometry.getAttribute('position').needsUpdate=true;this.particleFade.needsUpdate=true;
 }
 dispose(){this.echoes.dispose();}
}
