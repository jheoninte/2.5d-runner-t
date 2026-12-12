import * as T from 'three';
import { COLS, ROWS, KIND, TILE, H, PW, PH, HS_ARM, Z_WARN, zX, type World } from '../core/sim';
import { box, cylinder, torus, bolt, disposeUnique, batchStatic, materials as m } from './materials';
import { Robot } from './robot';
import { ART, type ArtPreferences } from './presentation';
import {NeonSpike} from './neon-spike';
import {fallingRock} from './falling-rock';
import {RockShatter} from './rock-shatter';
import {goalPose} from './goal-pose';
import {ControlField} from './control-field';
import {TerrainGlitch} from './terrain-glitch';
import {FlyingAfterglow} from './flying-afterglow';
import {StageDevices} from './stage-devices';
import {PortalField} from './portal-field';
import {LaserEmitter} from './laser-emitter';
import {PhasePlatforms} from './phase-platforms';
import {VaultPanels} from './vault-panels';
import {ceilingWalkFace} from './art-surfaces';

export const toX=(x:number)=>x/TILE;
export const toY=(y:number)=>(H-y)/TILE;
const GLITCH_KINDS=new Set<number>([KIND.GHOST,KIND.TRAP,KIND.CRUMBLE,KIND.QDROP]);

export class StageView {
  root=new T.Group();
  readonly lowerCavern = new T.Group();
  robot=new Robot();
  private rescueCue?:T.Group;
  private rescueLife?:T.Mesh;
  private tiles=new Map<number,T.Group>();
  private shells=new Map<number,T.Group>();
  private keys:T.Group[]=[];
  private lasers:LaserEmitter[]=[];
  readonly portals:PortalField;
  private gate:T.Group[]=[];
  private exit=new T.Group();
  private exitLight:T.PointLight;
  private exitBars?:T.Group;
  readonly devices:StageDevices;
  readonly phasePlatforms:PhasePlatforms;
  private hiddenSpikes:T.Group[]=[];
  private flyingSpikes:{projectile:T.Group;lane:T.Mesh;afterglow:FlyingAfterglow}[]=[];
  private fakeDoors:T.Group[]=[];
  private opacity=new Map<T.Group,T.Material[]>();
  private fallIndicators=new Map<number,T.Mesh>();
  private spikeVisuals:NeonSpike[]=[];
  private tripDoors:{root:T.Group;light:T.PointLight}[]=[];
  private backDoors:T.Group[]=[];
  private controlFields:ControlField[]=[];
  private terrainGlitches:TerrainGlitch[]=[];
  readonly rockShatter:RockShatter;
  private readonly vaultPanels?: VaultPanels;

