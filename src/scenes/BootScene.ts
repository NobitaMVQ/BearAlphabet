import Phaser from 'phaser';
import { sfx } from '../audio/sfx';
import { COLORS, DESIGN } from '../config';
import { GLYPHS } from '../content/glyphs';
import { makeTextures } from '../gfx/textures';
import { keepFitted } from '../layout';

/** One big play button. The tap also unlocks audio, which browsers insist on. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create(): void {
    makeTextures(this);
    keepFitted(this);
    this.add.rectangle(DESIGN.w / 2, DESIGN.h / 2, 3000, 2000, COLORS.sky);
    this.add.image(DESIGN.w / 2, 250, 'truck').setScale(0.9);
    const button = this.add.container(DESIGN.w / 2, 520);
    const disc = this.add.circle(0, 0, 110, COLORS.truckRed).setStrokeStyle(10, 0xffffff);
    const tri = this.add.triangle(10, 0, -40, -56, -40, 56, 56, 0, 0xffffff);
    button.add([disc, tri]);
    this.tweens.add({ targets: button, scale: 1.08, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.inOut' });

    const start = () => {
      sfx.unlock();
      // ?debug&level=A jumps straight into a level (used by the browser tests)
      const level = new URLSearchParams(location.search).get('level');
      const deepLink = (import.meta.env.DEV || location.search.includes('debug')) && level && level in GLYPHS;
      if (deepLink) this.scene.start('Level', { glyph: level });
      else this.scene.start('Hub', {});
    };
    this.input.once('pointerdown', start);
  }
}
