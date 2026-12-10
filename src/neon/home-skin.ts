import type Phaser from 'phaser';
import { button } from './ui';
import { paintUiPanel } from './ui-skin';

export function homePanel(scene: Phaser.Scene, width: number, height: number,
  finish: 'open' | 'locked' | 'focus', split: number): Phaser.GameObjects.Image {
  const plate = scene.add.image(0, 0, '__DEFAULT');
  paintUiPanel(plate, width, height, finish, 'rest', undefined, split);
  return plate;
}

export function homeButton(scene: Phaser.Scene, x: number, y: number, w: number, h: number, label: string,
  action: () => void, size: number, finish: 'open' | 'violet' = 'open') {
  return button(scene, x, y, w, h, label, action, 0x78e5ff, size, false, finish);
}
