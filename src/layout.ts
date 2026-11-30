import Phaser from 'phaser';
import { DESIGN } from './config';

/** Fit the 1280x720 stage into whatever canvas size the screen gives; backgrounds draw past the stage edges. */
export function fitCamera(scene: Phaser.Scene): void {
  const cam = scene.cameras.main;
  cam.setZoom(Math.min(cam.width / DESIGN.w, cam.height / DESIGN.h));
  cam.centerOn(DESIGN.w / 2, DESIGN.h / 2);
}

export function keepFitted(scene: Phaser.Scene): void {
  fitCamera(scene);
  const onResize = () => fitCamera(scene);
  scene.scale.on('resize', onResize);
  scene.events.once('shutdown', () => scene.scale.off('resize', onResize));
}

/** Stage coordinates -> CSS pixels in the page (used by tests and hints). */
export function stageToClient(scene: Phaser.Scene, x: number, y: number): { x: number; y: number } {
  const cam = scene.cameras.main;
  const rect = scene.game.canvas.getBoundingClientRect();
  const sx = rect.width / cam.width;
  const sy = rect.height / cam.height;
  return {
    x: rect.left + ((x - cam.midPoint.x) * cam.zoom + cam.width / 2) * sx,
    y: rect.top + ((y - cam.midPoint.y) * cam.zoom + cam.height / 2) * sy,
  };
}
