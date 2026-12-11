import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import { App } from '@capacitor/app';
import { audio } from './audio';

type ThermalPressure = { limited: boolean };
const display = registerPlugin<{
  setGameplayActive(options: { active: boolean }): Promise<void>;
  getThermalPressure(): Promise<ThermalPressure>;
  addListener(event: 'thermalPressureChanged', listener: (state: ThermalPressure) => void): Promise<PluginListenerHandle>;
}>('TrapZeroDisplay');

// Independent premium app; native state prevents focus flicker from interrupting multi-touch.
export const platform={native:Capacitor.isNativePlatform(),appActive:true,thermalLimited:false,
syncAudioActivity(){audio.setBackground(document.hidden || !this.appActive);},async init(){
  if (!this.native) return;
  let receivedThermalEvent = false;
  void display.addListener('thermalPressureChanged', state => {
    receivedThermalEvent = true;
    this.thermalLimited = state.limited;
  }).then(() => display.getThermalPressure()).then(state => {
    if (!receivedThermalEvent) this.thermalLimited = state.limited;
  }).catch(() => { /* Older native wrappers use the regular render cadence. */ });
  await App.addListener('appStateChange',({isActive})=>{
    this.appActive=isActive;
    this.syncAudioActivity();
    window.dispatchEvent(new CustomEvent('neon:app-state',{detail:{isActive}}));
  });
},loadingFinished(){},gameplayStart(){
  if (this.native && this.appActive && !document.hidden) void display.setGameplayActive({ active: true }).catch(() => {});
},gameplayStop(){
  if (this.native) void display.setGameplayActive({ active: false }).catch(() => {});
}};
