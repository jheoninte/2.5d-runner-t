import Phaser from 'phaser';
import { artPreferences } from '../render/presentation';
import { sceneryMotionEnabled } from './scenery-motion';

export const IDLE_ROBOT = {
  texture: 'robot-idle',
  frameSize: 128,
  frameCount: 24,
  framesPerSecond: 10,
} as const;

/** The frames are rendered from the gameplay rig, with no separate WebGL context at runtime. */
export function idleRobot(scene: Phaser.Scene, x: number, feetY: number): Phaser.GameObjects.Sprite {
  const key = IDLE_ROBOT.texture;
  if (!scene.anims.exists(key)) {
    scene.anims.create({
      key,
      frames: scene.anims.generateFrameNumbers(key, { start: 0, end: IDLE_ROBOT.frameCount - 1 }),
      frameRate: IDLE_ROBOT.framesPerSecond,
      repeat: -1,
    });
  }
  const robot = scene.add.sprite(x, feetY, key, 0).setOrigin(0.56, 0.9).setName('idle-robot');
  const refresh = () => {
    if (sceneryMotionEnabled(artPreferences().reduceMotion)) robot.play(key, true);
    else robot.stop().setFrame(0);
  };
  refresh();
  scene.events.on('scenery-motion-changed', refresh);
  scene.events.on('presentation-changed', refresh);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
    scene.events.off('scenery-motion-changed', refresh);
    scene.events.off('presentation-changed', refresh);
  });
  return robot;
}
