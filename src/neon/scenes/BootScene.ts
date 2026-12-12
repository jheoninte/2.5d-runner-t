import Phaser from 'phaser';
import { makeTextures } from '../art';
import { platform } from '../platform';
import { hydrateLanguage, lang } from '../i18n';
import { audio } from '../audio';
import { save } from '../save';
import { LEVELS, UPCOMING_LEVELS } from '../levels';
import { TITLE_ART, TITLE_LOOPS } from '../titleArt';
import { IDLE_ROBOT } from '../idleRobot';
import { loadFonts } from '../typography';

export const startup = {
  ready: Promise.resolve(),
  dismissLoadingScreen(): void {
    document.getElementById('startup-loading')?.remove();
  },
};

export class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }

  preload(): void {
    this.load.image('concept-crystal', `${import.meta.env.BASE_URL}art/cavern/crystal-cluster.png`);
    this.load.image('concept-metal', `${import.meta.env.BASE_URL}art/cavern/platform-face.png`);
    this.load.image('concept-lantern', `${import.meta.env.BASE_URL}art/cavern/lantern.png`);
    this.load.spritesheet(IDLE_ROBOT.texture, `${import.meta.env.BASE_URL}art/title/robot-idle.png`, {
      frameWidth: IDLE_ROBOT.frameSize, frameHeight: IDLE_ROBOT.frameSize,
    });
    for (const name of ['cavern', 'roof', 'sill']) {
      this.load.image(`home-${name}`, `${import.meta.env.BASE_URL}art/home/${name}.webp`);
    }
    for (const [key, file] of Object.entries(TITLE_ART)) {
      this.load.image(key, `${import.meta.env.BASE_URL}art/title/${file}`);
    }
    for (const [key, { file, frameWidth, frameHeight }] of Object.entries(TITLE_LOOPS)) {
      this.load.spritesheet(key, `${import.meta.env.BASE_URL}art/title/${file}`, { frameWidth, frameHeight });
    }
  }

  create(): void {
    makeTextures(this);
    // Keep the startup screen visible while services finish, with a bounded wait for fonts.
    const init = platform.init().then(() => {
      hydrateLanguage();
      audio.setMuted(save.muted);
      platform.loadingFinished();
    });
    const fonts = Promise.race([init.then(() => loadFonts(lang)), new Promise<void>(resolve => setTimeout(resolve, 4000))]);
    startup.ready = Promise.all([init, fonts]).then(() => {});
    void fonts.then(() => {
      hydrateLanguage();
      // Explicit local level reviews bypass the cover; normal launches show the title.
      const params = new URLSearchParams(location.search);
      const review = import.meta.env.DEV ? Number(params.get('stage') ?? params.get('reviewLevel')) : 0;
      if (Number.isInteger(review) && review >= 1 && review <= LEVELS.length+UPCOMING_LEVELS.length) {
        this.scene.get('Game').events.once(Phaser.Scenes.Events.CREATE, startup.dismissLoadingScreen);
        this.scene.start('Game', { index: review - 1 });
      } else {
        this.scene.start('Title');
      }
    });
  }
}
