import * as T from 'three';
import {ART,type ArtPreferences} from './presentation';
import {RING_GLSL} from './celestial-ring';

export interface CelestialProfile{kind:'ringed'|'moon';x:number;y:number;radius:number;seed:number;}
const C=()=>ART.celestial;
const hash=(n:number)=>{const f=Math.sin(n*127.1+21.7)*43758.5453;return f-Math.floor(f);};
const vertex='varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const noise=`float hash(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float noise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}`;

/** Distant scenery only: no world reference, collider, RNG, event or input ownership. */
export class CelestialBackdrop{
 readonly root=new T.Group();
 readonly planet:T.Mesh<T.PlaneGeometry,T.ShaderMaterial>;
 readonly stars:T.Points<T.BufferGeometry,T.ShaderMaterial>;
 readonly streak:T.Mesh<T.PlaneGeometry,T.ShaderMaterial>;
 readonly meteor:T.Mesh;
 private time=0;
 private extent:T.Vector2;
 get elapsed(){return this.time;}
 constructor(readonly profile:CelestialProfile){
  const {kind,radius,seed}=profile,moon=kind==='moon';this.root.name='distant-'+kind;
  this.extent=new T.Vector2(moon?2.3:4.6,moon?2.3:3.6);
  const craters:T.Vector4[]=[];
  for(let i=0;i<C().craters;i++){
   const x=(hash(seed+i*7)-.5)*1.75,y=(hash(seed+i*13+9)-.5)*1.75,z=Math.sqrt(Math.max(.025,1-x*x-y*y));
   const n=new T.Vector3(x,y,z).normalize();craters.push(new T.Vector4(n.x,n.y,n.z,.055+hash(i*31+seed)*.15));
  }
  const material=new T.ShaderMaterial({transparent:true,depthWrite:false,toneMapped:false,
   uniforms:{extent:{value:this.extent},clock:{value:0},moon:{value:moon?1:0},craters:{value:craters},opacity:{value:C().opacity*(moon?1:.82)}},vertexShader:vertex,
   fragmentShader:`varying vec2 vUv;uniform vec2 extent;uniform float clock;uniform float moon;uniform float opacity;uniform vec4 craters[${C().craters}];${noise}
   ${RING_GLSL}
   void main(){
    vec2 p=(vUv-.5)*extent;float r=length(p);float disc=1.-smoothstep(.991,1.004,r);
    vec3 n=vec3(p,sqrt(max(0.,1.-r*r))),light=normalize(vec3(-.72,.55,.68));
    float spin=clock*${C().spin.toFixed(4)},cs=cos(spin),sn=sin(spin);vec3 local=vec3(cs*n.x+sn*n.z,n.y,-sn*n.x+cs*n.z);
    float grain=noise(local*38.)*.5+noise(local*83.)*.25;
    vec3 surface,normal=n;
    if(moon>.5){
     vec3 pert=local;float basin=0.,rim=0.;
     for(int i=0;i<${C().craters};i++){
      vec3 delta=local-craters[i].xyz;float d=length(delta),q=d/craters[i].w;
      if(q<1.5){float bowl=exp(-q*q*3.5),lip=exp(-pow((q-.94)*8.,2.));
       basin+=bowl*.26;rim+=lip*.11;vec3 tangent=delta-local*dot(local,delta);
       pert-=tangent/max(d,.001)*(.45*q*bowl-1.3*(q-.94)*lip);}
     }
     normal=normalize(vec3(cs*pert.x-sn*pert.z,pert.y,sn*pert.x+cs*pert.z));
     float maria=smoothstep(.32,.71,noise(local*3.4+vec3(4.,1.,2.)));
     surface=mix(vec3(.20,.25,.34),vec3(.47,.51,.57),maria)*(1.-basin+rim)*( .82+grain*.33);
    }else{
     float bands=sin(local.y*19.+noise(local*6.)*.9)*.5+.5;
     float silk=sin(local.y*135.+noise(local*17.))* .015;
     surface=mix(vec3(.27,.26,.26),vec3(.59,.49,.34),bands*.65+noise(local*9.)*.22)+silk;
    }
    float day=smoothstep(-.16,.64,dot(normal,light));float limb=pow(max(0.,1.-n.z),3.);
    vec3 color=surface*(.08+day*.83);color+=vec3(.15,.22,.31)*limb*day*.16;
    float alpha=disc;
    if(moon<.5){
     color*=1.-ringShadowOnPlanet(n,light,ringNormal())*.68;
     vec4 rings=composeRings(p,color,disc,light);color=rings.rgb;alpha=rings.a;
    }
    float air=exp(-pow((r-1.012)*46.,2.))*day*(1.-disc)*.12;
    color+=vec3(.17,.28,.42)*air;alpha=max(alpha,air);
    if(alpha<.002)discard;
    gl_FragColor=vec4(color*opacity,alpha);
   }`});
  this.planet=new T.Mesh(new T.PlaneGeometry(this.extent.x*radius,this.extent.y*radius),material);
  this.place(this.planet,profile.x,profile.y,-8.5);this.planet.renderOrder=-2;this.root.add(this.planet);
  const positions=new Float32Array(C().stars*3),seeds=new Float32Array(C().stars);
  for(let i=0;i<C().stars;i++){const z=-15.1;positions[i*3]=1+hash(i*7+seed)*30-.22*z;positions[i*3+1]=7+hash(i*17+seed)*10-.3*z;positions[i*3+2]=z;seeds[i]=hash(i+seed);}
  const starGeo=new T.BufferGeometry();starGeo.setAttribute('position',new T.BufferAttribute(positions,3));starGeo.setAttribute('seed',new T.BufferAttribute(seeds,1));
  this.stars=new T.Points(starGeo,new T.ShaderMaterial({transparent:true,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending,
   uniforms:{clock:{value:0}},vertexShader:'attribute float seed;varying float vSeed;void main(){vSeed=seed;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=1.+seed*1.6;}',
   fragmentShader:'varying float vSeed;uniform float clock;void main(){float r=length(gl_PointCoord-.5)*2.;float a=exp(-r*r*5.)*(.15+vSeed*.24)*(1.+sin(clock*.37+vSeed*51.)*.07);gl_FragColor=vec4(.45,.59,.75,a);}'}));this.root.add(this.stars);
  this.streak=new T.Mesh(new T.PlaneGeometry(C().tail,.11),new T.ShaderMaterial({transparent:true,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending,
   uniforms:{power:{value:0},warm:{value:0}},vertexShader:vertex,
   fragmentShader:'varying vec2 vUv;uniform float power;uniform float warm;void main(){float core=exp(-pow((vUv.y-.5)*14.,2.));float tail=pow(vUv.x,2.4);float head=exp(-pow((vUv.x-.96)*35.,2.));vec3 c=mix(vec3(.39,.58,.79),vec3(.78,.60,.39),warm);gl_FragColor=vec4(c,(core*tail*.5+head*.4)*power);}'}));
  this.stars.renderOrder=-3;
  this.streak.rotation.z=Math.atan2(-.2,-1);this.streak.renderOrder=-1;this.streak.visible=false;this.root.add(this.streak);
  this.meteor=new T.Mesh(new T.IcosahedronGeometry(.065,0),new T.MeshBasicMaterial({color:0x7d8c9a,transparent:true,opacity:.45,fog:false}));this.meteor.visible=false;this.root.add(this.meteor);
 }
 private place(o:T.Object3D,x:number,y:number,z:number){o.position.set(x-.22*z,y-.3*z,z);}
 update(dt:number,options:ArtPreferences){
  const moving=options.ambientMotion&&!options.reduceMotion;
  if(moving)this.time+=Math.max(0,Math.min(.05,dt));
  this.planet.material.uniforms.clock.value=this.time;this.stars.material.uniforms.clock.value=this.time;
  const first=C().first+hash(this.profile.seed)*1.5,age=this.time-first;
  const cycle=Math.floor(Math.max(0,age)/C().interval),local=age-cycle*C().interval;
  const active=moving&&options.enhancedEffects&&age>=0&&local<C().duration;
  this.streak.visible=active;this.meteor.visible=active&&cycle%2===1;
  if(active){
   const t=local/C().duration,x=26-hash(cycle+this.profile.seed)*8-t*16,y=13.0-t*3.2;
   const power=Math.sin(Math.PI*t)*C().meteorOpacity;
   this.place(this.streak,x+1.47,y+.294,-8.3);this.streak.material.uniforms.power.value=power;this.streak.material.uniforms.warm.value=cycle%2;
   this.place(this.meteor,x,y,-8.28);this.meteor.rotation.set(this.time*.7,this.time*.9,0);
  }
 }
}