  constructor(private world:World,private detailed=false,vaultFinish=false) {
    if (vaultFinish) this.vaultPanels = new VaultPanels();
    this.lowerCavern.name = 'lower-cavern';
    this.lowerCavern.visible = false;
    if (this.vaultPanels) this.buildLowerCavern(this.vaultPanels);
    this.portals=new PortalField(world);this.root.add(this.portals.root);
    this.phasePlatforms=new PhasePlatforms(world);this.root.add(this.phasePlatforms.root);
    this.devices=new StageDevices(world);this.root.add(this.devices.root);
    this.rockShatter=new RockShatter(world);this.root.add(this.rockShatter.root);
    if(world.lv.challenge.rescueFloor){
      this.rescueCue=new T.Group();this.rescueCue.name='rescue-floor-cue';this.rescueCue.visible=false;this.root.add(this.rescueCue);
      box(this.rescueCue,[.96,.045,1.85],[0,0,-.9],m.teal,.008);
      this.rescueLife=box(this.rescueCue,[.78,.055,.025],[0,-.17,.09],m.teal,.006);
      // Persistent leftward chevrons identify the one safe temporary landing surface.
      for(const x of [-.19,.12])for(const sign of [-1,1]){const mark=box(this.rescueCue,[.19,.027,.025],[x,-.32+sign*.055,.09],m.ivory,.004);mark.rotation.z=sign*.65;}
    }
    const staticArt=new T.Group();this.root.add(staticArt);
    this.root.add(this.robot.root);
    const allowed=new Set('#^FTLKGPE.NHSXftZzRruywdkQqB<>ab12Ds');
    world.lv.rows.forEach((row,r)=>[...row].forEach((ch,c)=>{
      if(!allowed.has(ch))throw Error(`No 3D art coverage for tile ${ch}`);
      const i=r*COLS+c;
      if(world.lv.kind[i]) {
        // Boundary geometry is recessed so the top edge never hides the walk plane.
        const tile=new T.Group();tile.position.set(c+.5,ROWS-r-.5,0);
        (world.lv.kind[i]===KIND.SOLID?staticArt:this.root).add(tile);
        const edge=r===0||!world.lv.kind[(r-1)*COLS+c];
        const floor=detailed&&c>0&&c<COLS-1&&(r>=Math.ceil((world.lv.start.y+PH)/TILE)||(r>0&&edge));
        const wall=detailed&&!floor&&c>0&&c<COLS-1&&r>0;
        const panel = c > 0 && c < COLS - 1 && (r === 0 || r >= ROWS - 2) ? this.vaultPanels : undefined;
        if(world.lv.kind[i]!==KIND.FALLER){
        box(tile,[.99,.99,1.8],[0,0,-.9],world.lv.kind[i]===KIND.GATE?m.brass:floor?m.floor:wall?m.wallBody:m.steel,.06);
        if (panel) panel.add(tile,c,r,r===0);
        else box(tile,[.87,.78,.055],[0,-.035,.022],floor?m.floorPanel:wall?m.wallPanel:m.dark,.06);
        if(edge&&world.lv.kind[i]!==KIND.SPRING&&world.lv.kind[i]!==KIND.BELT){
          box(tile,[.99,.095,1.84],[0,.448,-.9],world.lv.kind[i]===KIND.CRUMBLE?m.brass:floor?m.floorTop:wall?m.wallEdge:m.ivory,.018);
          if (!panel) box(tile,[.8,.025,.02],[0,.42,.063],world.lv.kind[i]===KIND.CRUMBLE?m.red:m.brass,.004);
          if (!panel) for(const x of [-.35,.35])bolt(tile,x,.24,.07);
          if(detailed){
            box(tile,[.72,.022,.025],[0,.399,.076],m.teal,.006);
            box(tile,[.72,.022,.025],[0,.402,-1.8],m.teal,.006);
            for(const z of [-.45,-1.1])box(tile,[.035,.012,.36],[0,.498,z],m.brass,.003);
          }
        }
        if(detailed&&ceilingWalkFace(world.lv,i)){
          box(tile,[.99,.075,1.84],[0,-.46,-.9],m.floorTop,.014);
          box(tile,[.79,.022,.025],[0,-.421,.075],m.brass,.005);
        }
        if(!panel&&detailed&&c%3===1){
          for(const y of [-.19,-.08,.03])box(tile,[.28,.025,.02],[.12,y,.06],m.brass,.004);
          box(tile,[.035,.075,.026],[-.24,-.12,.065],m.teal,.004);
        }
        if(world.lv.kind[i]===KIND.CRUMBLE) {
          for(const x of [-.26,0,.26]){const slash=box(tile,[.09,.65,.025],[x,0,.47],m.brass,.005);slash.rotation.z=-.45;}
        }
        if(world.lv.kind[i]===KIND.TRAP) {
          // Flush hatch: same walk plane as the source, with a seam in depth.
          for(const x of [-.28,.28]) {
            const hinge=cylinder(tile,.055,.2,[x,.44,-.72],m.brass,8);hinge.rotation.z=Math.PI/2;
          }
          box(tile,[.04,.012,1.65],[0,.503,-.83],m.dark,.002);
        }
        if(world.lv.kind[i]===KIND.GATE){
          for(const x of [-.3,0,.3])box(tile,[.04,.72,.06],[x,0,.48],m.teal,.008);
          this.gate.push(tile);
        }
        if(world.lv.kind[i]!==KIND.SOLID) batchStatic(tile);
        }
        if(world.lv.kind[i]===KIND.HIDDEN)this.isolateOpacity(tile);
        if(GLITCH_KINDS.has(world.lv.kind[i])){
          this.isolateOpacity(tile,world.lv.kind[i]===KIND.GHOST);this.terrainGlitches.push(new TerrainGlitch(tile,i));
        }
        if(world.lv.kind[i]===KIND.FALLER){
          fallingRock(tile,i);
          const warning=box(tile,[.42,.025,.025],[0,-.26,.17],m.red,.008);warning.visible=false;this.fallIndicators.set(i,warning);
          // Suspended trap housing stays on the roof when the simulation releases its weight.
          const top=ROWS-r,length=17.25-top;
          for(const side of [-.27,.27]){
            cylinder(staticArt,.011,length,[c+.5+side,top+length/2,-.4],m.brass,8);
            box(staticArt,[.14,.12,.2],[c+.5+side,17.12,-.4],m.dark,.02);
          }
        }
        if(world.lv.kind[i]!==KIND.SOLID)this.tiles.set(i,tile);
      }
      if(ch==='^') {
        const hazard=this.spike();hazard.position.set(c+.5,ROWS-r-1,0);this.root.add(hazard);
      }
    }));
    batchStatic(staticArt);
    for(const k of world.lv.keys) {
      const key=new T.Group();key.position.set(k.col+.5,ROWS-k.row-.5,0);this.root.add(key);
      const ink=new T.MeshStandardMaterial({color:ART.devices.keyColor,emissive:ART.devices.keyColor,emissiveIntensity:.65,metalness:.45,roughness:.25});
      torus(key,.16,.043,[0,.16,0],ink);
      box(key,[.065,.35,.075],[0,-.12,0],ink,.014);
      for(const y of [-.2,-.3])box(key,[.15,.05,.075],[.045,y,0],ink,.01);
      torus(key,.36,.012,[0,0,-.04],m.brass);
      batchStatic(key);
      this.keys.push(key);
    }
    for(const l of world.lv.lasers) {
      const emitter=new LaserEmitter(),group=world.lv.stage.laserAt[l.row*COLS+l.col];
      const same=(row:number)=>row>=0&&row<ROWS&&group>=0&&world.lv.stage.laserAt[row*COLS+l.col]===group;
      emitter.setColumnEnds(!same(l.row-1),!same(l.row+1));
      emitter.root.position.set(l.col+.5,ROWS-l.row-.5,0);this.root.add(emitter.root);this.lasers.push(emitter);
    }
    const e=world.lv.exit;this.exit.position.set(toX(e.x)+.5,toY(e.y+TILE),-.12);this.root.add(this.exit);
    this.exitLight=this.buildDoor(this.exit,detailed);
    if(world.lv.keys.length){
      this.exitBars=new T.Group();this.exitBars.name='key-lock-bars';this.exit.add(this.exitBars);
      for(const x of [-.18,.18])box(this.exitBars,[.05,.73,.06],[x,.47,.24],m.brass,.01);
      torus(this.exitBars,.12,.025,[0,.58,.28],m.amber);
      box(this.exitBars,[.28,.19,.09],[0,.43,.27],m.brass,.025);
      box(this.exitBars,[.025,.075,.02],[0,.44,.325],m.dark,.004);
      batchStatic(this.exitBars);
    }
    for(const f of world.lv.fakes){
      const door=new T.Group();door.position.set(toX(f.x)+.5,toY(f.y+TILE),-.12);this.root.add(door);
      this.buildDoor(door,detailed);this.isolateOpacity(door);this.fakeDoors.push(door);
    }
    for(const d of world.lv.kdoors){
      const root=new T.Group();root.position.set(toX(d.x)+.5,toY(d.y+TILE),-.12);this.root.add(root);
      const light=this.buildDoor(root,detailed);this.isolateOpacity(root);this.tripDoors.push({root,light});
    }
    for(const d of world.lv.backDoors){
      const root=new T.Group();root.position.set(toX(d.x)+.5,toY(d.y+TILE),-.12);this.root.add(root);this.buildDoor(root,detailed);this.backDoors.push(root);
    }
    for(const z of world.lv.zones){
      if(z.type!=='c'&&z.type!=='g')throw Error('Unconverted zone '+z.type);
      const field=new ControlField(z);this.root.add(field.root);this.controlFields.push(field);
    }
    for(const hs of world.lv.hspikes){
      const hazard=this.spike();hazard.position.set(hs.col+.5,ROWS-hs.row-1,0);
      if(hs.flip){hazard.rotation.z=Math.PI;hazard.position.y=ROWS-hs.row;}
      this.isolateOpacity(hazard);this.root.add(hazard);this.hiddenSpikes.push(hazard);
    }
    for(const [index,z] of world.lv.zspikes.entries()){
      const projectile=new T.Group();const dir=z.dir;
      const height=(dir<0?.55:.9)*ART.flight.narrow,length=dir<0?.9:.7;
      const tip=this.spike(height,length,true);tip.rotation.z=dir<0?Math.PI/2:-Math.PI/2;tip.position.x=dir<0?.45:-.35;projectile.add(tip);
      this.root.add(projectile);
      const afterglow=new FlyingAfterglow(index,dir,height,length);this.root.add(afterglow.root);
      const lane=box(this.root,[30,.025,.025],[16,ROWS-z.row-.95,.25],new T.MeshBasicMaterial({color:0xd47aed,transparent:true,opacity:.45,depthWrite:false}),.004);
      this.flyingSpikes.push({projectile,lane,afterglow});
    }
  }

