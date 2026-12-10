import {KIND,ROWS,TILE,type Level} from '../core/sim';
import type {CelestialProfile} from './celestial-backdrop';
import {campaignArtProfile} from './campaign-art-profile';

export type MineralSite={x:number;y:number;z:number;width:number;height:number;count:number;seed:number;ceiling?:boolean;front?:boolean};
export const BASE_MINERAL_SITES:MineralSite[]=[
  {x:4.9,y:3.35,z:-6.5,width:1.05,height:2.6,count:4,seed:11},
  {x:8.4,y:3.25,z:-3.7,width:.73,height:1.45,count:3,seed:27},
  {x:13.1,y:3.8,z:-6.2,width:.72,height:1.05,count:3,seed:43},
  {x:21.6,y:3.65,z:-4.8,width:1.15,height:2.25,count:6,seed:71},
  {x:27.1,y:3.35,z:-5.5,width:.8,height:1.8,count:4,seed:83},
  {x:5.8,y:16.65,z:-5.1,width:.82,height:1.5,count:4,seed:107,ceiling:true},
  {x:23.7,y:16.3,z:-6.2,width:1.1,height:2.0,count:5,seed:137,ceiling:true},
  {x:-.28,y:-.72,z:2.6,width:.52,height:2.7,count:3,seed:163,front:true},
  {x:30.95,y:-.86,z:3.6,width:.55,height:2.35,count:3,seed:191,front:true},
  {x:23.3,y:-.95,z:3.2,width:.85,height:1.6,count:4,seed:223,front:true},
];

export interface StageArtProfile {stage:number;title:string;accent:number;rim:number;sites:MineralSite[];wheelOffset:number;arches?:[number,number,number][];celestial?:CelestialProfile;centreLightX?:number;centreLightZ?:number;}
/** Sparse authored vistas, in projected board coordinates. The accepted stage01 stays quiet. */
const VISTAS:Record<number,CelestialProfile>={
 4:{kind:'ringed',x:11.8,y:10.9,radius:2.7,seed:41},7:{kind:'moon',x:24,y:10.8,radius:2.3,seed:73},
 11:{kind:'ringed',x:12,y:10.9,radius:2.5,seed:113},16:{kind:'moon',x:9,y:10.6,radius:2.3,seed:167},
 21:{kind:'ringed',x:12.3,y:10.8,radius:2.65,seed:211},24:{kind:'moon',x:21,y:10.4,radius:2.5,seed:241},
 44:{kind:'ringed',x:13.2,y:10.7,radius:2.35,seed:443},48:{kind:'moon',x:27,y:11.3,radius:2.05,seed:487},
 33:{kind:'moon',x:9,y:11.2,radius:2.2,seed:337},36:{kind:'ringed',x:25.6,y:10.6,radius:2.25,seed:367},
 39:{kind:'moon',x:25.6,y:11.2,radius:2.05,seed:397},
 27:{kind:'ringed',x:11.2,y:10.9,radius:2.45,seed:277},30:{kind:'moon',x:23.8,y:10.8,radius:2.35,seed:307},
};
const THEMES=[
 ['Crystal threshold',0x6cbbff,0x977bff],['Tidal galleries',0x5ecfc9,0x749eff],
 ['Fractured crossing',0x9299ef,0xb79be5],['Amber fault',0x83c8dc,0xd2ad72],
 ['Veiled quartz',0xb094e6,0x7fc8d4],['Ascending vault',0x7dcede,0x8daaf2],
 ['Hanging forge',0x94c4e4,0xb6a1de],['Watchful conduit',0x76bbdf,0x938de0],
 ['Silent chamber',0x91c5c9,0xb79ad9],['Deep pursuit',0x7fb9dc,0x8e87cf],
 ['Elusive resonance',0x77b9db,0xa894df],['Mirror vestibule',0x73c7c4,0xb59dd9],
 ['Hollow buttress',0x86b5d5,0x939bde],['Fault cascade',0x86c5ce,0xd2b58a],
 ['Pursuit galleries',0x71b8d7,0xa486ce],['Veiled rafters',0x8cbdd7,0xb3a2df],
 ['Crossed current',0x79c7ca,0xb7a0de],['Quartz ascent',0x90c4df,0x9d94e3],
 ['Unstable nexus',0x86bccd,0xb49bdd],['Buried threshold',0x7cc9c1,0xc0a4de],
 ['Rising cistern',0x6fd5d4,0xa99ade],['Twin ascent',0x83c9e4,0xd2a77a],
 ['Summit deception',0x8eb7db,0xc493d7],['Turnback vault',0x7bc4e0,0xada2e9],
 ['Fallen crown',0x81c8c3,0xc5a67c],['Amber current',0x7dc5d1,0xd3ae79],
 ['Counterflow chamber',0x91badb,0xc8a0d0],['Tidal foundry',0x6ecbc8,0xab9ae0],
 ['Moving ridge',0x8abbd3,0xc7a37e],['Reversal lock',0x7acbc6,0xd0aa7c],
 ['Hollow crown',0x86becb,0xaa9cdb],['Unfolding sky',0x88c8dd,0xc0a4d1],
 ['Twin vault',0x81bbd2,0xc5aa7d],['High return',0x8bc7d0,0xaba0dd],
 ['Runaway summit',0x7fc7d4,0xd0ac85],['Beyond the divide',0x7fbfd9,0xa999d9],
 ['Rooftop threshold',0x8ac5d9,0xc7a57d],['Lower passage',0x7bc4c7,0xa79ade],
 ['Two-room secret',0x8ebfd1,0xc5a38e],['Spatial crown',0x86c8d2,0xb5a1d7],
 ['Golden promise',0x89c3d5,0xc9ae84],['Valley memory',0x85c4d0,0xb2a2dd],
 ['Twin currents',0x85bcd7,0xc3a786],['Return arc',0x80c4d3,0xb9a1dc],
 ['Twin peaks',0x8fc4ca,0xc9ab86],['Green interval',0x83c8c6,0xb5a4da],
 ['Cascading light',0x80bcd6,0xc1a6d4],['Alternating breath',0x88c5cc,0xb4a1df],
 ['Cleared passage',0x82c4cf,0xc9a783],['Crown of light',0x89c6cd,0xbca6d7],
] as const;

