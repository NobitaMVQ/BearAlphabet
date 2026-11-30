import Phaser from 'phaser';

/**
 * A big round button with a drawn icon. It reacts when a finger is *released* on it after having *landed* on it,
 * so a finger that lands elsewhere (say, while tracing) and slides across it does nothing.
 */
export function roundButton(
  scene: Phaser.Scene,
  x: number,
  y: number,
  color: number,
  drawIcon: (g: Phaser.GameObjects.Graphics) => void,
  onTap: () => void,
  radius = 58,
): Phaser.GameObjects.Container {
  const container = scene.add.container(x, y).setDepth(10);
  const disc = scene.add.circle(0, 0, radius, color).setStrokeStyle(8, 0xffffff);
  const icon = scene.add.graphics();
  drawIcon(icon);
  container.add([disc, icon]);
  disc.setInteractive({ useHandCursor: true });
  let armed = false;
  disc.on('pointerdown', () => {
    armed = true;
    disc.setScale(0.92);
  });
  const release = () => {
    armed = false;
    disc.setScale(1);
  };
  disc.on('pointerout', release);
  disc.on('pointerup', () => {
    if (!armed) return;
    release();
    onTap();
  });
  return container;
}

/** Chevron pointing left. */
export const backIcon = (g: Phaser.GameObjects.Graphics): void => {
  g.lineStyle(14, 0xffffff, 1).beginPath().moveTo(12, -28).lineTo(-12, 0).lineTo(12, 28).strokePath();
};

/** Circular arrow. */
export const replayIcon = (g: Phaser.GameObjects.Graphics): void => {
  g.lineStyle(10, 0xffffff, 1).beginPath().arc(0, 0, 26, -2.4, 2.9).strokePath();
  g.fillStyle(0xffffff, 1).fillTriangle(-34, -22, -8, -34, -14, -6);
};