  private buildLowerCavern(panels: VaultPanels): void {
    this.root.add(this.lowerCavern);
    for (let col = 0; col < COLS; col++) {
      if (this.world.lv.kind[(ROWS - 1) * COLS + col] !== KIND.SOLID) continue;
      const pier = new T.Group();
      pier.position.set(col + .5, -.5, 0);
      this.lowerCavern.add(pier);
      box(pier, [.99, 1.01, 1.8], [0, 0, -.9], m.steel, .035).castShadow = false;
      if (col === 0 || col === COLS - 1) {
        box(pier, [.87, .78, .055], [0, -.035, .022], m.dark, .06).castShadow = false;
      } else {
        panels.add(pier, col, ROWS, false);
      }
    }
    // Projected span y = 1.6 to -1.4 after the camera's depth shear.
    const shade = new T.Mesh(new T.PlaneGeometry(COLS + 4, 3), new T.ShaderMaterial({
      transparent: true, depthWrite: false, toneMapped: false,
      vertexShader: `
        varying float vHeight;
        void main() {
          vHeight = uv.y;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        }`,
      fragmentShader: `
        varying float vHeight;
        void main() {
          float shade = smoothstep(0., 1., 1. - vHeight) * .79;
          gl_FragColor = vec4(.0015, .003, .009, shade);
        }`,
    }));
    shade.position.set(COLS / 2, -.8, 3);
    shade.renderOrder = 12;
    this.lowerCavern.add(shade);
  }
  private buildDoor(parent:T.Group,detail:boolean){
    box(parent,[1.12,1.12,.42],[0,.56,-.2],m.dark,.18);
    box(parent,[.82,.96,.07],[0,.49,.04],m.brass,.14);
    box(parent,[.64,.82,.07],[0,.45,.09],m.exit,.12);
    box(parent,[.45,.7,.05],[0,.43,.145],m.glass,.1);
    for(const y of [.3,.5,.7])box(parent,[.13,.035,.02],[0,y,.18],m.exit,.005);
    box(parent,[1.35,.1,.9],[0,-.04,.05],m.brass,.02);
    if(detail){
      for(const x of [-.62,.62]){
        box(parent,[.14,1.55,.65],[x,.63,-.3],m.steel,.04);
        box(parent,[.035,1.25,.035],[x,.62,.045],m.exit,.012);
        cylinder(parent,.07,.2,[x,1.45,-.27],m.brass,10);
      }
      box(parent,[1.45,.16,.75],[0,1.46,-.3],m.steel,.04);
      const portal=torus(parent,.4,.025,[0,.55,.14],m.exit);portal.scale.set(.72,1,1);
      for(const x of [-.38,.38])box(parent,[.06,.025,.35],[x,.02,.1],m.teal,.005);
    }
    batchStatic(parent);
    m.exit.emissiveIntensity=ART.arrival.exitEmission;
    const light=new T.PointLight(0x79ffc0,ART.arrival.exitLight,ART.arrival.exitLightRange,2);light.position.set(0,.5,1);parent.add(light);
    return light;
  }
  private spike(width:number=ART.spikes.width,height:number=ART.spikes.height,flying=false){
    const root=new NeonSpike(width,height,flying);this.spikeVisuals.push(root);return root;
  }
  private isolateOpacity(group:T.Group,translucent=true){
    const copies=new Map<T.Material,T.Material>();
    group.traverse(o=>{if(o instanceof T.Mesh||o instanceof T.Points){const source=o.material as T.Material;let copy=copies.get(source);if(!copy){copy=source.clone();if(translucent){copy.transparent=true;copy.depthWrite=false;}copies.set(source,copy);}o.material=copy;if(translucent)o.castShadow=false;}});
    const list=[...copies.values()];this.opacity.set(group,list);return list;
  }
  private alpha(group:T.Group,value:number){for(const m of this.opacity.get(group)??[]){m.opacity=value;if(m instanceof T.ShaderMaterial&&m.uniforms.opacity)m.uniforms.opacity.value=value;}}
  setArrivalLight(scale:number){this.exitLight.intensity=(this.exitBars?.visible?ART.devices.lockedLight:ART.arrival.exitLight)*scale;}
  update(world:World,time:number,reduced:boolean,dt=0,expressive=false,preferences?:ArtPreferences) {
    const goal=goalPose(world);this.exit.position.set(goal.x,goal.y,-.12);this.exit.visible=goal.visible;
    // Keep the doorway upright during the source hop; its centre follows the original arc.
    this.exit.rotation.z=0;
    if(this.exitBars){const required=world.lv.stage.exitMask<0?world.lv.allKeys:world.lv.stage.exitMask;this.exitBars.visible=(world.keyMask&required)!==required;}
    this.tripDoors.forEach(({root,light})=>{const fade=world.tripped<0?1:Math.max(0,1-world.tripped/20);this.alpha(root,fade);root.visible=fade>0;light.intensity=ART.arrival.exitLight*fade;});
    this.robot.root.position.set(toX(world.x+PW/2),toY(world.gdir===-1?world.y:world.y+PH),0);
    this.robot.root.scale.y=world.gdir;
    this.robot.root.visible=!world.dead;
    this.robot.animate(time,world.won?0:world.vx,world.onGround,world.face,reduced||world.won);
    this.robot.applyMotion(world,dt,expressive&&!reduced);
    if(this.rescueCue){
      this.rescueCue.visible=world.rescueCell>=0&&world.rescueT>0;
      if(this.rescueCue.visible){this.rescueCue.position.set(world.rescueCell%COLS+.5,ROWS-Math.floor(world.rescueCell/COLS)+.025,0);this.rescueLife!.scale.x=world.rescueT/world.lv.challenge.rescueFloor!.lifeTicks;}
    }
    for(const [i,tile] of this.tiles) {
      const r=Math.floor(i/COLS),c=i%COLS;
      const kind=world.lv.kind[i];
      tile.visible=(kind===KIND.GHOST||world.solid(c,r))&&!world.tomb[i];
      if(kind===KIND.GHOST){
        this.alpha(tile,ART.terrainGlitch.ghostOpacity);
      }
      if(kind===KIND.HIDDEN)this.alpha(tile,world.revealed[i]?1:.06);
      if(kind===KIND.FALLER){
        const k=world.lv.fallerAt[i],state=world.fstate[k];tile.visible=state!==2;
        tile.position.y=ROWS-r-.5-world.fy[k]/TILE;
        const near=state===0&&Math.abs(world.x+PW/2-(c+.5)*TILE)<150&&world.y+PH/2>(r+1)*TILE;
        tile.position.x=c+.5+(!reduced&&near?Math.sin(time*45)*.04:0);
        this.fallIndicators.get(i)!.visible=state===1;
      }
      // Decorative warnings never control collision timing.
      if(world.lv.kind[i]===KIND.CRUMBLE)tile.rotation.z=!reduced&&world.crumble[i]>=0&&world.crumble[i]<9999?Math.sin(time*35)*.015:0;
    }
    for(const [i,shell] of this.shells)if(!world.tomb[i]){shell.visible=false;}
    for(let i=0;i<world.tomb.length;i++)if(world.tomb[i]) {
      let shell=this.shells.get(i);
      if(!shell){
        shell=new T.Group();shell.position.set(i%COLS+.5,ROWS-Math.floor(i/COLS)-.5,0);this.root.add(shell);
        // Outer bounds are exactly one collision tile. Distinct from the living actor.
        box(shell,[1,1,1],[0,0,0],m.shell,.12);
        box(shell,[.7,.36,.03],[0,.05,.51],m.glass,.08);
        for(const x of [-.16,.16])box(shell,[.12,.025,.025],[x,.05,.53],m.teal,.005);
        for(const x of [-.37,.37])bolt(shell,x,-.29,.51);
        this.shells.set(i,shell);
      }
      shell.visible=true;
    }
    this.hiddenSpikes.forEach((root,k)=>{
      const state=world.hspike[k],p=state<0?0:Math.min(1,state/HS_ARM);
      root.scale.y=state<0?.12:.2+.8*p;this.alpha(root,state<0?.08:1);
      root.userData.arm=state;
    });
    this.flyingSpikes.forEach((art,k)=>{
      const z=world.lv.zspikes[k],t=world.zt[k];art.lane.visible=t>=0&&t<Z_WARN;art.projectile.visible=t>=Z_WARN;
      const centerX=zX(z.dir,Math.max(0,t))+(z.dir<0?18:14),centerY=z.row*TILE+(z.dir<0?27:20);
      art.projectile.position.set(toX(centerX),toY(centerY),.08);
    });
    this.fakeDoors.forEach((door,k)=>{const f=world.lv.fakes[k],near=Math.abs(world.x+PW/2-f.x-TILE/2)<130;
      door.position.x=toX(f.x)+.5+(!reduced&&near?Math.sin(time*25)*.035:0);
      this.alpha(door,!reduced&&near&&Math.floor(time/.09)%4===0?.6:1);
    });
    const effects=preferences??{enhancedEffects:expressive,quality:'high' as const,reduceMotion:reduced,ambientMotion:!reduced,flashes:false,shakeScale:0,hitStop:false as const};
    this.controlFields.forEach(field=>field.update(world,goal));
    this.terrainGlitches.forEach(glitch=>glitch.update(world,time,effects));
    this.flyingSpikes.forEach(art=>art.afterglow.update(world,art.projectile.position,effects));
    this.spikeVisuals.forEach(spike=>spike.update(time,effects));
    this.rockShatter.update(dt,effects);
    this.devices.update(world,effects);this.phasePlatforms.update(world);
    this.keys.forEach((key,i)=>{key.visible=!(world.keyMask&(1<<i));key.rotation.y=effects.ambientMotion&&!reduced?time*ART.devices.keySpin:.3;key.position.y=ROWS-world.lv.keys[i].row-.5+(effects.ambientMotion&&!reduced?Math.sin(time*2+i)*ART.devices.keyBob:0);});
    this.portals.update(world,effects,time);
    this.lasers.forEach((l,i)=>l.update(world,i,effects.enhancedEffects));
  }
  disposeEffects(){this.vaultPanels?.dispose();this.rockShatter.dispose();this.flyingSpikes.forEach(art=>art.afterglow.dispose());}
  dispose() {this.disposeEffects();disposeUnique(this.root);this.root.removeFromParent();}
}
