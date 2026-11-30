import Phaser from 'phaser';
import './style.css';
import { sfx } from './audio/sfx';
import { COLORS } from './config';
import { BootScene } from './scenes/BootScene';
import { LevelScene } from './scenes/LevelScene';

/**
 * The canvas matches the screen in device pixels (up to 2x, for sharp lines on retina) and each scene's camera
 * fits the 1280x720 stage into it. Landscape only: portrait shows a "turn the device" page and pauses.
 */
const dpr = () => Math.min(window.devicePixelRatio || 1, 2);

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'app',
  backgroundColor: COLORS.sky,
  scale: { mode: Phaser.Scale.NONE, width: window.innerWidth * dpr(), height: window.innerHeight * dpr() },
  input: { activePointers: 3 },
  render: { antialias: true, roundPixels: false },
  disableContextMenu: true,
  scene: [BootScene, LevelScene],
});

function resize(): void {
  const w = window.innerWidth;
  const h = window.innerHeight;
  game.scale.resize(w * dpr(), h * dpr());
  game.canvas.style.width = `${w}px`;
  game.canvas.style.height = `${h}px`;
  game.scale.refresh();
}
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 200));
game.events.once(Phaser.Core.Events.READY, resize);

const portrait = window.matchMedia('(orientation: portrait)');
const syncOrientation = () => {
  if (portrait.matches) {
    game.loop.sleep();
    sfx.suspend();
  } else {
    game.loop.wake();
    sfx.resume();
  }
};
portrait.addEventListener('change', syncOrientation);

// stop pinch-zoom and double-tap zoom on iOS
for (const type of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(type, (e) => e.preventDefault());
document.addEventListener('dblclick', (e) => e.preventDefault());
