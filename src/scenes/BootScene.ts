import Phaser from 'phaser';
import { sfx } from '../audio/sfx';
import { COLORS, DESIGN } from '../config';
import { GLYPHS } from '../content/glyphs';
import { Truck } from '../gfx/truck';
import { makeTextures } from '../gfx/textures';
import { keepFitted } from '../layout';

const FONT = '"Trebuchet MS", "Arial Rounded MT Bold", system-ui, sans-serif';
const GROUND_Y = 600;

/**
 * The title screen: Bear's Alphabet, a fire station, the engine waiting with its wheels turning, and one big play button.
 * Any tap starts the game; the tap also unlocks audio, which browsers insist on.
 */
export class BootScene extends Phaser.Scene {
  private truck!: Truck;

  constructor() {
    super('Boot');
  }

  create(): void {
    makeTextures(this);
    keepFitted(this);
    this.drawWorld();
    this.drawStation();
    this.drawTruck();
    this.drawTitle();
    this.drawPlayButton();

    this.input.once('pointerdown', () => {
      sfx.unlock();
      sfx.horn();
      // ?debug&level=A jumps straight into a level (used by the browser tests)
      const level = new URLSearchParams(location.search).get('level');
      const deepLink = (import.meta.env.DEV || location.search.includes('debug')) && level && level in GLYPHS;
      if (deepLink) this.scene.start('Level', { glyph: level });
      else this.scene.start('Hub', {});
    });
  }

  update(_time: number, delta: number): void {
    this.truck.roll(delta * 0.12);
  }

  // ---------------------------------------------------------------- scenery

