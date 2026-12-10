import Phaser from 'phaser';
import { LEVELS } from '../levels';
import { W } from '../sim';
import { t, lang, type Key } from '../i18n';
import { CHAPTERS } from '../chapters';
import { LANG_LABEL } from '../langs';
import { save, persist } from '../save';
import { reconcileProgress } from '../progression';
import { audio } from '../audio';
import { platform } from '../platform';
import { trackScreen } from '../analytics';
import { text, drawSettingsIcon, drawLockIcon } from '../ui';
import { showLanguages, showSettings } from '../settings';
import { homePanel, homeButton } from '../home-skin';
import { idleRobot } from '../idleRobot';
import { fullBleed } from '../fullBleed';
import { CAMPAIGN_PAGE_SIZE, expansionChapterName } from '../campaign';
import { gameCenter } from '../mobile/gameCenter';

const HOME_HEIGHT = 852;
const GRID_LEFT = 76;
const COLUMN_GAP = 16;
const CARD_WIDTH = (W - GRID_LEFT * 2 - COLUMN_GAP * 4) / 5;
const CARD_HEIGHT = 94;
const NUMBER_WIDTH = 65;
const FIRST_ROW = 248;
const ROW_STEP = 128;

export class MenuScene extends Phaser.Scene {
  private sel = 0;
  private starting = false;
  private cards: Phaser.GameObjects.Container[] = [];
  private page = 0;
  private renderedPage=-1;
  private gridExtension = 0;
  private chapterLabels: Phaser.GameObjects.Container[] = [];
  private pageLabel!: Phaser.GameObjects.Text;
  private previousPage!: Phaser.GameObjects.Container;
  private nextPage!: Phaser.GameObjects.Container;

  constructor() { super('Menu'); }

