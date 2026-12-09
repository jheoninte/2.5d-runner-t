import {spawn} from 'node:child_process';
import {createWriteStream} from 'node:fs';
import {mkdir as makeDir,writeFile,access} from 'node:fs/promises';
import path from 'node:path';
const root=path.resolve(import.meta.dirname,'..'),task=process.argv[2]??'smoke',stage=process.argv[3]??'1';
// Vite replaces dist, so reassert the Godot import boundary on every invocation.
for(const directory of ['node_modules','dist','artifacts']){const location=path.join(root,directory);try{await access(location);await writeFile(path.join(location,'.gdignore'),'')}catch(error){if(error.code!=='ENOENT')throw error;}}
const binary=process.env.GODOT_BIN??'C:/Users/USER/Documents/Godot_v4.7.2-stable_win64.exe/Godot_v4.7.2-stable_win64_console.exe';
const env={...process.env,XDG_DATA_HOME:path.join(root,'.godot-xdg/data'),XDG_CONFIG_HOME:path.join(root,'.godot-xdg/config'),XDG_CACHE_HOME:path.join(root,'.godot-xdg/cache')};
const profile=['test','smoke','capture','parity','polish','review','hybrid','audio-review','atmosphere','rays','beacon-movie'].includes(task)?task:'player';
env.APPDATA=path.join(env.XDG_CONFIG_HOME,profile);env.LOCALAPPDATA=env.XDG_CACHE_HOME;
await Promise.all([env.XDG_DATA_HOME,env.XDG_CONFIG_HOME,env.XDG_CACHE_HOME,env.APPDATA,path.join(root,'artifacts/godot')].map(p=>makeDir(p,{recursive:true})));
const args=['--path',root,'--log-file',path.join(root,`artifacts/godot/${task}.log`)];
if(process.env.GODOT_RENDERER)args.push('--rendering-method',process.env.GODOT_RENDERER);
if(task==='pack-smoke'){const isolated=path.join(root,'artifacts/godot/isolated');await makeDir(isolated,{recursive:true});args[1]=isolated;}
if(process.env.GODOT_VERBOSE==='1')args.push('--verbose');
if(!['run','capture','review','audio-review','rays','beacon-movie'].includes(task))args.push('--headless');
if(task==='import')args.push('--editor','--import');
else if(task==='parity')args.push('--script','res://godot/tests/parity.gd');
else if(task==='test')args.push('--script','res://godot/tests/runtime.gd');
else if(task==='polish')args.push('--script','res://godot/tests/polish.gd');
else if(task==='hybrid')args.push('--script','res://godot/tests/hybrid.gd');
else if(task==='atmosphere')args.push('--script','res://godot/tests/atmosphere.gd');
else if(task==='rays')args.push('--script','res://godot/tests/rays.gd');
else if(task==='beacon-movie')args.push('--resolution','1280x852','--script','res://godot/tests/beacon_movie.gd');
else if(task==='render-properties')args.push('--script','res://godot/tools/render_properties.gd');
else if(task==='audio-review')args.push('--script','res://godot/tests/audio_review.gd');
else if(task==='review')args.push('--resolution',process.env.GODOT_RESOLUTION??'1280x852','--script','res://godot/tests/visual_review.gd','--','--label='+(process.env.GODOT_REVIEW_LABEL??''));
else if(task==='scene')args.push('--script','res://godot/tools/create_scene.gd');
else if(task==='pack')args.push('--editor','--export-pack','Windows Desktop',path.join(root,'artifacts/godot/NeonTrickster.pck'));
else if(task==='pack-smoke')args.push('--main-pack',path.join(root,'artifacts/godot/NeonTrickster.pck'),'--quit-after','120','--','--stage=1');
else if(task==='licenses')args.push('--script','res://godot/tools/licenses.gd');
else if(task==='capture')args.push('--resolution','1280x852','--','--stage='+stage,'--capture');
else if(task==='run')args.push('--','--stage='+stage);
else args.push('--quit-after','120','--','--stage='+stage,'--smoke');
const output=createWriteStream(path.join(root,`artifacts/godot/${task}-console.log`)),child=spawn(binary,args,{env,windowsHide:true});
let hadError=false;const inspect=d=>{if(/(^|\n)(?:SCRIPT ERROR:|ERROR:|.*Parse Error:)/.test(String(d)))hadError=true;};
child.stdout.on('data',d=>{inspect(d);process.stdout.write(d);output.write(d)});child.stderr.on('data',d=>{inspect(d);process.stderr.write(d);output.write(d)});
child.on('error',e=>{console.error(e);process.exitCode=1});child.on('close',code=>{output.end();process.exitCode=hadError?1:code??1});
