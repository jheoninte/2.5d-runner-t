import type { Lang } from './langs';

/** Only supplied localized artwork belongs here; all other UI languages use English. */
const LOGOS: Partial<Record<Lang, string>> = {
  en: 'title-logo-en', ko: 'title-logo-ko', ja: 'title-logo-ja', zh: 'title-logo-zh',
};

export const TITLE_ART = {
  'trapzero-title': 'trapzero-title.png',
  'trapzero-logo': 'trapzero-logo.png',
  'title-logo-en': 'logo-en.webp',
  'title-logo-ko': 'logo-ko.webp',
  'title-logo-ja': 'logo-ja.webp',
  'title-logo-zh': 'logo-zh.webp',
  'title-chamber': 'chamber.webp',
  'title-robot': 'robot.webp',
  'neon-title-backdrop': 'cavern-title.webp',
  'neon-title-logo': 'neon-title-logo.webp',
  'neon-title-hero': 'neon-title-robot.webp',
} as const;

export const TITLE_LOOPS = {
  'neon-title-cape': { file: 'neon-title-cape.webp', frameWidth: 300, frameHeight: 186, frames: 24, fps: 10 },
  'neon-title-water': { file: 'neon-title-water.webp', frameWidth: 568, frameHeight: 84, frames: 24, fps: 12 },
} as const;

export function titleLogo(language: Lang): string {
  return LOGOS[language] ?? 'title-logo-en';
}
