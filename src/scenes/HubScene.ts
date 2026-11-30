import Phaser from 'phaser';
import { sfx } from '../audio/sfx';
import * as voice from '../audio/voice';
import { COLORS, DESIGN } from '../config';
import { type GlyphKind, glyphsOfKind } from '../content/glyphs';
import { keepFitted, stageToClient } from '../layout';
import { starsFor } from '../logic/progress';
import { getCount } from '../storage';
import { backIcon, roundButton } from '../ui/buttons';

const FONT = '"Trebuchet MS", "Arial Rounded MT Bold", system-ui, sans-serif';
const ROAD_Y = 560;

const cssColor = (hex: number): string => `#${hex.toString(16).padStart(6, '0')}`;

interface Target {
  id: string;
  x: number;
  y: number;
  /** Stars shown on a tile (0..3); undefined for doors and buttons. */
  stars?: number;
}

/**
 * The fire station. First screen: two doors, "ABC" (red) and "123" (blue). Behind a door: a board with one big
 * tile per letter or number, each showing its stars. Nothing on it needs reading: colour, size and the glyph do the work.
 */
export class HubScene extends Phaser.Scene {
  private category?: GlyphKind;
  private page = 0;
  private targets: Target[] = [];

  constructor() {
    super('Hub');
  }

  // Always start this scene with an explicit data object: Phaser reuses the previous data when none is given,
  // so scene.start('Hub') after a visit to the letters would open the letters again.
  init(data: { category?: GlyphKind; page?: number }): void {
    this.category = data.category;
    this.page = data.page ?? 0;
    this.targets = [];
  }

  create(): void {
    keepFitted(this);
    this.drawBackdrop();
    if (this.category) this.showTiles(this.category);
    else this.showDoors();
    this.exposeForTests();
  }

  // ---------------------------------------------------------------- shared

  private drawBackdrop(): void {
    const cx = DESIGN.w / 2;
    this.add.rectangle(cx, 300, 3200, 1800, COLORS.sky).setDepth(0);
    this.add.circle(1180, 56, 44, 0xffe36a).setDepth(0);
    for (const [x, y, s] of [[200, 90, 1], [760, 60, 0.8], [-100, 200, 1.1]] as const) {
      const cloud = this.add.container(x, y).setDepth(0).setScale(s);
      for (const [dx, dy, r] of [[0, 0, 38], [40, -14, 46], [86, 0, 36], [42, 14, 40]] as const) cloud.add(this.add.circle(dx, dy, r, 0xffffff));
    }
    this.add.rectangle(cx, ROAD_Y + 600, 3200, 1200, COLORS.ground).setDepth(1);
    this.add.rectangle(cx, ROAD_Y + 6, 3200, 22, 0xcfd3dc).setDepth(1);
    for (let x = -1200; x < 2600; x += 150) this.add.rectangle(x, 660, 80, 10, 0xf5f5f5).setDepth(1);
  }

  /** Reacts on release after the finger landed on the same target, with a small press effect. */
  private makeTappable(hit: Phaser.GameObjects.Rectangle, visual: Phaser.GameObjects.Container, onTap: () => void): void {
    hit.setInteractive({ useHandCursor: true });
    let armed = false;
    hit.on('pointerdown', () => {
      armed = true;
      visual.setScale(0.95);
    });
    hit.on('pointerout', () => {
      armed = false;
      visual.setScale(1);
    });
    hit.on('pointerup', () => {
      if (!armed) return;
      armed = false;
      visual.setScale(1);
      onTap();
    });
  }

  private go(next: () => void): void {
    this.input.enabled = false;
    sfx.pop(2);
    this.time.delayedCall(260, next);
  }

  // ---------------------------------------------------------------- the two doors

  private showDoors(): void {
    this.add.rectangle(640, 335, 1060, 450, 0xe9d8bd).setDepth(2);
    this.add.rectangle(640, 100, 1120, 44, 0x8c4a35).setDepth(2);
    this.add.rectangle(640, 150, 1060, 16, 0xd9c3a0).setDepth(2);
    this.door(360, 'letters', 'ABC');
    this.door(920, 'numbers', '123');
  }

  private door(x: number, kind: GlyphKind, label: string): void {
    const y = 395;
    const w = 400;
    const h = 320;
    const base = COLORS[kind];
    const slat = Phaser.Display.Color.IntegerToColor(base).darken(18).color;
    const door = this.add.container(x, y).setDepth(3);
    const g = this.add.graphics();
    g.fillStyle(base, 1).fillRoundedRect(-w / 2, -h / 2, w, h, 22);
    g.fillStyle(slat, 1);
    for (let k = 1; k < 8; k++) g.fillRect(-w / 2 + 14, -h / 2 + k * 38, w - 28, 6);
    g.lineStyle(10, 0xffffff, 1).strokeRoundedRect(-w / 2, -h / 2, w, h, 22);
    const text = this.add
      .text(0, 0, label, { fontFamily: FONT, fontSize: '150px', fontStyle: 'bold', color: '#ffffff', stroke: cssColor(slat), strokeThickness: 14 })
      .setOrigin(0.5)
      .setResolution(3);
    door.add([g, text]);
    const hit = this.add.rectangle(0, 0, w, h, 0xffffff, 0.001);
    door.add(hit);
    this.makeTappable(hit, door, () =>
      this.go(() => {
        void voice.say(`cat-${kind}`);
        this.scene.start('Hub', { category: kind });
      }),
    );
    this.targets.push({ id: kind, x, y });
  }

