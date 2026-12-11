import { fiveStagePreview, previewStageCount } from './preview';
import type { Lang } from './langs';
export interface SaveData {unlocked:number;achievements?:string[];bestDeaths:Record<number,number>;bestTime:Record<number,number>;muted:boolean;hapticsEnabled?:boolean;sceneryMotion?:boolean;controlsIntroduced?:boolean;lang?:Lang;enhancedEffects?:boolean;artQuality?:'high'|'balanced';reduceMotion?:boolean;artFlashes?:boolean;shakeScale?:number;}
const KEY = fiveStagePreview ? 'trapzero.preview5.v1' : 'trapzero.save.v1';
const fresh:SaveData={unlocked:fiveStagePreview ? previewStageCount - 1 : 0,bestDeaths:{},bestTime:{},muted:false};
function load():SaveData {try{return {...fresh,...JSON.parse(localStorage.getItem(KEY)??'{}')};}catch{return {...fresh};}}
export const save=load();
export function persist(){try{localStorage.setItem(KEY,JSON.stringify(save));}catch{}}
export async function hydrateSave(){}
