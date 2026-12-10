import { trackScreen } from './analytics';
import { appendArtSettings } from '../render/presentation';
import Phaser from 'phaser';
import { LANGS, LANG_NAME, type Lang } from './langs';
import { lang, setLang, t } from './i18n';
import { fontStack, loadFonts } from './typography';
import { audio } from './audio';
import { haptics } from './haptics';
import { gameCenter } from './mobile/gameCenter';
import { save, persist } from './save';
import sceneryLabels from './locales/scenery.json';

const paths = {
  check: '<path d="m5 12 4 4L19 6"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  sound: '<path d="M11 5 6 9H3v6h3l5 4zM15 8a6 6 0 0 1 0 8M18 5a10 10 0 0 1 0 14"/>',
  vibration: '<rect x="8" y="4" width="8" height="16" rx="2"/><path d="m4 6-2 3 2 3-2 3 2 3m16-12 2 3-2 3 2 3-2 3"/>',
};
function glyph(name: keyof typeof paths, off = false): string {
  return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${paths[name]}${off ? '<path class="off-slash" d="m3 3 18 18"/>' : ''}</svg>`;
}
function icon(name: keyof typeof paths, label: string, action: () => void): HTMLButtonElement {
  const b = document.createElement('button');
  b.className = 'ui-icon'; b.type = 'button'; b.ariaLabel = label; b.title = label;
  b.innerHTML = glyph(name); b.onclick = () => { audio.unlock(); audio.sfx('click'); action(); };
  return b;
}

/** Native HTML dialogs preserve keyboard focus, readable type and 48px hit areas over the canvas. */
function modal(scene: Phaser.Scene, title: string, build: (body: HTMLElement, close: () => void) => void,
  options: { closeButton?: boolean; screen?: 'settings'|'language'|'records' } = {}): void {
  if (document.querySelector('.game-dialog')) return;
  trackScreen(options.screen ?? 'settings');
  const previous = document.activeElement as HTMLElement | null;
  const inputEnabled = scene.input.enabled;
  const keyboardEnabled = scene.input.keyboard?.enabled;
  scene.input.enabled = false;
  if (scene.input.keyboard) { scene.input.keyboard.resetKeys(); scene.input.keyboard.enabled = false; }
  const dialog = document.createElement('dialog');
  dialog.className = 'game-dialog';
  if (options.closeButton === false) dialog.classList.add('centered-heading'); dialog.setAttribute('aria-labelledby', 'dialog-heading');
  const heading = document.createElement('h2'); heading.id = 'dialog-heading'; heading.textContent = title;
  const header = document.createElement('header'); header.append(heading);
  const close = () => {
    dialog.close(); dialog.remove();
    scene.input.enabled = inputEnabled;
    if (scene.input.keyboard) scene.input.keyboard.enabled = keyboardEnabled ?? true;
    scene.events.off(Phaser.Scenes.Events.SHUTDOWN, close);
    previous?.focus();
  };
  if (options.closeButton !== false) header.append(icon('close', t('close'), close));
  dialog.append(header);
  const body = document.createElement('div'); body.className = 'dialog-body'; dialog.append(body);
  build(body, close);
  // Phaser captures global gameplay keys; keep dialog navigation inside the modal.
  dialog.addEventListener('keydown', event => {
    event.stopPropagation();
    if (event.key === 'Escape') { event.preventDefault(); close(); }
  });
  dialog.addEventListener('keyup', event => event.stopPropagation());
  dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
  document.body.append(dialog); dialog.showModal();
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, close);
}

export function showLanguages(scene: Phaser.Scene, applied: () => void): void {
  let pending: Lang = lang;
  modal(scene, t('gameLanguage'), (body, close) => {
    body.closest('dialog')?.classList.add('language-dialog');
    const description = document.createElement('p'); description.className = 'language-description';
    description.textContent = t('languageDescription'); body.append(description);
    const list = document.createElement('div'); list.className = 'language-grid'; list.setAttribute('role', 'group'); list.ariaLabel = t('language');
    const choices: HTMLButtonElement[] = [];
    for (const code of LANGS) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'language-choice'; b.lang = code; b.dataset.language = code;
      b.autofocus = code === lang;
      b.style.fontFamily = fontStack(code);
      const name = document.createElement('span'); name.textContent = LANG_NAME[code];
      const mark = document.createElement('span'); mark.className = 'selection-mark'; mark.innerHTML = glyph('check');
      b.append(name, mark);
      const paint = () => choices.forEach(choice => choice.setAttribute('aria-pressed', String(choice.dataset.language === pending)));
      b.onclick = () => { pending = code; audio.unlock(); audio.sfx('click'); paint(); };
      b.setAttribute('aria-pressed', String(code === pending));
      choices.push(b); list.append(b);
    }
    body.append(list);
    const footer = document.createElement('footer');
    footer.className = 'language-footer';
    const apply = icon('check', t('apply'), () => {
      const selected = pending;
      apply.disabled = true; apply.setAttribute('aria-busy', 'true');
      choices.forEach(choice => { choice.disabled = true; });
      void Promise.race([loadFonts(selected), new Promise<void>(resolve => setTimeout(resolve, 4000))]).then(() => {
        if (!body.isConnected || !scene.sys.isActive()) return;
        setLang(selected); close(); applied();
      });
    });
    apply.classList.add('confirm'); apply.dataset.action = 'apply-language'; footer.append(apply); body.append(footer);
  }, { closeButton: false, screen: 'language' });
}

export function showSettings(scene: Phaser.Scene, changed: () => void = () => {}, languageApplied: () => void = () => { scene.scene.restart(); }): void {
  modal(scene, t('settings'), (body, close) => {
    const options = document.createElement('div'); options.className = 'setting-options';
    for (const setting of ['sound', 'vibration'] as const) {
      const group = document.createElement('div'); group.className = 'setting-option';
      const label = document.createElement('p'); label.textContent = t(setting);
      const enabled = () => setting === 'sound' ? !audio.muted : haptics.enabled;
      const b = icon(setting, t(setting), () => {
        if (setting === 'sound') audio.setMuted(!audio.muted); else haptics.setEnabled(!haptics.enabled);
        paint(); changed();
      });
      const paint = () => {
        b.setAttribute('aria-pressed', String(enabled())); b.innerHTML = glyph(setting, !enabled());
        b.title = `${t(setting)} · ${t(enabled() ? 'on' : 'off')}`;
      };
      b.dataset.setting = setting; paint(); group.append(label, b); options.append(group);
    }
    body.append(options);
    const scenery = document.createElement('button');
    scenery.type = 'button'; scenery.className = 'settings-language'; scenery.dataset.setting = 'scenery-motion';
    // Native system fallback covers this DOM-only label without expanding the game font atlas.
    scenery.style.fontFamily = 'system-ui, sans-serif';
    const paintScenery = () => {
      const enabled = save.sceneryMotion !== false;
      scenery.textContent = `${sceneryLabels[lang]} · ${t(enabled ? 'on' : 'off')}`;
      scenery.setAttribute('aria-pressed', String(enabled));
    };
    scenery.onclick = () => {
      save.sceneryMotion = save.sceneryMotion === false; persist(); paintScenery();
      scene.events.emit('scenery-motion-changed'); changed();
    };
    paintScenery(); body.append(scenery);
    appendArtSettings(body,()=>{scene.events.emit('presentation-changed');changed();});
    const languageButton = document.createElement('button'); languageButton.type = 'button';
    languageButton.className = 'settings-language'; languageButton.dataset.action = 'change-language';
    const languageLabel = document.createElement('span'); languageLabel.textContent = t('gameLanguage');
    const languageValue = document.createElement('strong'); languageValue.textContent = LANG_NAME[lang] + ' ›';
    languageButton.append(languageLabel, languageValue);
    languageButton.onclick = () => { audio.sfx('click'); close(); showLanguages(scene, languageApplied); };
    body.append(languageButton);
    if (gameCenter.supported) {
      const achievements = document.createElement('button');
      achievements.type = 'button'; achievements.className = 'settings-language';
      achievements.dataset.action = 'game-center'; achievements.textContent = 'Game Center';
      const status = document.createElement('p'); status.setAttribute('role', 'status');
      achievements.onclick = () => {
        achievements.disabled = true; audio.sfx('click');
        void gameCenter.open().then(ok => {
          if (!achievements.isConnected) return;
          achievements.disabled = false; status.textContent = ok ? '' : t('storeUnavailable');
        });
      };
      body.append(achievements, status);
    }
    body.closest('dialog')?.classList.add('settings-dialog');
    const links = document.createElement('nav'); links.className = 'settings-links';
    for (const [key, url] of [
      ['terms', 'https://www.comino.app/girl-service'],
      ['privacyPolicy', 'https://www.comino.app/girl-privacy'],
      ['support', 'https://www.comino.app/contactus'],
    ] as const) {
      const link = document.createElement('button'); link.type = 'button'; link.textContent = t(key);
      link.dataset.action = key;
      link.onclick = () => { audio.unlock(); audio.sfx('click'); Promise.resolve(window.open(url,'_blank','noopener,noreferrer')).catch(() => { link.textContent = t('storeUnavailable'); }); };
      links.append(link);
    }
    body.append(links);
    const footer = document.createElement('footer'); footer.className = 'language-footer';
    const confirm = icon('check', t('apply'), close); confirm.classList.add('confirm');
    confirm.dataset.action = 'confirm-settings'; footer.append(confirm); body.append(footer);
  }, { closeButton: false });
}


/** Local play records; no association with the old app's Game Center. */
export function showRecords(scene: Phaser.Scene): void {
  const heading = lang === 'ko' ? '플레이 기록' : lang === 'ja' ? 'プレイ記録' : 'Records';
  modal(scene, heading, (body, close) => {
    const records = Object.entries(save.bestTime).filter(([,seconds])=>Number.isFinite(seconds));
    const summary = document.createElement('p');
    summary.textContent = `${lang === 'ko' ? '완료한 스테이지' : lang === 'ja' ? 'クリアしたステージ' : 'Stages completed'}: ${records.length} / 150`;
    body.append(summary);
    const list = document.createElement('div'); list.className = 'title-records-list';
    for (const [index, seconds] of records.sort((a,b)=>Number(a[0])-Number(b[0]))) {
      const line = document.createElement('p');
      line.textContent = `${String(Number(index)+1).padStart(3,'0')}  ·  ${t('time')}: ${seconds.toFixed(1)}s  ·  ${t('deaths')}: ${save.bestDeaths[Number(index)] ?? 0}`;
      list.append(line);
    }
    body.append(list);
    const footer = document.createElement('footer'); footer.className = 'language-footer';
    const confirm = icon('check', t('apply'), close); confirm.classList.add('confirm');
    confirm.dataset.action = 'close-records'; footer.append(confirm); body.append(footer);
  }, {screen:'records'});
}
