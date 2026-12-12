import Phaser from 'phaser';
import { audio } from '../audio';
import { platform } from '../platform';
import { t, lang } from '../i18n';
import { text, iconButton, drawSettingsIcon } from '../ui';
import { paintUiPanel } from '../ui-skin';
import { startup } from './BootScene';
import { fullBleed } from '../fullBleed';
import { showSettings, showRecords } from '../settings';
import { trackScreen } from '../analytics';
import { TITLE_LOOPS } from '../titleArt';
import { save } from '../save';

const HERO_PLACEMENT = {
  ledgeX: 303, ledgeY: 638, scaleOnBackdrop: 0.385,
  soleX: 341, soleY: 661, capeY: 250, beaconX: 225, beaconY: 100.5,
} as const;
const PLAY = { width: 296, height: 82, glow: 0.72, swing: 0.18, period: 3.6 } as const;

export class TitleScene extends Phaser.Scene {
  private animate?: (seconds: number) => void;
  private seconds = 0;
  private motion = true;

  constructor() { super('Title'); }

  create(): void {
    trackScreen('loading');
    platform.gameplayStop();
    this.cameras.main.setBackgroundColor('#080b27');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    this.seconds = 0;
    this.animate = undefined;

    const backdrop = this.add.image(0, 0, 'neon-title-backdrop').setOrigin(0).setName('trapzero-title-background');
    const water = this.add.image(0, 0, 'neon-title-water', 0).setOrigin(0).setName('title-water');
    const shadow = this.add.image(0, 0, 'glow').setTint(0x071226).setAlpha(0.75);
    const cape = this.add.image(0, 0, 'neon-title-cape', 0).setOrigin(0).setName('title-cape');
    const hero = this.add.image(0, 0, 'neon-title-hero').setOrigin(0).setName('title-hero');
    const beacon = this.add.image(0, 0, 'glow').setTint(0x63e8ff).setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0.2).setName('title-beacon');
    const logoHalo = this.add.image(0, 0, 'glow').setTint(0x7370ff).setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0.14).setName('title-logo-halo');
    const logo = this.add.image(0, 0, 'neon-title-logo').setName('title-logo');
    let shine: Phaser.FX.Shine | undefined;
    let playGlow: Phaser.GameObjects.Image | undefined;
    const refreshMotion = () => {
      this.motion = !save.reduceMotion && save.sceneryMotion !== false && !reducedMotion.matches;
      if (!this.motion) playGlow?.setAlpha(PLAY.glow);
      if (this.motion) shine ??= logo.preFX?.addShine(0.27, 0.085, 2.6);
      else if (shine) {
        logo.preFX?.remove(shine);
        shine = undefined;
      }
    };
    refreshMotion();
    reducedMotion.addEventListener('change', refreshMotion);
    this.events.on('presentation-changed', refreshMotion);
    this.events.on('scenery-motion-changed', refreshMotion);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      reducedMotion.removeEventListener('change', refreshMotion);
      this.events.off('presentation-changed', refreshMotion);
      this.events.off('scenery-motion-changed', refreshMotion);
    });

    const copyright = text(this, 0, 0, 'Interest LLC. & COMINO Inc. All Rights Reserved.', 20, '#d7e5fa', '#061124', false)
      .setName('title-copyright').setResolution(3).setShadow(0, 1.5, '#061124', 4, true, true);
    let playButton: Phaser.GameObjects.Container | undefined;
    let settings: Phaser.GameObjects.Container | undefined;
    let records: Phaser.GameObjects.Container | undefined;
    let started = false;
    let arrangeControls = () => {};
    const play = () => {
      if (started || document.querySelector('.game-dialog')) return;
      started = true;
      audio.unlock();
      audio.sfx('click');
      this.scene.start('Menu');
    };

    fullBleed(this, (x, y, width, height, fit, insets) => {
      this.cameras.main.setRoundPixels(false).setViewport(0, 0, width, height).setScroll(x, y);
      const safeLeft = x + insets.left / fit;
      const safeTop = y + insets.top / fit;
      const safeWidth = width - (insets.left + insets.right) / fit;
      const safeHeight = height - (insets.top + insets.bottom) / fit;
      const cover = Math.max(width / backdrop.width, height / backdrop.height);
      const pageX = x + (width - backdrop.width * cover) / 2;
      const pageY = y + height - backdrop.height * cover;
      backdrop.setPosition(pageX, pageY).setScale(cover);
      water.setPosition(pageX + 453 * cover, pageY + 837 * cover).setDisplaySize(710 * cover, 104 * cover);

      const ledgeX = pageX + HERO_PLACEMENT.ledgeX * cover;
      const ledgeY = pageY + HERO_PLACEMENT.ledgeY * cover;
      const actorScale = HERO_PLACEMENT.scaleOnBackdrop * cover;
      const robotX = ledgeX - HERO_PLACEMENT.soleX * actorScale;
      const robotY = ledgeY - HERO_PLACEMENT.soleY * actorScale;
      hero.setPosition(robotX, robotY).setScale(actorScale);
      cape.setPosition(robotX, robotY + HERO_PLACEMENT.capeY * actorScale).setScale(actorScale);
      shadow.setPosition(ledgeX, ledgeY + 1).setDisplaySize(132 * actorScale, 22.5 * actorScale);
      beacon.setPosition(robotX + HERO_PLACEMENT.beaconX * actorScale, robotY + HERO_PLACEMENT.beaconY * actorScale)
        .setDisplaySize(113 * actorScale, 113 * actorScale);

      const uiHeight = Math.min(760, safeHeight);
      const uiTop = safeTop + (safeHeight - uiHeight) / 2;
      const centerX = safeLeft + safeWidth / 2;
      const logoW = Math.min(650, safeWidth * 0.53);
      logo.setPosition(centerX, uiTop + uiHeight * 0.283).setDisplaySize(logoW, logoW * logo.height / logo.width);
      logoHalo.setPosition(logo.x, logo.y).setDisplaySize(logoW * 0.95, logoW * 0.55);
      const playY = uiTop + uiHeight * 0.598;
      copyright.setPosition(safeLeft + safeWidth / 2, safeTop + safeHeight - 19)
        .setScale(Math.max(1, 11 / (20 * fit)));
      arrangeControls = () => {
        const playScale = Math.max(1, 44 / (PLAY.height * fit));
        playButton?.setPosition(centerX, playY).setScale(playScale);
        const iconScale = Math.max(1, 44 / (64 * fit));
        const spacing = 43 * iconScale;
        const toolsY = playY + (PLAY.height / 2 + 5) * playScale + spacing;
        settings?.setPosition(centerX - spacing, toolsY).setScale(iconScale);
        records?.setPosition(centerX + spacing, toolsY).setScale(iconScale);
      };
      arrangeControls();
    });

    void startup.ready.then(() => {
      if (!this.scene.isActive()) return;
      const { control, halo } = this.playControl(play);
      playButton = control;
      playGlow = halo;
      settings = iconButton(this, 0, 0, drawSettingsIcon, () => showSettings(this, () => {}, () => this.scene.restart()))
        .setName('title-settings').setData('accessible-label', t('settings'));
      records = iconButton(this, 0, 0, g => {
        g.fillStyle(0xf5fbff).fillRoundedRect(-10, -14, 20, 21, 4).fillRect(-3, 6, 6, 9).fillRoundedRect(-12, 14, 24, 4, 2);
        g.lineStyle(3, 0xf5fbff).strokeRoundedRect(-18, -12, 9, 13, 4).strokeRoundedRect(9, -12, 9, 13, 4);
      }, () => showRecords(this)).setName('title-records')
        .setData('accessible-label', lang === 'ko' ? '플레이 기록' : lang === 'ja' ? 'プレイ記録' : 'Records');
      arrangeControls();
      startup.dismissLoadingScreen();
      if (this.motion) this.cameras.main.fadeIn(240, 0, 0, 0);
      this.input.keyboard?.on('keydown-ENTER', play);
      this.input.keyboard?.on('keydown-SPACE', play);

      this.animate = seconds => {
        const capeLoop = TITLE_LOOPS['neon-title-cape'];
        const waterLoop = TITLE_LOOPS['neon-title-water'];
        cape.setFrame(Math.floor(seconds * capeLoop.fps) % capeLoop.frames);
        water.setFrame(Math.floor(seconds * waterLoop.fps) % waterLoop.frames);
        beacon.setAlpha(0.18 + 0.085 * Math.sin(seconds * 1.65));
        halo.setAlpha(PLAY.glow + PLAY.swing * Math.sin(seconds * Math.PI * 2 / PLAY.period));
        logoHalo.setAlpha(0.14 + 0.04 * Math.sin(seconds * 1.1));
      };
    });
  }

  update(_time: number, delta: number): void {
    if (!this.motion || !this.animate || !platform.appActive || document.hidden) return;
    this.seconds += Math.min(delta, 50) / 1000;
    this.animate(this.seconds);
  }

  private playControl(activate: () => void): { control: Phaser.GameObjects.Container; halo: Phaser.GameObjects.Image } {
    const control = this.add.container(0, 0).setSize(PLAY.width, PLAY.height).setName('title-play')
      .setData('accessible-label', t('play')).setInteractive({ useHandCursor: true });
    const halo = this.add.image(0, 0, '__DEFAULT').setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(PLAY.glow).setName('title-play-glow');
    paintUiPanel(halo, PLAY.width, PLAY.height, 'coral', 'glow');
    const panel = this.add.image(0, 0, '__DEFAULT');
    const glyph = this.add.graphics();
    const label = text(this, 0, 0, t('play'), 30, '#fff8f1', '#620d36', true, 'emphasis');
    label.setScale(Math.min(1, 177 / label.width));
    label.x = 14;
    glyph.setPosition(-label.displayWidth / 2 - 9, 0);
    glyph.fillStyle(0xfff8f1).fillTriangle(-7, -11, -7, 11, 11, 0);
    const paint = (state: 'rest' | 'hover' | 'pressed') => paintUiPanel(panel, PLAY.width, PLAY.height, 'coral', state);
    paint('rest');
    control.add([halo, panel, glyph, label]);
    control.on('pointerover', () => paint('hover'));
    control.on('pointerout', () => paint('rest'));
    control.on('pointerdown', () => { paint('pressed'); activate(); });
    return { control, halo };
  }
}