  // ---------------------------------------------------------------- the tiles

  private showTiles(kind: GlyphKind): void {
    const all = glyphsOfKind(kind);
    // Layout by how many there are: a few big tiles, ten in two rows, or pages of fourteen (7 x 2).
    const { cols, size, gap, perPage } =
      all.length <= 3 ? { cols: all.length, size: 220, gap: 30, perPage: all.length } :
      all.length <= 10 ? { cols: 5, size: 150, gap: 24, perPage: 10 } :
      { cols: 7, size: 136, gap: 18, perPage: 14 };
    const pages = Math.ceil(all.length / perPage);
    this.page = Math.min(this.page, pages - 1);
    const items = all.slice(this.page * perPage, (this.page + 1) * perPage);
    const slots = pages > 1 ? perPage : all.length; // keep the board the same size on every page
    const shown = Math.min(slots, cols);
    const rows = Math.ceil(slots / cols);
    const gridW = shown * size + (shown - 1) * gap;
    const gridH = rows * size + (rows - 1) * gap;
    const top = 330 - gridH / 2;

    const panel = this.add.graphics().setDepth(2);
    panel.fillStyle(0xffffff, 0.72).fillRoundedRect(640 - gridW / 2 - 44, top - 44, gridW + 88, gridH + 88, 36);
    panel.lineStyle(8, COLORS[kind], 1).strokeRoundedRect(640 - gridW / 2 - 44, top - 44, gridW + 88, gridH + 88, 36);

    items.forEach((glyph, i) => {
      const row = Math.floor(i / cols);
      const inRow = Math.min(cols, items.length - row * cols);
      const rowW = inRow * size + (inRow - 1) * gap;
      const x = 640 - rowW / 2 + size / 2 + (i % cols) * (size + gap);
      const y = top + size / 2 + row * (size + gap);
      this.tile(x, y, size, glyph.id, glyph.char, kind);
    });

    roundButton(this, 70, 650, COLORS.numbers, backIcon, () => this.go(() => this.scene.start('Hub', {})));

    if (pages > 1) this.pager(kind, pages);
  }

  /** Previous / next page buttons on the road, with one dot per page between them. */
  private pager(kind: GlyphKind, pages: number): void {
    const to = (page: number) => this.go(() => this.scene.start('Hub', { category: kind, page }));
    if (this.page > 0) {
      roundButton(this, 1020, 650, COLORS[kind], backIcon, () => to(this.page - 1), 48);
      this.targets.push({ id: 'prev', x: 1020, y: 650 });
    }
    if (this.page < pages - 1) {
      roundButton(this, 1190, 650, COLORS[kind], (g) => g.lineStyle(14, 0xffffff, 1).beginPath().moveTo(-12, -28).lineTo(12, 0).lineTo(-12, 28).strokePath(), () => to(this.page + 1), 48);
      this.targets.push({ id: 'next', x: 1190, y: 650 });
    }
    for (let i = 0; i < pages; i++) {
      this.add.circle(1105 + (i - (pages - 1) / 2) * 30, 700, i === this.page ? 11 : 8, 0xffffff, i === this.page ? 1 : 0.55).setDepth(10);
    }
  }

  private tile(x: number, y: number, size: number, id: string, char: string, kind: GlyphKind): void {
    const color = COLORS[kind];
    const tile = this.add.container(x, y).setDepth(3);
    const bg = this.add.graphics();
    bg.fillStyle(0xfff7e6, 1).fillRoundedRect(-size / 2, -size / 2, size, size, size * 0.14);
    bg.lineStyle(8, color, 1).strokeRoundedRect(-size / 2, -size / 2, size, size, size * 0.14);
    const glyph = this.add
      .text(0, -size * 0.1, char, { fontFamily: FONT, fontSize: `${Math.round(size * 0.66)}px`, fontStyle: 'bold', color: cssColor(color) })
      .setOrigin(0.5)
      .setResolution(3);
    tile.add([bg, glyph]);
    const earned = starsFor(getCount(id));
    for (let k = 0; k < 3; k++) {
      tile.add(this.add.image((k - 1) * size * 0.25, size * 0.34, k < earned ? 'star' : 'star-empty').setScale(size / 150 * 0.42));
    }
    const hit = this.add.rectangle(0, 0, size, size, 0xffffff, 0.001);
    tile.add(hit);
    this.makeTappable(hit, tile, () => this.go(() => this.scene.start('Level', { glyph: id, page: this.page })));
    this.targets.push({ id, x, y, stars: earned });
  }

  // ---------------------------------------------------------------- test hook

  private exposeForTests(): void {
    if (!import.meta.env.DEV && !location.search.includes('debug')) return;
    const scene = this;
    (window as unknown as { __hub: unknown }).__hub = {
      mode: () => scene.category ?? 'doors',
      page: () => scene.page,
      targets: () => scene.targets.map((t) => ({ ...t })),
      client: (x: number, y: number) => stageToClient(scene, x, y),
    };
  }
}
