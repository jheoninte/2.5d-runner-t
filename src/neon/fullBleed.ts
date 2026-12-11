import Phaser from 'phaser';
import { W, H } from './sim';

/** Expand scenery beyond the fixed UI composition; keep all UI inside the safe area. */
export interface ScreenInsets { top: number; right: number; bottom: number; left: number }

export function fullBleed(scene: Phaser.Scene, configure?: (x: number, y: number, width: number, height: number, fit: number, insets: ScreenInsets) => void,
  compositionHeight = H, fitWidth?: () => boolean): (image: Phaser.GameObjects.Image) => void {
  const parent = document.getElementById('game')!;
  const probe = document.createElement('div');
  probe.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;padding:var(--safe-top,env(safe-area-inset-top,0px)) var(--safe-right,env(safe-area-inset-right,0px)) var(--safe-bottom,env(safe-area-inset-bottom,0px)) var(--safe-left,env(safe-area-inset-left,0px))';
  document.body.append(probe);
  parent.classList.add('full-bleed');
  const portraitOverlay = window.matchMedia('(orientation: portrait) and (max-width: 900px)');
  const images: Phaser.GameObjects.Image[] = [];
  const layout = () => {
    const css = getComputedStyle(probe);
    const [top, right, bottom, left] = [css.paddingTop, css.paddingRight, css.paddingBottom, css.paddingLeft].map(parseFloat);
    const { width, height } = parent.getBoundingClientRect();
    const fit = Math.max(0.01, fitWidth?.() ? width / W : Math.min((width - left - right) / W, (height - top - bottom) / compositionHeight));
    // The rotation overlay is opaque. Avoid allocating a tall backing canvas behind it.
    const vw = portraitOverlay.matches ? W : width / fit;
    const vh = portraitOverlay.matches ? compositionHeight : height / fit;
    const x = (W - vw) / 2 - (left - right) / (2 * fit);
    const y = (compositionHeight - vh) / 2 - (top - bottom) / (2 * fit);
    // Phaser defers its own resize check. Refresh the measured parent before fitting this canvas.
    const parentChanged = scene.scale.getParentBounds();
    if (scene.scale.gameSize.width !== vw || scene.scale.gameSize.height !== vh) scene.scale.setGameSize(vw, vh);
    else if (parentChanged) scene.scale.refresh();
    if (configure) configure(x, y, vw, vh, fit, { top, right, bottom, left });
    else scene.cameras.main.setRoundPixels(false).setViewport(0, 0, vw, vh).setScroll(x, y);
    for (const image of images) {
      image.setPosition(x + vw / 2, y + vh / 2);
      image.setScale(Math.max(vw / image.width, vh / image.height));
    }
  };
  layout();
  window.addEventListener('resize', layout);
  window.visualViewport?.addEventListener('resize', layout);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
    window.removeEventListener('resize', layout);
    window.visualViewport?.removeEventListener('resize', layout);
    probe.remove();
    parent.classList.remove('full-bleed');
    scene.scale.setGameSize(W, H);
    scene.scale.refresh();
  });
  return image => { images.push(image); layout(); };
}
