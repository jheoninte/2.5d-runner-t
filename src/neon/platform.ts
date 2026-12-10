import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { audio } from './audio';
// Independent premium app; native state prevents focus flicker from interrupting multi-touch.
export const platform={native:Capacitor.isNativePlatform(),appActive:true,async init(){
  if (!this.native) return;
  await App.addListener('appStateChange',({isActive})=>{
    this.appActive=isActive;
    audio.setBackground(!isActive);
    window.dispatchEvent(new CustomEvent('neon:app-state',{detail:{isActive}}));
  });
},loadingFinished(){},gameplayStart(){},gameplayStop(){}};
