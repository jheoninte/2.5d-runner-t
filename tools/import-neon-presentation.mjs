// Curated source-only import. Never walks native/service/config folders or user data.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import ts from 'typescript';

const source=path.resolve('../trap-runner-app/src');
const target=path.resolve('src/neon');
const overrides={
  'sim.ts':"export * from '../core/sim';\n",
  'stages/contracts.ts':"export * from '../../core/stages/contracts';\n",
  'stages/runtime.ts':"export * from '../../core/stages/runtime';\n",
  'platform.ts':`// Standalone premium preview: no native IDs, SDKs or advertising.
export const platform={native:false,appActive:true,async init(){},loadingFinished(){},gameplayStart(){},gameplayStop(){}};\n`,
  'mobile/gameCenter.ts':`// No account or original app integration in this independent preview.
export const gameCenter={supported:false,async sync(){},async open(){return false;}};\n`,
  'save.ts':`import type { Lang } from './langs';
export interface SaveData {unlocked:number;bestDeaths:Record<number,number>;bestTime:Record<number,number>;muted:boolean;hapticsEnabled?:boolean;sceneryMotion?:boolean;controlsIntroduced?:boolean;lang?:Lang;enhancedEffects?:boolean;artQuality?:'high'|'balanced';reduceMotion?:boolean;artFlashes?:boolean;shakeScale?:number;}
const KEY='neon-2.5d.preview.v1';
const fresh:SaveData={unlocked:0,bestDeaths:{},bestTime:{},muted:false};
function load():SaveData {try{return {...fresh,...JSON.parse(localStorage.getItem(KEY)??'{}')};}catch{return {...fresh};}}
export const save=load();
export function persist(){try{localStorage.setItem(KEY,JSON.stringify(save));}catch{}}
export async function hydrateSave(){}\n`,
};
function removeMembers(s,names){
  const ast=ts.createSourceFile('scene.ts',s,ts.ScriptTarget.Latest,true);
  const ranges=[];
  function visit(n){if(ts.isClassDeclaration(n))for(const m of n.members)if(names.includes(m.name?.getText(ast)))ranges.push([m.getFullStart(),m.end]);ts.forEachChild(n,visit);}
  visit(ast);for(const [a,b]of ranges.sort((a,b)=>b[0]-a[0]))s=s.slice(0,a)+s.slice(b);return s;
}
function adapt(name,s){
  if(name==='scenes/BootScene.ts'){
    s=s.replace(/^.*this\.load\.svg\('(video-clip-icon|rewarded-ad-icon|remove-ads-badge)'.*\r?\n/gm,'');
    // Video capture is still an original feature; its icon contains no monetization.
    s=s.replace('  preload(): void {',"  preload(): void {\n    this.load.svg('video-clip-icon', `${import.meta.env.BASE_URL}art/ui/video-clip.svg`, {width:144,height:144});");
    s=s.replace("const review = import.meta.env.DEV ? Number(new URLSearchParams(location.search).get('reviewLevel')) : 0;","const params=new URLSearchParams(location.search);\n      const review=Number(params.get('stage')??(import.meta.env.DEV?params.get('reviewLevel'):0));");
  }
  if(name==='scenes/TitleScene.ts')s=s.replace(/\s*await platform\.appOpenBreak\([\s\S]*?this\.scene\.isActive\(\)\);/,'');
  if(name==='scenes/MenuScene.ts'){
    s=s.replace(/^import .*\b(purchases|distribution)\b.*;\r?\n/gm,'').replace('drawSettingsIcon, removeAdsButton, drawLockIcon','drawSettingsIcon, drawLockIcon').replace('showSettings, showRemoveAds','showSettings');
    s=s.replace(/    const shop = removeAdsButton[\s\S]*?void purchases\.init\(\)\.then\([^\n]+\);\r?\n/,'');
    s=s.replace(/^.*await platform\.commercialBreak[^\n]*\r?\n/gm,'    await Promise.resolve();\n');
  }
  if(name==='scenes/GameScene.ts'){
    s=s.replace(/^import .*?(?:gameCenter\/achievements|mobile\/gameCenter|mobile\/ads|mobile\/config|mobile\/analytics|@capacitor\/browser|distribution\/profile).*;\r?\n/gm,'');
    s=s.replace('drawSettingsIcon, addVideoIcon, addRewardedAdIcon, removeAdsButton, type Btn','drawSettingsIcon, addVideoIcon');
    s=s.replace('showSettings, showRemoveAds','showSettings');
    s=removeMembers(s,['peekBtn','skipBtn','offerClose','peekWithAd','requestReward','showAdFailure','buildPeek','skipWithAd','adStart','adEnd','showShop','showPrivacy','privacyAction']);
    s=s.replace(/^const SKIP_AFTER_DEATHS[^\n]*\r?\n/m,'');
    s=s.replace(/    this\.peekBtn = button[\s\S]*?    const pause = iconButton/,'    const pause = iconButton');
    s=s.replace(/    const offers = platform\.adsAvailable[\s\S]*?this\.peekBtn\.setScale[^\n]*\r?\n/,'');
    s=s.replace(/return platform\.adsAvailable[^;]+;/,'return false;');
    s=s.replace(/^.*(?:analytics\.event\(|this\.peekBtn\.|this\.skipBtn\.|reviewShop|platform\.privacyAvailable|platform\.adsAvailable).*\r?\n/gm,'');
    s=s.replace(/    if \(noAd\) \{[\s\S]*?\r?\n    \}\r?\n/,'    await Promise.resolve();\n');
    // Preserve the original async boundary: otherwise Escape can resume and immediately
    // trigger the source's generic "any key starts" listener in the same event dispatch.
    s=s.replace(/^.*await platform\.commercialBreak[^\n]*\r?\n/gm,'    await Promise.resolve();\n');
    s=s.replace(/    save\.gameCenter \?\?= \{\};\r?\n    recordClear\([\s\S]*?laserStage:[^\n]+\r?\n/,'');
    s=s.replace(/^.*void gameCenter\.sync\(\);\r?\n/gm,'');
    s=s.replace(/      const shop = removeAdsButton[\s\S]*?shop\.setVisible\([^\n]+\r?\n/,'');
    s=s.replace(/      if \(b\.ad\) addRewardedAdIcon[^\n]+\r?\n      else if \(b\.video\)/,'      if (b.video)');
    s=s.replace(/^\s*\/\/[^\n]*(?:\bad\b|\bads\b|AdMob|interstitial|entitlements)[^\n]*\r?\n/gm,'\n');
    // Only the first stage gets replacement artwork. All original HUD/cameras/input stay intact.
    s="import { NeonStageArt } from '../../render/neon-stage-art';\nimport { artPreferences } from '../../render/presentation';\n"+s;
    s=s.replace("this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;","this.reducedMotion = artPreferences().reduceMotion;");
    s=s.replace('if (!this.reducedMotion) this.cameras.main.shake(duration, intensity);','if (artPreferences().shakeScale>0) this.cameras.main.shake(duration, intensity*artPreferences().shakeScale);');
    s=s.replace('      switch (code) {',"      this.events.emit('sim-feedback',code,d,w);\n      switch (code) {");
    s=s.replace('    this.configureWorldCamera();',`    this.configureWorldCamera();
    if(this.idx===0&&!(import.meta.env.DEV&&new URLSearchParams(location.search).get('art')==='2d')){
      const art=new NeonStageArt(this,this.world,this.reducedMotion);
      this.events.once(Phaser.Scenes.Events.SHUTDOWN,()=>art.destroy());
    }`);
  }
  if(name==='settings.ts'){
    s=s.slice(0,s.indexOf('/** Product details first;'));
    s=s.replace(/^import .*?(?:@capacitor\/browser|mobile\/purchases|\.\/platform).*;\r?\n/gm,'');
    s=s.replace('void Browser.open({ url })','Promise.resolve(window.open(url,\'_blank\',\'noopener,noreferrer\'))');
    s="import { appendArtSettings } from '../render/presentation';\n"+s;
    s=s.replace('paintScenery(); body.append(scenery);',"paintScenery(); body.append(scenery);\n    appendArtSettings(body,()=>{scene.events.emit('presentation-changed');changed();});");
  }
  if(name==='ui.ts'){
    const ast=ts.createSourceFile(name,s,ts.ScriptTarget.Latest,true);
    const ranges=ast.statements.filter(n=>ts.isFunctionDeclaration(n)&&['removeAdsButton','addRewardedAdIcon'].includes(n.name?.text)).map(n=>[n.getFullStart(),n.end]);
    for(const [a,b]of ranges.reverse())s=s.slice(0,a)+s.slice(b);
  }
  if(name==='haptics.ts'){
    s=s.replace(/^import .*@capacitor[^\n]+\r?\n/gm,'');
    s="const ImpactStyle={Light:'light',Medium:'medium',Heavy:'heavy'};\ntype ImpactStyle=string;\n"+s;
    s=s.replace(/    if \(Capacitor\.isNativePlatform\(\)\) \{[\s\S]*?    \} else if/,'    if');
  }
  if(name==='content-manifest.json'){
    const m=JSON.parse(s);m.expectedActiveLevels=150;m.activePacks=['launch','afterhours','encore'];m.packs.forEach(p=>p.status='ready');s=JSON.stringify(m,null,2)+'\n';
  }
  return s;
}
const seen=new Set(),manifest=[];
function copy(name){
  if(seen.has(name))return;seen.add(name);
  if(overrides[name]){write(name,overrides[name]);return;}
  if(/^(mobile|distribution|gameCenter)\//.test(name))throw Error(`Service boundary is not allowed: ${name}`);
  const input=fs.readFileSync(path.join(source,name));
  let s=input.toString('utf8');if(/\.(ts|json)$/.test(name))s=adapt(name,s);
  const imports=[...s.matchAll(/(?:from\s*|import\s*)['"]([^'"]+)['"]/g)].map(m=>m[1]);
  for(const spec of imports){
    if(!spec.startsWith('.')){if(spec!=='phaser')throw Error(`Unapproved external import ${spec} in ${name}`);continue;}
    if(spec.startsWith('../../render')||spec.startsWith('../render'))continue;
    const rel=path.posix.normalize(path.posix.join(path.posix.dirname(name),spec));
    const resolved=[rel,rel+'.ts',rel+'.json'].find(p=>overrides[p]||fs.existsSync(path.join(source,p))&&fs.statSync(path.join(source,p)).isFile());
    if(!resolved)throw Error(`Missing ${name} -> ${spec}`);copy(resolved);
  }
  write(name,s);
  manifest.push({source:`src/${name}`,destination:`src/neon/${name}`,sourceSha256:hash(input),destinationSha256:hash(s),mode:input.equals(Buffer.from(s))?'unchanged':'adapted premium/offline boundary'});
}
function hash(s){return crypto.createHash('sha256').update(s).digest('hex');}
function write(name,s){const out=path.join(target,name);fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,s);}
for(const name of ['scenes/BootScene.ts','scenes/TitleScene.ts','scenes/MenuScene.ts','scenes/GameScene.ts','styles.css'])copy(name);
for(const dir of ['fonts','art/title','art/cavern','audio']){
  const from=path.resolve('../trap-runner-app/public',dir),to=path.resolve('public',dir);fs.mkdirSync(to,{recursive:true});
  for(const name of fs.readdirSync(from)){const file=path.join(from,name);if(!fs.statSync(file).isFile())continue;const data=fs.readFileSync(file);fs.writeFileSync(path.join(to,name),data);manifest.push({source:`public/${dir}/${name}`,destination:`public/${dir}/${name}`,sourceSha256:hash(data),destinationSha256:hash(data),mode:'unchanged'});}
}
fs.mkdirSync('public/art/ui',{recursive:true});fs.copyFileSync('../trap-runner-app/public/art/ui/video-clip.svg','public/art/ui/video-clip.svg');
fs.writeFileSync('docs/neon-presentation-manifest.json',JSON.stringify(manifest,null,2)+'\n');
console.log(`Imported ${seen.size} approved source modules; excluded native services and account data.`);
