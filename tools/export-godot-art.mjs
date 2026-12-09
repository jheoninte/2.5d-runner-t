import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
await mkdir('godot/assets/models',{recursive:true});
const browser=await chromium.launch({headless:true});
const outputs=[];
try{
 const page=await browser.newPage();await page.goto('http://127.0.0.1:5192/?stage=1');
 await page.waitForFunction(()=>window.__game?.scene.keys.Game?.children.getByName('neon-2.5d-world'),{},{timeout:60000});
 for(const asset of ['robot','stone']){
  const size=await page.evaluate(async asset=>{
   const {GLTFExporter}=await import('/node_modules/three/examples/jsm/exporters/GLTFExporter.js');
   const T=await import('/node_modules/three/build/three.module.js');
   const a=window.__game.scene.keys.Game.children.getByName('neon-2.5d-world').getData('art');
   let root;
   if(asset==='robot'){
    const r=a.stage.robot;
    for(const [key,node]of [['Performance',r.performance],['Body',r.body],['Head',r.head],['Cape',r.cape.root]])node.name=key;
    r.arms.forEach((n,i)=>n.name='Arm'+i);r.legs.forEach((n,i)=>n.name='Leg'+i);r.knees.forEach((n,i)=>n.name='Knee'+i);
    r.motion.reset();a.stage.update(a.world,0,true,0,false);
    root=r.root.clone();root.position.set(0,0,0);root.rotation.set(0,0,0);root.getObjectByName('Cape')?.removeFromParent();
   }else if(asset==='ruins'){
    root=a.cavern.root.clone();const remove=[];root.traverse(o=>{if(o.isLight||o.isPoints||o.material?.isShaderMaterial)remove.push(o)});remove.forEach(o=>o.removeFromParent());
   }else{
    const {RoundedBoxGeometry}=await import('/node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js');
    const geometry=new RoundedBoxGeometry(1,1,1,2,.055),mat=a.stage.stone.pale;
    root=new T.Mesh(geometry,mat);root.name='StoneBlock';
   }
   const mats=new Map(),textures=new Map();
   root.traverse(o=>{if(!o.isMesh)return;const original=o.material;if(!mats.has(original)){
    const material=original.clone();for(const key of ['map','normalMap','roughnessMap','metalnessMap']){const tex=material[key];if(!tex?.isDataTexture)continue;
     if(!textures.has(tex)){const canvas=document.createElement('canvas');canvas.width=tex.image.width;canvas.height=tex.image.height;canvas.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(tex.image.data),canvas.width,canvas.height),0,0);const converted=new T.CanvasTexture(canvas);converted.colorSpace=tex.colorSpace;converted.wrapS=tex.wrapS;converted.wrapT=tex.wrapT;textures.set(tex,converted);}material[key]=textures.get(tex);
    }mats.set(original,material);
   }o.material=mats.get(original);});
   const binary=await new GLTFExporter().parseAsync(root,{binary:true,onlyVisible:false});window.__godotGlb=new Uint8Array(binary);return binary.byteLength;
  },asset);
  const chunks=[];for(let offset=0;offset<size;offset+=262144)chunks.push(Buffer.from(await page.evaluate(offset=>Array.from(window.__godotGlb.subarray(offset,offset+262144)),offset)));
  outputs.push([`godot/assets/models/${asset}.glb`,Buffer.concat(chunks)]);console.log(`Exported ${asset}: ${(size/1024/1024).toFixed(2)} MB`);
 }
 const ui=await page.evaluate(async()=>{const i=await import('/src/neon/i18n.ts'),{LANGS,LANG_LABEL}=await import('/src/neon/langs.ts'),{expansionChapterName}=await import('/src/neon/campaign.ts');
  const keys=['settings','language','vibration','close','loading','play','title','tagline','level','locked','deaths','best','startHint','resumeHint','controls','paused','resume','restart','menu','next','replay','complete','time','retry','tauntSpike','tauntSaw','tauntCrush','tauntVoid','tauntFake','tombLeft','tombs','theEnd','tough','rotate','sound','on','off'];
  return {labels:LANG_LABEL,text:Object.fromEntries(LANGS.map(l=>[l,Object.fromEntries(keys.map(k=>[k,i.t(k,l)]))])),chapters:Object.fromEntries(LANGS.map(l=>[l,Array.from({length:30},(_,n)=>n<4?i.t('chapter'+(n+1),l):expansionChapterName(n,l))]))};});outputs.push(['godot/data/ui.json',JSON.stringify(ui)]);
}finally{await browser.close()}
for(const [path,buffer]of outputs)await writeFile(path,buffer);
