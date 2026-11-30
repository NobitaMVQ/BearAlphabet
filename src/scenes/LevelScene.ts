import Phaser from 'phaser';
import { sfx } from '../audio/sfx';
import * as voice from '../audio/voice';
import { COLORS, DESIGN, GLYPH_PLACEMENT, TUNING, traceMode } from '../config';
import { GLYPHS, type Glyph, glyphStrokes } from '../content/glyphs';
import { backIcon, replayIcon, roundButton } from '../ui/buttons';
import { fitCamera, keepFitted, stageToClient } from '../layout';
import { ROUND, STAR_AT, earnsStar, starsFor } from '../logic/progress';
import { type Pt, resample } from '../logic/geometry';
import { type FlameNode, Tracer } from '../logic/tracer';
import { beginLevel, recordCompletion } from '../storage';

type Phase = 'arriving' | 'play' | 'celebrate';

interface Drop {
  img: Phaser.GameObjects.Image;
  t: number;
  from: Pt;
  ctrl: Pt;
  to: Pt;
  soak: boolean;
}

const TRUCK_SCALE = 0.85;
const TRUCK_PARKED_X = 235;
const FLAME_SCALE = 0.56;
/** The replay button appears this long after the letter is out (the star flight takes about 2.2 s). */
const REPLAY_AFTER_MS = 2600;
const ROAD_Y = 560;
const FONT = '"Trebuchet MS", "Arial Rounded MT Bold", system-ui, sans-serif';

/**
 * One letter: the fire engine drives up to a building whose facade burns in the shape of the letter, and the
 * child puts it out by dragging a finger along the strokes. The water jet follows the finger.
 */
export class LevelScene extends Phaser.Scene {
  private glyph!: Glyph;
  private tracer!: Tracer;
  private phase: Phase = 'arriving';

  private truck!: Phaser.GameObjects.Image;
  private wheels: Phaser.GameObjects.Image[] = [];
  private cannon!: Phaser.GameObjects.Image;
  private sirenLight!: Phaser.GameObjects.Image;
  private pivot: Pt = { x: 0, y: 0 };

  private flames = new Map<FlameNode, Phaser.GameObjects.Image>();
  private windows: Phaser.GameObjects.Rectangle[] = [];
  private drops: Drop[] = [];
  private steam!: Phaser.GameObjects.Particles.ParticleEmitter;
  private splash!: Phaser.GameObjects.Particles.ParticleEmitter;
  private sparkle!: Phaser.GameObjects.Particles.ParticleEmitter;

  private startDot!: Phaser.GameObjects.Container;
  private ghost!: Phaser.GameObjects.Image;
  private ghostT = 0;

  private aim?: Phaser.Input.Pointer;
  private dropClock = 0;
  private idle = 0;
  private putOut = 0;
  private count = 0;
  private replayShown = false;
  private slots: Phaser.GameObjects.Image[] = [];

  constructor() {
    super('Level');
  }

  init(data: { glyph?: string }): void {
    this.glyph = GLYPHS[data.glyph ?? 'A'];
    this.count = beginLevel(this.glyph.id);
    this.slots = [];
    this.replayShown = false;
    this.phase = 'arriving';
    this.flames = new Map();
    this.wheels = [];
    this.windows = [];
    this.drops = [];
    this.aim = undefined;
    this.dropClock = 0;
    this.idle = 0;
    this.putOut = 0;
    this.ghostT = 0;
  }

  create(): void {
    keepFitted(this);
    const strokes = glyphStrokes(this.glyph).map((s) => s.map((p) => this.toStage(p)));
    this.tracer = new Tracer(strokes, {
      spacing: TUNING.flameSpacing,
      radius: TUNING.hitRadius,
      lookahead: TUNING.lookahead,
      mode: traceMode(),
    });

    this.drawScenery();
    this.drawGhostLetter(strokes);
    this.createFlames();
    this.createTruck();
    this.createEffects();
    this.createHints();
    this.createStarBar();
    roundButton(this, 70, 650, COLORS.numbers, backIcon, () => this.scene.start('Hub', { category: this.glyph.kind }));
    this.bindInput();
    this.exposeForTests();

    this.events.once('shutdown', () => {
      sfx.waterOff();
      sfx.stopSiren();
      voice.stop();
    });
    this.driveIn();
  }

  // ---------------------------------------------------------------- building the scene

  private toStage(p: Pt): Pt {
    return { x: GLYPH_PLACEMENT.x + p.x * GLYPH_PLACEMENT.scale, y: GLYPH_PLACEMENT.y + p.y * GLYPH_PLACEMENT.scale };
  }