  private drawWorld(): void {
    const cx = DESIGN.w / 2;
    const sky = this.add.graphics().setDepth(0);
    sky.fillGradientStyle(0x7ecbff, 0x7ecbff, 0xe3f5ff, 0xe3f5ff, 1).fillRect(-900, -400, 3080, 1100);

    this.add.circle(1216, 60, 74, 0xfff3b0, 0.3).setDepth(0);
    this.add.circle(1216, 60, 56, 0xffe985, 0.55).setDepth(0);
    this.add.circle(1216, 60, 40, 0xffd84a).setDepth(0);

    for (const [x, y, s, d] of [[110, 120, 1, 16000], [720, 70, 0.8, 19000], [1320, 210, 1.1, 22000], [-160, 300, 1.2, 25000]] as const) {
      const cloud = this.add.container(x, y).setDepth(0).setScale(s);
      for (const [dx, dy, r] of [[0, 0, 38], [40, -14, 46], [86, 0, 36], [42, 14, 40]] as const) cloud.add(this.add.circle(dx, dy, r, 0xffffff, 0.95));
      this.tweens.add({ targets: cloud, x: x + 70, duration: d, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    }

    const hills = this.add.graphics().setDepth(1);
    hills.fillStyle(0xb5e3a6, 1).fillEllipse(230, 640, 1100, 330);
    hills.fillStyle(0x9ad68f, 1).fillEllipse(1010, 650, 1200, 370);
    this.add.rectangle(cx, GROUND_Y + 600, 3200, 1200, COLORS.ground).setDepth(2);
    this.add.rectangle(cx, GROUND_Y + 6, 3200, 22, 0xcfd3dc).setDepth(2);
    for (let x = -1200; x < 2600; x += 150) this.add.rectangle(x, 668, 80, 10, 0xf5f5f5).setDepth(2);
  }

  /** A small fire station on the right, with the red and the blue door that the hub has. */
  private drawStation(): void {
    this.add.rectangle(1050, 480, 420, 240, 0xe9d8bd).setDepth(3);
    this.add.rectangle(1050, 358, 460, 30, 0x8c4a35).setDepth(3);
    this.add.rectangle(1050, 380, 420, 12, 0xd9c3a0).setDepth(3);
    for (const [x, color, label] of [[960, COLORS.letters, 'ABC'], [1140, COLORS.numbers, '123']] as const) {
      const dark = Phaser.Display.Color.IntegerToColor(color).darken(18).color;
      const door = this.add.graphics().setDepth(4);
      door.fillStyle(color, 1).fillRoundedRect(x - 72, 450, 144, 150, 14);
      door.fillStyle(dark, 1);
      for (let k = 1; k < 5; k++) door.fillRect(x - 62, 450 + k * 28, 124, 5);
      door.lineStyle(6, 0xffffff, 1).strokeRoundedRect(x - 72, 450, 144, 150, 14);
      this.add
        .text(x, 526, label, { fontFamily: FONT, fontSize: '54px', fontStyle: 'bold', color: '#ffffff', stroke: `#${dark.toString(16).padStart(6, '0')}`, strokeThickness: 7 })
        .setOrigin(0.5)
        .setResolution(3)
        .setDepth(5);
    }
    this.add.circle(1050, 430, 34, 0xffffff).setStrokeStyle(6, 0xd9c3a0).setDepth(4);
    this.add.image(1050, 436, 'flame').setScale(0.36).setDepth(5);
    this.add.rectangle(1190, 300, 8, 110, 0x7a5a3a).setDepth(3);
    const flag = this.add.graphics().setDepth(3);
    flag.fillStyle(COLORS.letters, 1).fillTriangle(1194, 246, 1194, 284, 1242, 265);
    this.add.image(805, GROUND_Y - 36, 'hydrant').setScale(0.8).setDepth(4);
  }

  private drawTruck(): void {
    const scale = 0.8;
    const x = 235;
    const y = GROUND_Y - 114 * scale + 6;
    this.truck = new Truck(this, x, y, scale, 5, false);
    const bob = { v: 0 };
    this.tweens.add({ targets: bob, v: 4, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.inOut', onUpdate: () => this.truck.setPosition(x, y + bob.v) });
  }

  // ---------------------------------------------------------------- title and button

  private drawTitle(): void {
    const style = { fontFamily: FONT, fontSize: '104px', fontStyle: 'bold', stroke: '#ffffff', strokeThickness: 16 } as const;
    const bear = this.add.text(0, 0, 'Bear’s', { ...style, color: '#e63b2e' }).setOrigin(0, 0.5).setResolution(3).setShadow(0, 8, '#1a4d7a', 0, true, true);
    const alphabet = this.add.text(0, 0, 'Alphabet', { ...style, color: '#2f7be0' }).setOrigin(0, 0.5).setResolution(3).setShadow(0, 8, '#1a4d7a', 0, true, true);
    const logoW = 176;
    const gap = 26;
    const total = logoW + gap + bear.width + 24 + alphabet.width;
    const left = DESIGN.w / 2 - total / 2;
    const y = 175;

    const logo = this.add.image(left + logoW / 2, y + 6, 'bear-head').setScale(0.63).setDepth(6);
    this.tweens.add({ targets: logo, angle: 4, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    bear.setPosition(left + logoW + gap, y).setDepth(6);
    alphabet.setPosition(left + logoW + gap + bear.width + 24, y).setDepth(6);
  }

  private drawPlayButton(): void {
    const x = DESIGN.w / 2;
    const y = 450;
    const ripple = this.add.circle(x, y, 84, 0xffffff, 0).setStrokeStyle(8, 0xffffff, 0.9).setDepth(6);
    this.tweens.add({ targets: ripple, scale: 1.55, alpha: 0, duration: 1500, repeat: -1, ease: 'Cubic.out' });

    const button = this.add.container(x, y).setDepth(7);
    const shadow = this.add.circle(0, 10, 90, 0x9c2318);
    const disc = this.add.circle(0, 0, 90, COLORS.truckRed).setStrokeStyle(12, 0xffffff);
    const shine = this.add.ellipse(-28, -42, 70, 26, 0xffffff, 0.28).setAngle(-28);
    // the triangle's centre of mass sits exactly on the button's centre: (-24 - 24 + 48) / 3 = 0
    const triangle = this.add.graphics();
    triangle.fillStyle(0xffffff, 1).fillTriangle(-24, -44, -24, 44, 48, 0);
    button.add([shadow, disc, shine, triangle]);
    this.tweens.add({ targets: button, scale: 1.07, duration: 650, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
  }
}
