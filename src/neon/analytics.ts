import { Capacitor, registerPlugin } from '@capacitor/core';
import { type AnalyticsEvent } from './analytics-session';

interface AnalyticsPlugin { logEvent(event: AnalyticsEvent): Promise<void>; }
const native = registerPlugin<AnalyticsPlugin>('TrapZeroAnalytics');
export function logAnalyticsEvent(event: AnalyticsEvent): void {
  if (!Capacitor.isNativePlatform()) return;
  void native.logEvent(event).catch(() => {});
}
export function trackScreen(screen: 'loading'|'menu'|'gameplay'|'pause'|'complete'|'settings'|'language'|'records'): void {
  logAnalyticsEvent({name:'screen_view',parameters:{screen_name:screen,screen_class:'TrapZeroGame'}});
}
