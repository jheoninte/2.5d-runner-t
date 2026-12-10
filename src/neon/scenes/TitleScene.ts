import Phaser from 'phaser';
import { W, H } from '../sim';
import { audio } from '../audio';
import { platform } from '../platform';
import { t, lang } from '../i18n';
import { text, drawSettingsIcon } from '../ui';
import { startup } from './BootScene';
import { fullBleed } from '../fullBleed';
import { showSettings, showRecords } from '../settings';
import { trackScreen } from '../analytics';

/** Owner-supplied finished cover with real controls over the illustration. */
export class TitleScene extends Phaser.Scene {
  constructor() { super('Title'); }

  create(): void {
    trackScreen('loading');
    platform.gameplayStop();
    this.cameras.main.setBackgroundColor('#080b27');
    const cover = fullBleed(this);
    cover(this.add.image(W / 2, H / 2, 'trapzero-title').setName('trapzero-title-background'));
    // The supplied cover already contains its finished logo. Never draw it twice.
    const loading = text(this, W / 2, 458, t('loading'), 23, '#c7faff', '#091b38').setName('loading-label');
    const copyright = text(this, W / 2, H - 18,
      'Interest LLC. & COMINO Inc. All Rights Reserved.', 22, '#d7e5fa', '#061124', false)
      .setName('title-copyright');
    copyright.setResolution(3);
    let started = false;
    const play = () => {
      if (started || document.querySelector('.game-dialog')) return;
      started = true; audio.unlock(); audio.sfx('click'); this.scene.start('Menu');
    };
    void startup.ready.then(() => {
      if (!this.scene.isActive()) return;
      loading.destroy();
      this.action(446, 250, 68, 'title-play', t('play'), g => {
        g.fillStyle(0xf2ffff).fillTriangle(-12,-19,-12,19,19,0);
      }, play, true);
      this.action(535, 180, 52, 'title-settings', t('settings'), drawSettingsIcon,
        () => showSettings(this, () => {}, () => this.scene.restart()));
      this.action(610, 180, 52, 'title-records', lang === 'ko' ? '플레이 기록' : lang === 'ja' ? 'プレイ記録' : 'Records', g => {
        g.fillStyle(0xf5fbff).fillRoundedRect(-12,-18,24,25,4).fillRect(-3,7,6,12).fillRoundedRect(-14,18,28,5,2);
        g.lineStyle(4,0xf5fbff).strokeRoundedRect(-23,-15,12,17,5).strokeRoundedRect(11,-15,12,17,5);
      }, () => showRecords(this));
      this.input.keyboard?.on('keydown-ENTER', play);
      this.input.keyboard?.on('keydown-SPACE', play);
    });
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) this.cameras.main.fadeIn(250, 5, 8, 27);
  }

  private action(y: number, width: number, height: number, name: string, label: string,
    icon: (graphics: Phaser.GameObjects.Graphics) => void, activate: () => void, primary = false): void {
    const container = this.add.container(W / 2, y).setName(name);
    const panel = this.add.graphics();
    const points = new Phaser.Geom.Polygon([-width/2+18,-height/2,width/2-18,-height/2,width/2,-height/2+18,width/2,height/2-18,width/2-18,height/2,-width/2+18,height/2,-width/2,height/2-18,-width/2,-height/2+18]).points;
    const draw = (pressed=false) => {
      panel.clear();
      panel.fillStyle(pressed?0x153956:0x071b31,0.94).fillPoints(points,true);
      panel.lineStyle(primary?12:7,0x20dfff,primary?0.10:0.05).strokePoints(points,true);
      panel.lineStyle(primary?5:3,0x38cfff,0.28).strokePoints(points,true);
      panel.lineStyle(primary?2.5:1.5,primary?0xa1ffff:0x7bc6ee,1).strokePoints(points,true);
    };
    draw(); const glyph = this.add.graphics(); icon(glyph);
    container.add([panel,glyph]);
    const canvas = this.game.canvas.getBoundingClientRect();
    container.setSize(width, Math.min(82,Math.max(height,44*H/canvas.height))).setInteractive({useHandCursor:true});
    container.setData('accessible-label',label);
    container.on('pointerover',()=>draw(true));container.on('pointerout',()=>draw());
    container.on('pointerdown',()=>{draw(true);audio.unlock();audio.sfx('click');activate();});
  }
}
