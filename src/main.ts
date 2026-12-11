import Phaser from 'phaser';
import './neon/styles.css';
import { BootScene } from './neon/scenes/BootScene';
import { TitleScene } from './neon/scenes/TitleScene';
import { MenuScene } from './neon/scenes/MenuScene';
import { GameScene } from './neon/scenes/GameScene';
import { W,H } from './core/sim';
import { audio } from './neon/audio';
import { platform } from './neon/platform';

document.addEventListener('visibilitychange',()=>platform.syncAudioActivity());
platform.syncAudioActivity();
window.addEventListener('pointerdown',()=>audio.unlock(),{capture:true});
window.addEventListener('touchstart',()=>audio.unlock(),{capture:true,passive:true});
const game=new Phaser.Game({
  type:Phaser.AUTO,parent:'game',width:W,height:H,backgroundColor:'#0b0e2e',
  scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH},
  render:{antialias:true,antialiasGL:false,roundPixels:true,powerPreference:'high-performance',pixelArt:false},
  input:{activePointers:3,touch:{capture:true},keyboard:{capture:[37,38,39,40,32]}},
  fps:{target:60},audio:{noAudio:true},banner:false,scene:[BootScene,TitleScene,MenuScene,GameScene],
});
if(import.meta.env.DEV||import.meta.env.VITE_TEST_HOOKS==='true')Object.assign(window,{__game:game});