/** Presentation only. Outcrops are rooted behind uninterrupted real solid runs, never trap/ghost gaps. */
export function stageArtProfile(index:number,lv:Level):StageArtProfile {
 const continuation=index>=50?campaignArtProfile(index,lv):undefined;
 const theme=continuation?[continuation.title,continuation.accent,continuation.rim] as const:THEMES[index]??THEMES[0];
 if(index===0)return {stage:1,title:theme[0],accent:theme[1],rim:theme[2],sites:BASE_MINERAL_SITES.map(s=>({...s})),wheelOffset:0};
 const candidates:{col:number;row:number}[]=[];
 for(let c=2;c<30;c++)for(let r=6;r<17;r++){
  if(lv.kind[r*32+c]!==KIND.SOLID||lv.kind[(r-1)*32+c]!==KIND.NONE)continue;
  if(lv.kind[r*32+c-1]!==KIND.SOLID||lv.kind[r*32+c+1]!==KIND.SOLID)continue;
  if(lv.spikes.some(s=>Math.abs(s.x/TILE-c)<1.5))continue;
  if(index>=40){
   const relevant=(p:{col:number;row:number},distance:number)=>Math.abs(p.col-c)<distance&&p.row<=r&&r-p.row<=4;
   if(lv.lasers.some(p=>relevant(p,1.6))||lv.hspikes.some(p=>relevant(p,1.6))||lv.keys.some(p=>relevant(p,1.3))||lv.portals.some(p=>relevant(p,1.3)))continue;
   if(Math.abs(c-(lv.start.x+13)/TILE)<1.5&&Math.abs(r-(lv.start.y+34)/TILE)<2)continue;
  }
  candidates.push({col:c,row:r});break;
 }
 const chosen:typeof candidates=[];
 const order=[4.8+(index%3)*.4,25.5-(index%2),9.1,20.1,13.2];
 for(const target of order){
  const valid=candidates.filter(p=>chosen.every(q=>Math.abs(q.col-p.col)>3.2));
  valid.sort((a,b)=>Math.abs(a.col-target)-Math.abs(b.col-target));if(valid[0])chosen.push(valid[0]);
 }
 const sites:MineralSite[]=chosen.map((p,i)=>{
  const base=BASE_MINERAL_SITES[i],z=base.z-(index%3)*.2;
  return {...base,x:p.col+.45-.22*z,y:ROWS-p.row-.3*z-.12,z,width:Math.min(base.width,.88),
   height:base.height*(.76+((index+i)%4)*.1),seed:base.seed+index*37};
 });
 for(let i=5;i<7;i++){
  const s=BASE_MINERAL_SITES[i];sites.push({...s,x:s.x+(index%3-1)*1.25,height:s.height*(.82+(index%4)*.09),seed:s.seed+index*29});
 }
 if (index === 4) {
  for (const site of sites) {
   if (site.ceiling) {
    site.height *= 1.5;
    site.width *= 1.15;
    site.y += .3;
   } else site.height *= 1.12;
  }
  sites.push({x:12.1,y:17.1,z:-4.8,width:1.03,height:2.4,count:4,seed:167,ceiling:true});
 }
 // Keep the approved edge silhouettes clear of the spawn and exit in every room.
 sites.push({...BASE_MINERAL_SITES[7]},{...BASE_MINERAL_SITES[8]});
 const foreground=candidates.filter(p=>p.row===16&&p.col>18&&p.col<29).sort((a,b)=>Math.abs(a.col-23)-Math.abs(b.col-23))[0];
 if(foreground)sites.push({...BASE_MINERAL_SITES[9],x:foreground.col+.5-.22*3.2,width:.6,seed:223+index*17,height:1.2});
 const wheelOffset=(index%3-1)*(index>=10?1.3:.6);
 const arches:[number,number,number][]|undefined=index>=45?[[5.8,10.2,3.15],[26.4,11.6,3.85]]:index>=40?[[4.9,10.4,3.2],[17.8,11.9,4.1],[30,9.6,3.3]]:index>=35?[[7.4,10.1,4.2],[25.5,10.7,4.4]]:index>=30?[[7.2,10.7,3.8],[22.4,11.8,4.5]]:index>=20?(
  index<25?[[5.8+(index%2)*1.1,10.8,3.2],[22.8-(index%3)*1.2,12.4,4.1]]:
  [[4.9,8.3+(index%2)*.7,3.1],[17.6+(index%3)*1.3,10.9,4.4],[31.5,11.5,3.3]]
 ):index>=10?[
  [5.6+(index%2)*.7,9.2+(index%3)*.25,3.3+(index%2)*.25],
  [18.8+wheelOffset,10.1,4.3+(index%2)*.35],
  [30.1-(index%3)*.5,9.4,3.5+(index%2)*.2],
 ]:undefined;
 return {stage:index+1,title:theme[0],accent:theme[1],rim:theme[2],sites,wheelOffset,arches,celestial:VISTAS[index+1],centreLightX:index>=35&&index<50?14.2:undefined,centreLightZ:index>=35&&index<50?-3.5:undefined,...continuation};
}
