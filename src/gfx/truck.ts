import Phaser from 'phaser';
import type { Pt } from '../logic/geometry';

const WHEEL_X = [-150, 140];
const WHEEL_Y = 73;
const WHEEL_RADIUS = 46 * 0.9;
const CANNON_PIVOT = { x: 15, y: -61 };
const CANNON_LENGTH = 112;
const SIREN = { x: 118, y: -52 };

/** The fire engine: body, two wheels, a flashing siren light and (optionally) the water cannon, placed from one point. */
export class Truck {
  readonly body: Phaser.GameObjects.Image;
  readonly wheels: Phaser.GameObjects.Image[];
  readonly siren: Phaser.GameObjects.Image;
  readonly cannon?: Phaser.GameObjects.Image;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    private readonly scale: number,
    depth = 5,
    withCannon = true,
  ) {
    this.body = scene.add.image(x, y, 'truck').setScale(scale).setDepth(depth);
    this.wheels = WHEEL_X.map(() => scene.add.image(x, y, 'wheel').setScale(0.9 * scale).setDepth(depth + 1));
    if (withCannon) this.cannon = scene.add.image(x, y, 'cannon').setOrigin(0.12, 0.5).setScale(scale).setDepth(depth + 2);
    this.siren = scene.add.image(x, y, 'siren-light').setScale(1.6).setDepth(depth + 2).setBlendMode(Phaser.BlendModes.ADD);
    scene.tweens.add({ targets: this.siren, alpha: 0.2, duration: 260, yoyo: true, repeat: -1 });
    this.setPosition(x, y);
  }

  get x(): number {
    return this.body.x;
  }

  get y(): number {
    return this.body.y;
  }

  setPosition(x: number, y: number): void {
    const s = this.scale;
    this.body.setPosition(x, y);
    this.wheels.forEach((w, i) => w.setPosition(x + WHEEL_X[i] * s, y + WHEEL_Y * s));
    this.cannon?.setPosition(x + CANNON_PIVOT.x * s, y + CANNON_PIVOT.y * s);
    this.siren.setPosition(x + SIREN.x * s, y + SIREN.y * s);
  }

  /** Turn the wheels as if the truck moved sideways by dx stage pixels. */
  roll(dx: number): void {
    this.wheels.forEach((w) => (w.rotation += dx / (WHEEL_RADIUS * this.scale)));
  }

  /** Point the cannon at an angle (radians) and return where the water leaves it. */
  aim(angle: number): Pt {
    this.cannon?.setRotation(angle);
    const pivot = { x: this.x + CANNON_PIVOT.x * this.scale, y: this.y + CANNON_PIVOT.y * this.scale };
    const tip = CANNON_LENGTH * this.scale;
    return { x: pivot.x + Math.cos(angle) * tip, y: pivot.y + Math.sin(angle) * tip };
  }

  /** The cannon's turning point, for working out the angle to a target. */
  get pivot(): Pt {
    return { x: this.x + CANNON_PIVOT.x * this.scale, y: this.y + CANNON_PIVOT.y * this.scale };
  }
}