  private drawScenery(): void {
    const cx = DESIGN.w / 2;
    this.add.rectangle(cx, 300, 3200, 1800, COLORS.sky).setDepth(0);
    this.add.circle(160, 210, 62, 0xffe36a).setDepth(0);
    for (const [x, y, s] of [[560, 70, 1], [-120, 270, 1.2], [1500, 130, 1]] as const) {
      const cloud = this.add.container(x, y).setDepth(0).setScale(s);
      for (const [dx, dy, r] of [[0, 0, 38], [40, -14, 46], [86, 0, 36], [42, 14, 40]] as const) cloud.add(this.add.circle(dx, dy, r, 0xffffff));
      this.tweens.add({ targets: cloud, x: x + 60, duration: 14000 + x, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    }

    // road and pavement (extend far past the stage so wide screens stay filled)
    this.add.rectangle(cx, ROAD_Y + 600, 3200, 1200, COLORS.ground).setDepth(1);
    this.add.rectangle(cx, ROAD_Y + 6, 3200, 22, 0xcfd3dc).setDepth(1);
    for (let x = -1200; x < 2600; x += 150) this.add.rectangle(x, 660, 80, 10, 0xf5f5f5).setDepth(1);

    // The building is big (it runs past the right edge of the stage); the burning letter is on a sign in the middle.
    const palette = this.glyph.kind === 'numbers' ? { wall: 0x6f9bd1, roof: 0x3f5f8f, edge: 0x5c86bb } : { wall: 0xd9825b, roof: 0x8c4a35, edge: 0xc46f49 };
    this.add.rectangle(920, 300, 800, 520, palette.wall).setDepth(2);
    this.add.rectangle(920, 38, 860, 40, palette.roof).setDepth(2);
    this.add.rectangle(520, 300, 8, 520, palette.edge).setDepth(2);
    for (const x of [620, 770, 920, 1070, 1220]) this.addWindow(x, 112);
    this.addWindow(590, 300);
    this.addWindow(1250, 300);
    this.addWindow(1250, 440);
    this.add.rectangle(590, 490, 84, 140, this.glyph.kind === 'numbers' ? 0x3d4f6b : 0x6b4a3a).setDepth(2);
    const panel = this.add.graphics().setDepth(2);
    panel.fillStyle(0xf7ead7, 1).fillRoundedRect(690, 172, 420, 368, 28);
    panel.lineStyle(8, 0xe0cdb2, 1).strokeRoundedRect(690, 172, 420, 368, 28);
    this.add.image(485, ROAD_Y - 36, 'hydrant').setScale(0.85).setDepth(3);
  }

  private addWindow(x: number, y: number): void {
    this.add.rectangle(x, y, 70, 88, 0xf1e3cf).setDepth(2);
    this.windows.push(this.add.rectangle(x, y, 58, 76, 0x4a5a78).setDepth(2));
  }

  /** The charred outline of the letter, so the shape reads even where the flames are small. */
  private drawGhostLetter(strokes: Pt[][]): void {
    const g = this.add.graphics().setDepth(3);
    g.fillStyle(0x6b5448, 0.3);
    for (const stroke of strokes) for (const p of resample(stroke, 8)) g.fillCircle(p.x, p.y, 28);
  }

  private createFlames(): void {
    for (const node of this.tracer.nodes) {
      const flame = this.add.image(node.x, node.y + 18, 'flame').setOrigin(0.5, 0.88).setDepth(6);
      flame.setData('phase', Math.random() * 6.28);
      this.flames.set(node, flame);
    }
  }

  private createTruck(): void {
    const y = ROAD_Y - 114 * TRUCK_SCALE + 6;
    this.truck = this.add.image(-320, y, 'truck').setScale(TRUCK_SCALE).setDepth(5);
    for (const dx of [-150, 140]) this.wheels.push(this.add.image(-320 + dx * TRUCK_SCALE, y + 73 * TRUCK_SCALE, 'wheel').setScale(0.9 * TRUCK_SCALE).setDepth(6));
    this.cannon = this.add.image(0, 0, 'cannon').setOrigin(0.12, 0.5).setScale(TRUCK_SCALE).setDepth(7);
    this.sirenLight = this.add.image(0, 0, 'siren-light').setScale(1.6).setDepth(7).setBlendMode(Phaser.BlendModes.ADD);
    this.placeTruckParts();
    this.tweens.add({ targets: this.sirenLight, alpha: 0.2, duration: 260, yoyo: true, repeat: -1 });
  }

  private placeTruckParts(): void {
    const x = this.truck.x;
    const y = this.truck.y;
    this.wheels[0].setPosition(x - 150 * TRUCK_SCALE, y + 73 * TRUCK_SCALE);
    this.wheels[1].setPosition(x + 140 * TRUCK_SCALE, y + 73 * TRUCK_SCALE);
    this.pivot = { x: x + 15 * TRUCK_SCALE, y: y - 61 * TRUCK_SCALE };
    this.cannon.setPosition(this.pivot.x, this.pivot.y);
    this.sirenLight.setPosition(x + 118 * TRUCK_SCALE, y - 52 * TRUCK_SCALE);
  }

  private createEffects(): void {
    this.steam = this.add.particles(0, 0, 'puff', {
      emitting: false,
      lifespan: 800,
      speedY: { min: -110, max: -50 },
      speedX: { min: -30, max: 30 },
      scale: { start: 0.5, end: 1.6 },
      alpha: { start: 0.9, end: 0 },
    }).setDepth(8);
    this.splash = this.add.particles(0, 0, 'drop', {
      emitting: false,
      lifespan: 420,
      speed: { min: 70, max: 190 },
      angle: { min: -160, max: -20 },
      gravityY: 520,
      scale: { start: 0.55, end: 0 },
    }).setDepth(8);
    this.sparkle = this.add.particles(0, 0, 'spark', {
      emitting: false,
      lifespan: 1300,
      speed: { min: 120, max: 340 },
      gravityY: 220,
      scale: { start: 1, end: 0 },
      rotate: { min: 0, max: 360 },
    }).setDepth(12);
  }

  private createHints(): void {
    const dot = this.add.image(0, 0, 'start-dot');
    const num = this.add.text(0, 0, '1', { fontFamily: FONT, fontSize: '30px', fontStyle: 'bold', color: '#1b5e20' }).setOrigin(0.5).setResolution(3);
    this.startDot = this.add.container(0, 0, [dot, num]).setDepth(9).setVisible(false);
    this.tweens.add({ targets: dot, scale: 1.25, duration: 520, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.ghost = this.add.image(0, 0, 'finger').setDepth(9).setVisible(false);
  }

  // ---------------------------------------------------------------- flow

  private driveIn(): void {
    sfx.siren(2.6);
    const startX = this.truck.x;
    this.tweens.addCounter({
      from: 0,
      to: 1,
      duration: 2300,
      ease: 'Cubic.out',
      onUpdate: (tween) => {
        const x = Phaser.Math.Linear(startX, TRUCK_PARKED_X, tween.getValue() ?? 0);
        const dx = x - this.truck.x;
        this.truck.setPosition(x, this.truck.y + Math.sin(this.time.now / 45) * 0.3);
        this.wheels.forEach((w) => (w.rotation += dx / (46 * 0.9 * TRUCK_SCALE)));
        this.placeTruckParts();
      },
      onComplete: () => {
        sfx.horn();
        this.phase = 'play';
        this.idle = TUNING.hintAfterSeconds - 2;
        void voice.say(`prompt-${this.glyph.id.toLowerCase()}`);
      },
    });
  }

  private celebrate(): void {
    this.phase = 'celebrate';
    this.stopSpraying();
    this.startDot.setVisible(false);
    this.ghost.setVisible(false);
    sfx.cheer();
    this.count = recordCompletion(this.glyph.id);
    const earned = earnsStar(this.count);

    // the letter is left clean and wet
    const wet = this.add.graphics().setDepth(5).setAlpha(0);
    wet.fillStyle(COLORS.wet, 0.9);
    for (const n of this.tracer.nodes) wet.fillCircle(n.x, n.y, 20);
    for (const stroke of glyphStrokes(this.glyph).map((s) => resample(s.map((p) => this.toStage(p)), 6))) for (const p of stroke) wet.fillCircle(p.x, p.y, 20);
    this.tweens.add({ targets: wet, alpha: 1, duration: 700 });
    this.windows.forEach((w, i) => this.time.delayedCall(120 * i, () => w.setFillStyle(0xffe36a)));
    for (const n of this.tracer.nodes.filter((_, i) => i % 3 === 0)) this.sparkle.explode(2, n.x, n.y);

    if (earned) this.flyStar(this.count - 1);
    else this.fillSlot(this.count - 1);

    const line = earned ? `star-${starsFor(this.count)}` : 'cheer';
    // The replay button must not wait for speech: on phones the browser voice can fail silently or never report "finished".
    void voice.sayAll([`name-${this.glyph.id.toLowerCase()}`, line]);
    this.time.delayedCall(REPLAY_AFTER_MS, () => this.showReplay());
  }

  // ---------------------------------------------------------------- stars

  /** Ten slots in a row, one per completion of this letter; a star sits at completion 1, 5 and 10. */
  private createStarBar(): void {
    const bar = this.add.graphics().setDepth(10);
    bar.fillStyle(0xffffff, 0.62).fillRoundedRect(30, 22, 430, 84, 42);
    const first = 70;
    const step = (422 - first) / (ROUND - 1);
    for (let i = 0; i < ROUND; i++) {
      const slot = this.add.image(first + i * step, 64, this.slotTexture(i, i < this.count)).setDepth(11);
      slot.setScale(this.isStarSlot(i) ? 0.85 : 1);
      this.slots.push(slot);
    }
  }

  private isStarSlot(i: number): boolean {
    return (STAR_AT as readonly number[]).includes(i + 1);
  }

  private slotTexture(i: number, filled: boolean): string {
    return this.isStarSlot(i) ? (filled ? 'star' : 'star-empty') : filled ? 'pip' : 'pip-empty';
  }

  private fillSlot(i: number): void {
    const slot = this.slots[i];
    slot.setTexture(this.slotTexture(i, true));
    this.tweens.add({ targets: slot, scale: slot.scale * 1.6, duration: 220, yoyo: true, ease: 'Back.out' });
    this.sparkle.explode(6, slot.x, slot.y);
  }

  /** A new star: it pops up big, then flies to its place in the bar. */
  private flyStar(i: number): void {
    const slot = this.slots[i];
    sfx.star();
    const big = this.add.image(330, 320, 'star').setScale(0).setDepth(12);
    this.tweens.add({ targets: big, scale: 2.6, angle: 360, duration: 600, ease: 'Back.out' });
    this.sparkle.explode(18, 330, 320);
    this.tweens.add({
      targets: big,
      x: slot.x,
      y: slot.y,
      scale: 0.85,
      duration: 700,
      delay: 1500,
      ease: 'Cubic.inOut',
      onComplete: () => {
        big.destroy();
        this.fillSlot(i);
      },
    });
  }

  private showReplay(): void {
    if (!this.sys.isActive() || this.replayShown) return;
    this.replayShown = true;
    const button = roundButton(this, 1190, 650, 0x43a047, replayIcon, () => this.scene.restart({ glyph: this.glyph.id })).setScale(0);
    this.tweens.add({ targets: button, scale: 1, duration: 400, ease: 'Back.out' });
    this.tweens.add({ targets: button, angle: 12, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.inOut', delay: 600 });
  }

  // ---------------------------------------------------------------- input and water

  private bindInput(): void {
    this.input.addPointer(2);
    this.input.on('pointerdown', (p: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) => {
      if (this.phase !== 'play' || this.aim || over.length > 0) return;
      this.aim = p;
      this.idle = 0;
      this.ghost.setVisible(false);
      sfx.waterOn();
    });
    const release = (p: Phaser.Input.Pointer) => {
      if (p === this.aim) this.stopSpraying();
    };
    this.input.on('pointerup', release);
    this.input.on('pointerupoutside', release);
    this.game.events.on(Phaser.Core.Events.HIDDEN, this.stopSpraying, this);
    this.events.once('shutdown', () => this.game.events.off(Phaser.Core.Events.HIDDEN, this.stopSpraying, this));
  }

  private stopSpraying(): void {
    this.aim = undefined;
    sfx.waterOff();
  }

  private spawnDrop(target: Pt, soak: boolean): void {
    const angle = Phaser.Math.Clamp(Math.atan2(target.y - this.pivot.y, target.x - this.pivot.x), -2.9, 0.2);
    this.cannon.setRotation(angle);
    const tip = 112 * TRUCK_SCALE;
    const from = { x: this.pivot.x + Math.cos(angle) * tip, y: this.pivot.y + Math.sin(angle) * tip };
    const to = { x: target.x + Phaser.Math.Between(-6, 6), y: target.y + Phaser.Math.Between(-6, 6) };
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    const ctrl = { x: (from.x + to.x) / 2, y: Math.min(from.y, to.y) - 60 - length * 0.12 };
    const img = this.add.image(from.x, from.y, 'drop').setDepth(8).setScale(0.8);
    this.drops.push({ img, t: 0, from, ctrl, to, soak });
  }

  private updateDrops(dt: number): void {
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i];
      d.t += dt / TUNING.dropFlightSeconds;
      const t = Math.min(d.t, 1);
      const u = 1 - t;
      d.img.setPosition(u * u * d.from.x + 2 * u * t * d.ctrl.x + t * t * d.to.x, u * u * d.from.y + 2 * u * t * d.ctrl.y + t * t * d.to.y);
      if (d.t < 1) continue;
      this.splash.explode(3, d.to.x, d.to.y);
      if (d.soak && this.phase === 'play') this.land(d.to);
      d.img.destroy();
      this.drops.splice(i, 1);
    }
  }

  private land(at: Pt): void {
    const before = this.tracer.activeStroke;
    const out = this.tracer.soak(at.x, at.y, TUNING.dropDamage);
    if (out.length) this.idle = 0;
    for (const node of out) {
      sfx.pop(this.putOut++);
      this.steam.explode(4, node.x, node.y - 10);
      const flame = this.flames.get(node);
      if (flame) this.tweens.add({ targets: flame, scale: 0, alpha: 0, duration: 260, onComplete: () => flame.destroy() });
    }
    if (this.tracer.done) this.celebrate();
    else if (before !== this.tracer.activeStroke) this.idle = 0;
  }

  // ---------------------------------------------------------------- per frame

  update(time: number, delta: number): void {
    const dt = Math.min(delta, 50) / 1000;
    this.animateFlames(time);
    this.updateDrops(dt);
    this.sirenLight.setVisible(this.phase === 'arriving');

    if (this.phase !== 'play') return;

    if (this.aim) {
      const p = this.cameras.main.getWorldPoint(this.aim.x, this.aim.y);
      this.dropClock += dt;
      const every = 1 / TUNING.dropsPerSecond;
      while (this.dropClock >= every) {
        this.dropClock -= every;
        this.spawnDrop({ x: p.x, y: p.y }, true);
      }
    } else {
      this.idle += dt;
    }
    this.updateHints(dt);
  }

  private animateFlames(time: number): void {
    for (const [node, flame] of this.flames) {
      if (!flame.active || node.out) continue;
      const phase = flame.getData('phase') as number;
      const size = FLAME_SCALE * (0.35 + 0.65 * node.heat);
      flame.setScale(size * (1 + 0.06 * Math.sin(time * 0.009 + phase)), size * (1 + 0.12 * Math.sin(time * 0.011 + phase * 1.7)));
      flame.setRotation(Math.sin(time * 0.004 + phase) * 0.08);
    }
  }

  private updateHints(dt: number): void {
    const next = this.tracer.nextNode();
    this.startDot.setVisible(!!next);
    if (next) {
      this.startDot.setPosition(next.x, next.y + 4);
      (this.startDot.list[1] as Phaser.GameObjects.Text).setText(String(next.stroke + 1));
    }

    // ghost finger: after a quiet moment, show how the next stroke goes
    const showGhost = !this.aim && this.idle >= TUNING.hintAfterSeconds && !!next;
    this.ghost.setVisible(showGhost && this.ghostT > 0);
    if (!showGhost) {
      this.ghostT = -0.25;
      return;
    }
    this.ghostT += dt / 2.4;
    if (this.ghostT > 1.2) this.ghostT = -0.25;
    if (this.ghostT <= 0 || !next) return;
    const path = this.tracer.nodes.filter((n) => !n.out && n.stroke === next.stroke);
    const f = Math.min(this.ghostT, 1) * (path.length - 1);
    const a = path[Math.floor(f)];
    const b = path[Math.min(path.length - 1, Math.floor(f) + 1)];
    const pos = { x: Phaser.Math.Linear(a.x, b.x, f % 1), y: Phaser.Math.Linear(a.y, b.y, f % 1) };
    this.ghost.setPosition(pos.x, pos.y);
    this.dropClock += dt;
    while (this.dropClock >= 1 / (TUNING.dropsPerSecond / 2)) {
      this.dropClock -= 1 / (TUNING.dropsPerSecond / 2);
      this.spawnDrop(pos, false);
    }
  }

  // ---------------------------------------------------------------- test hook

  /** Lets the browser tests read state and find where to touch. Only in dev builds or with ?debug. */
  private exposeForTests(): void {
    if (!import.meta.env.DEV && !location.search.includes('debug')) return;
    const scene = this;
    (window as unknown as { __abc: unknown }).__abc = {
      phase: () => scene.phase,
      glyph: () => scene.glyph.id,
      nodes: () => scene.tracer.nodes.map((n) => ({ x: n.x, y: n.y, stroke: n.stroke, index: n.index, out: n.out })),
      progress: () => scene.tracer.progress,
      count: () => scene.count,
      replay: () => scene.replayShown,
      stars: () => starsFor(scene.count),
      aiming: () => !!scene.aim,
      drops: () => scene.drops.length,
      client: (x: number, y: number) => stageToClient(scene, x, y),
      fit: () => fitCamera(scene),
    };
  }
}