  create(): void {
    trackScreen('menu');
    this.starting = false;
    this.cards = [];
    this.chapterLabels = [];
    this.renderedPage=-1;
    this.gridExtension = 0;
    if(reconcileProgress(save,LEVELS.length))persist();
    void gameCenter.sync();
    this.sel = Math.min(save.unlocked, LEVELS.length - 1);
    this.page = Math.floor(this.sel / CAMPAIGN_PAGE_SIZE);
    platform.gameplayStop();

    const roof = this.add.image(0, 0, 'home-roof').setOrigin(.5, 0).setDepth(-2);
    const sill = this.add.image(0, 0, 'home-sill').setOrigin(.5, 1).setDepth(-2);
    let fit = 1;
    let mascot: Phaser.GameObjects.Sprite | undefined;
    let resizeToolbar: (scale: number) => void = () => {};
    const cover = fullBleed(this, (x, y, width, height, scale) => {
      fit = scale;
      this.cameras.main.setRoundPixels(false).setViewport(0, 0, width, height).setScroll(x, y);
      roof.setPosition(x + width / 2, y).setDisplaySize(width, 154);
      sill.setPosition(x + width / 2, y + height).setDisplaySize(width, 192);
      const extension = Phaser.Math.Clamp(Math.floor((width - W - 60) / 80) * 24, 0, 144);
      if (extension !== this.gridExtension) {
        this.gridExtension = extension;
        mascot?.setX(GRID_LEFT + 86 - extension);
        if (this.renderedPage >= 0) {
          this.renderedPage = -1;
          this.highlight();
        }
      }
      resizeToolbar(scale);
    }, HOME_HEIGHT);
    cover(this.add.image(W / 2, HOME_HEIGHT / 2, 'home-cavern').setName('home-scenery').setDepth(-10));

    this.add.image(W / 2, 83, 'trapzero-logo').setDisplaySize(332, 166).setName('home-logo');
    const tagline = text(this, W / 2, 166, t('tagline'), 24, '#f4f9ff', '#071525', true, 'emphasis');
    if (tagline.width > 420) tagline.setScale(420 / tagline.width);
    mascot = idleRobot(this, GRID_LEFT + 86 - this.gridExtension, 169).setScale(1.04);

    this.renderPage();
    this.previousPage = homeButton(this, W/2 - 273, 735, 193, 83, '', () => this.changePage(-1), 32).setName('home-page-prev');
    this.nextPage = homeButton(this, W/2 + 273, 735, 193, 83, '', () => this.changePage(1), 32).setName('home-page-next');
    for (const [control, direction] of [[this.previousPage,-1],[this.nextPage,1]] as const) {
      const arrow = this.add.graphics().lineStyle(5,0xdcf8ff);
      arrow.lineBetween(-direction*21,0,direction*21,0).lineBetween(direction*21,0,direction*5,-15)
        .lineBetween(direction*21,0,direction*5,15);
      control.add(arrow);
    }
    this.pageLabel = text(this, W/2, 735, '', 28, '#f4f9ff', '#09192b', true, 'emphasis').setName('home-page-label');

    const settings = homeButton(this, 0, 0, 64, 60, '', () => showSettings(this), 20).setName('home-settings');
    const gear = this.add.graphics();
    drawSettingsIcon(gear);
    settings.add(gear);
    const language = this.langButton();
    for (const control of [settings,language]) {
      control.setDepth(5);
      // Base gesture animation from button() is applied on top of safe-area scaling.
      control.on('pointerover', () => control.setScale(control.getData('toolbar-scale') * 1.04));
      control.on('pointerout', () => control.setScale(control.getData('toolbar-scale')));
    }
    resizeToolbar = (scale) => {
      const unit = Math.min(1.85, Math.max(1, 44 / (60 * scale)));
      settings.setPosition(W - 23 - 32 * unit, 34 + 30 * unit);
      language.setPosition(W - 23 - (64 + 15 + 80) * unit, settings.y);
      for (const control of [settings,language]) control.setScale(unit).setData('toolbar-scale',unit);
    };
    resizeToolbar(fit);

    this.highlight();
    audio.playTrack('menu');
    const kb = this.input.keyboard!;
    kb.on('keydown-ESC', () => { if (!this.starting) showSettings(this); });
    kb.on('keydown-LEFT', () => this.move(-1));
    kb.on('keydown-A', () => this.move(-1));
    kb.on('keydown-RIGHT', () => this.move(1));
    kb.on('keydown-D', () => this.move(1));
    kb.on('keydown-UP', () => this.move(-5));
    kb.on('keydown-W', () => this.move(-5));
    kb.on('keydown-DOWN', () => this.move(5));
    kb.on('keydown-S', () => this.move(5));
    kb.on('keydown-ENTER', () => void this.start(this.sel));
    kb.on('keydown-SPACE', () => void this.start(this.sel));
    kb.on('keydown-PAGE_UP', () => this.changePage(-1));
    kb.on('keydown-PAGE_DOWN', () => this.changePage(1));
    this.input.on('wheel', (_pointer: unknown, _objects: unknown, _dx: number, dy: number) => {
      if (Math.abs(dy) > 10) this.changePage(dy > 0 ? 1 : -1);
    });
    let swipeX: number | undefined;
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => { swipeX = pointer.x; });
    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      const from=swipeX;swipeX=undefined;
      if (from!==undefined&&Math.abs(pointer.x - from) > 150) this.changePage(pointer.x < from ? 1 : -1);
    });
    this.input.on('gameout',()=>{swipeX=undefined;});
    this.input.once('pointerdown', () => audio.unlock());
    kb.once('keydown', () => audio.unlock());

  }

  private langButton(): Phaser.GameObjects.Container {
    const control = homeButton(this, 0, 0, 160, 60, LANG_LABEL[lang], () => {
      showLanguages(this, () => this.scene.restart());
    }, 22, 'violet').setName('home-language');
    const globe = this.add.graphics().setPosition(-48, 0);
    globe.lineStyle(2, 0xf3f8ff).strokeCircle(0, 0, 13).strokeEllipse(0, 0, 12, 26);
    globe.lineBetween(-12, 0, 12, 0);
    control.add(globe);
    const label = control.list.find(child => child instanceof Phaser.GameObjects.Text) as Phaser.GameObjects.Text;
    label.x = 14;
    return control;
  }

  /** Keep menu object/texture cost bounded as the campaign grows beyond 500 stages. */
  private renderPage():void {
    this.cards.forEach(c=>c.destroy());this.chapterLabels.forEach(t=>t.destroy());
    this.cards=[];this.chapterLabels=[];this.renderedPage=this.page;
    const start=this.page*CAMPAIGN_PAGE_SIZE;
    const end=Math.min(LEVELS.length,start+CAMPAIGN_PAGE_SIZE);
    const left = GRID_LEFT - this.gridExtension;
    const cardWidth = CARD_WIDTH + 2 * this.gridExtension / 5;
    for(let chapter=Math.floor(start/5);chapter<Math.ceil(end/5);chapter++){
      const accent=CHAPTERS[Math.min(chapter,CHAPTERS.length-1)].accent;
      const name=chapter<4?t(`chapter${chapter+1}` as Key):expansionChapterName(chapter,lang);
      const heading = this.add.container(left, FIRST_ROW - CARD_HEIGHT / 2 - 17 + (chapter % 4) * ROW_STEP);
      const label = text(this,0,0,`${chapter+1}  ·  ${name}`,21,'#'+accent.toString(16).padStart(6,'0'),'#0a1a2e',true,'emphasis')
        .setPadding(0,4).setOrigin(0,.5).setName(`chapter-label-${chapter+1}`);
      const rule = this.add.graphics();
      rule.lineStyle(5,accent,.19).lineBetween(0,14,cardWidth,14);
      rule.lineStyle(2,accent,.92).lineBetween(0,14,cardWidth,14);
      heading.add([rule,label]);
      this.chapterLabels.push(heading);
    }
    for(let i=start;i<end;i++)this.card(left+cardWidth/2+(i%5)*(cardWidth+COLUMN_GAP),FIRST_ROW+Math.floor((i%CAMPAIGN_PAGE_SIZE)/5)*ROW_STEP,cardWidth,CARD_HEIGHT,i,LEVELS[i].name[lang]);
  }

  private card(x: number, y: number, w: number, h: number, i: number, name: string): void {
    const locked = i > save.unlocked;
    const c = this.add.container(x, y).setName(`level-card-${i + 1}`).setData('locked', locked).setData('index',i);
    const normal = homePanel(this,w,h,locked?'locked':'open',NUMBER_WIDTH);
    const selection = homePanel(this,w,h,'focus',NUMBER_WIDTH).setName('stage-selection').setVisible(false);
    const number = text(this, -w / 2 + NUMBER_WIDTH / 2, 0, String(i + 1), 43,
      locked ? '#eed2f7' : '#ffffff', '#101c36');
    if (number.width > NUMBER_WIDTH - 8) number.setScale((NUMBER_WIDTH - 8) / number.width);
    c.add([normal,selection,number]);
    if (locked) {
      const lock = this.add.graphics().setPosition(NUMBER_WIDTH / 2, -3).setName('stage-lock');
      drawLockIcon(lock,0xecd2f4); c.add(lock);
    } else {
      const best = save.bestDeaths[i];
      const centerX = NUMBER_WIDTH / 2, maxW = w - NUMBER_WIDTH - 16;
      const label = text(this, centerX, best === undefined ? 0 : -15, name, 25, '#ffffff', undefined, true, 'emphasis').setPadding(2, 4);
      const fit = (value: Phaser.GameObjects.Text, copy: string) => {
        const chars = Array.from(new Intl.Segmenter(lang, { granularity: 'grapheme' }).segment(copy), part => part.segment);
        value.setText(copy);
        while (value.width > maxW && chars.length) { chars.pop(); value.setText(chars.join('') + '...'); }
      };
      fit(label, name); label.setName('stage-name'); c.add(label);
      if (best !== undefined) {
        const detail = text(this, centerX, 22, `${best} ${t('deaths')}`, 16, '#c0d6ee').setPadding(0, 3);
        detail.setName('stage-record'); fit(detail, `${best} ${t('deaths')}`); c.add(detail);
      }
    }
    c.setSize(w, h);
    if (!locked) {
      c.setInteractive({ useHandCursor: true });
      c.on('pointerover', () => { this.sel = i; this.highlight(); });
      let pressedAt={x:0,y:0};
      c.on('pointerdown', (p:Phaser.Input.Pointer) => {pressedAt={x:p.x,y:p.y};});
      c.on('pointerup', (p:Phaser.Input.Pointer) => {if(Math.hypot(p.x-pressedAt.x,p.y-pressedAt.y)<20)void this.start(i);});
    }
    this.cards.push(c);
  }

  private move(d: number): void {
    const n = Phaser.Math.Clamp(this.sel + d, 0, Math.min(save.unlocked, LEVELS.length - 1));
    if (n !== this.sel) { this.sel = n; this.page = Math.floor(n / CAMPAIGN_PAGE_SIZE); audio.unlock(); audio.sfx('click'); this.highlight(); }
  }

  private changePage(delta: number): void {
    if (this.starting) return;
    const next = Phaser.Math.Clamp(this.page + delta, 0, Math.ceil(LEVELS.length / CAMPAIGN_PAGE_SIZE) - 1);
    if (next === this.page) return;
    this.page = next;
    this.sel = this.page * CAMPAIGN_PAGE_SIZE;
    audio.unlock(); audio.sfx('click'); this.highlight();
  }

  private highlight(): void {
    if(this.renderedPage!==this.page)this.renderPage();
    this.cards.forEach((c) => {
      (c.getByName('stage-selection') as Phaser.GameObjects.Image).setVisible(!c.getData('locked') && c.getData('index') === this.sel);
    });
    this.pageLabel.setText(`${this.page * CAMPAIGN_PAGE_SIZE + 1}–${Math.min(LEVELS.length,(this.page + 1) * CAMPAIGN_PAGE_SIZE)} / ${LEVELS.length}`);
    this.previousPage.setAlpha(this.page>0?1:0.3);
    this.nextPage.setAlpha(this.page<Math.ceil(LEVELS.length / CAMPAIGN_PAGE_SIZE)-1?1:0.3);
  }

  private async start(i: number): Promise<void> {
    if (this.starting || i > save.unlocked) return;
    this.starting = true;
    audio.unlock();
    audio.sfx('click');
    await Promise.resolve();
    this.scene.start('Game', { index: i });
  }
}
