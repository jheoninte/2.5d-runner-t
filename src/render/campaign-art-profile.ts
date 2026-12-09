import type {Level} from '../core/sim';
import type {CelestialProfile} from './celestial-backdrop';

/** Authored chapter palettes and compositions, only for the continuation after the accepted50. */
const CHAPTERS=[
 {accent:0x87c9d7,rim:0xc7ad92,arches:[[5.4,11.6,3.5],[23.8,10.2,4.2]],names:['Falling footsteps','Fractured summit','Next foothold','Borrowed shelter','Erased trail','Silver interval','Passing cadence','Clock bridge','Patient stair','Cascade clock']},
 {accent:0x83c4d0,rim:0xb49fdc,arches:[[6.8,10.4,4.1],[26.7,11.5,3.3]],names:['Courage to return','Balcony promise','Horseshoe vault','Three crowns','Long way home','Leaping filament','Light tower','Luminous dive','Neon turn','Last loop']},
 {accent:0x91bdcf,rim:0xc4a582,arches:[[4.1,9.2,3.3],[19.9,11.5,4.2],[31.3,10.4,3.1]],names:['Chased ridge','Dancing threshold','Fleeing sky','Returned door','Final turn','Ceiling tide','Inverted treasury','Under the leaf','Reversed corridor','Gravity crown']},
 {accent:0x79c7ca,rim:0xaaa3dd,arches:[[7.6,11.6,4.1],[26.3,9.8,3.5]],names:['Mirror descent','Opposite stones','Counterflow home','Far foothold','Crossed fall','False horizon','True ridge','Missing passage','Returned illusion','Inside the lie']},
 {accent:0x8cc8d0,rim:0xccb184,arches:[[4.8,10.6,3.2],[18.1,12.2,4.5],[31.2,9.6,3.1]],names:['Trial crown','Endless zigzag','Foundry dive','Sealed wall','Worlds apart','First return','Crown ascent','Final circuit','Folded space','Hundredth trick']},
 {accent:0x8abfdb,rim:0xb6a3d4,arches:[[5.2,11.4,3.8],[24.4,10.5,4.1]],names:['Echoed courage','Upper promise','Hollow horseshoe','Triad vault','Distant home','Footstep echoes','Broken crown','Next step echo','Brief refuge','Fading path']},
 {accent:0x7fc9c5,rim:0xc8aa86,arches:[[4.6,9.6,3.3],[19.5,11.8,4.4],[31.7,9.7,3.2]],names:['Second current','Against the flow','Between waves','Moving ridge','Speed interval','Second green','Falling light','One quiet beat','Returning ray','Luminous echo']},
 {accent:0x8ec1d5,rim:0xafa0da,arches:[[6.3,10.9,4.0],[26.3,11.8,3.8]],names:['Promise beyond','Roof threshold','Lower shortcut','Paired secret','Spatial echo','Sky footsteps','Inverted vault','Sheltered leaf','Turned corridor','Gravity echo']},
 {accent:0x83c9cb,rim:0xc3a4ce,arches:[[4.3,10.7,3.2],[19.8,12.0,4.2],[31.2,9.8,3.0]],names:['Mirrored descent','Contrary stones','Crossed home','Opposite landing','Interlaced fall','Return resolve','Last balcony','Horseshoe echo','Three summits','Longest home']},
 {accent:0x92c6d1,rim:0xcdb58e,arches:[[5.4,11.3,3.9],[25.4,11.5,4.3]],names:['Pursuit echo','Leaping door','Escaping sky','Homeward door','Last reversal','Return to dawn','Crownward flight','Final halo','Folded horizon','Afterlight crown']},
] as const;
const VISTAS:Record<number,CelestialProfile>={
 54:{kind:'moon',x:22.5,y:11.7,radius:2.1,seed:547},59:{kind:'ringed',x:11.7,y:11.1,radius:2.4,seed:593},
 63:{kind:'ringed',x:25.8,y:11.4,radius:2.3,seed:631},68:{kind:'moon',x:8.7,y:11.6,radius:2.1,seed:683},
 73:{kind:'moon',x:25.8,y:11.9,radius:2.0,seed:733},79:{kind:'ringed',x:11.2,y:10.8,radius:2.3,seed:797},
 84:{kind:'ringed',x:22.5,y:11.6,radius:2.1,seed:847},89:{kind:'moon',x:9.5,y:11.0,radius:2.25,seed:893},
 93:{kind:'moon',x:25.5,y:11.4,radius:2.1,seed:937},100:{kind:'ringed',x:10.8,y:11.4,radius:2.45,seed:1009},
 104:{kind:'moon',x:9.4,y:11.7,radius:2.1,seed:1049},109:{kind:'ringed',x:23.6,y:11.8,radius:2.2,seed:1093},
 113:{kind:'ringed',x:11.4,y:11.4,radius:2.35,seed:1139},119:{kind:'moon',x:25.7,y:11.5,radius:2.2,seed:1193},
 124:{kind:'moon',x:9.7,y:11.0,radius:2.2,seed:1249},129:{kind:'ringed',x:24.7,y:11.7,radius:2.15,seed:1297},
 133:{kind:'ringed',x:10.2,y:11.2,radius:2.3,seed:1337},139:{kind:'moon',x:25.2,y:11.5,radius:2.1,seed:1399},
 144:{kind:'moon',x:10.4,y:11.3,radius:2.15,seed:1447},150:{kind:'ringed',x:24.8,y:11.5,radius:2.5,seed:1511},
};
export function campaignArtProfile(index:number,lv:Level){
 const chapter=CHAPTERS[Math.floor((index-50)/10)],room=(index-50)%10;
 if(!chapter)return undefined;
 const arches:[number,number,number][]=chapter.arches.map(([x,y,r],i)=>[x+(room%3-1)*.45,y+(room%2?-.3:.2),r+(room%3-1)*.12]);
 // High key/spring rooms leave the centre quiet; offset the resonator from the high route.
 const high=lv.keys.some(k=>k.row<7)||lv.zones.some(z=>z.type==='g');
 return{title:chapter.names[room],accent:chapter.accent,rim:chapter.rim,arches,celestial:VISTAS[index+1],wheelOffset:high?-2.7:(room%3-1)*1.4,centreLightX:14.2,centreLightZ:-3.5};
}
