export type Settings = { muted: boolean; reduceMotion: boolean; quality: 'high' | 'balanced' };
export const SAVE_KEY = 'afterlight.prototype.v1';
const initial: Settings = { muted: false, reduceMotion: matchMedia('(prefers-reduced-motion: reduce)').matches, quality: 'high' };
export const settings: Settings = (() => {
  try {
    const data = JSON.parse(localStorage.getItem(SAVE_KEY) ?? '{}');
    return { muted: typeof data.muted === 'boolean' ? data.muted : initial.muted,
      reduceMotion: initial.reduceMotion || data.reduceMotion === true,
      quality: data.quality === 'balanced' ? 'balanced' : 'high' } as Settings;
  } catch { return { ...initial }; }
})();
export function storeSettings() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(settings)); } catch { /* Session settings still work. */ } }
