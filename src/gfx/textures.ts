import Phaser from 'phaser';

/** Every picture in the game is drawn here in code. Swap any of these for a PNG later without touching the scenes. */

function teardrop(cx: number, cy: number, w: number, h: number, lean = 0): Phaser.Math.Vector2[] {
  const pts: Phaser.Math.Vector2[] = [];
  for (let i = 0; i <= 40; i++) {
    const t = (i / 40) * Math.PI * 2;
    const x = Math.sin(t) * Math.pow(Math.sin(t / 2), 1) * 1.5;
    const y = Math.cos(t);
    pts.push(new Phaser.Math.Vector2(cx + (w / 2) * x + lean * (1 - y), cy - (h / 2) * y));
  }
  return pts;
}

function bake(scene: Phaser.Scene, key: string, w: number, h: number, draw: (g: Phaser.GameObjects.Graphics) => void): void {
  if (scene.textures.exists(key)) return;
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  draw(g);
  g.generateTexture(key, w, h);
  g.destroy();
}

export function makeTextures(scene: Phaser.Scene): void {
  bake(scene, 'flame', 96, 128, (g) => {
    g.fillStyle(0xff5a14, 1).fillPoints(teardrop(48, 64, 84, 124, 6), true);
    g.fillStyle(0xffa726, 1).fillPoints(teardrop(48, 78, 58, 88, 4), true);
    g.fillStyle(0xfff176, 1).fillPoints(teardrop(48, 92, 32, 52, 2), true);
  });

  bake(scene, 'drop', 20, 20, (g) => {
    g.fillStyle(0x4cb8ff, 1).fillCircle(10, 10, 9);
    g.fillStyle(0xffffff, 0.8).fillCircle(7, 7, 3);
  });

  bake(scene, 'puff', 64, 64, (g) => {
    for (let r = 30; r > 2; r -= 4) g.fillStyle(0xffffff, 0.06).fillCircle(32, 32, r);
  });

  bake(scene, 'spark', 40, 40, (g) => {
    g.fillStyle(0xfff3a0, 1);
    const pts: Phaser.Math.Vector2[] = [];
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 19 : 8;
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      pts.push(new Phaser.Math.Vector2(20 + Math.cos(a) * r, 20 + Math.sin(a) * r));
    }
    g.fillPoints(pts, true);
  });

  const starPoints = (cx: number, cy: number, outer: number, inner: number) => {
    const pts: Phaser.Math.Vector2[] = [];
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? outer : inner;
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      pts.push(new Phaser.Math.Vector2(cx + Math.cos(a) * r, cy + Math.sin(a) * r));
    }
    return pts;
  };
  bake(scene, 'star', 64, 64, (g) => {
    g.fillStyle(0xf29f05, 1).fillPoints(starPoints(32, 34, 31, 14), true);
    g.fillStyle(0xffd23f, 1).fillPoints(starPoints(32, 34, 26, 11.5), true);
  });
  bake(scene, 'star-empty', 64, 64, (g) => {
    g.fillStyle(0xb9c0cc, 1).fillPoints(starPoints(32, 34, 31, 14), true);
    g.fillStyle(0xe3e7ee, 1).fillPoints(starPoints(32, 34, 26, 11.5), true);
  });
  bake(scene, 'pip', 28, 28, (g) => {
    g.fillStyle(0x2f9bff, 1).fillCircle(14, 14, 11);
    g.fillStyle(0xffffff, 0.55).fillCircle(11, 10, 3.5);
  });
  bake(scene, 'pip-empty', 28, 28, (g) => {
    g.fillStyle(0xd3d9e3, 1).fillCircle(14, 14, 10);
  });

  // The bear in a fire helmet: the game's logo, drawn on the start screen.
  bake(scene, 'bear-head', 280, 250, (g) => {
    const fur = 0xb97a3e;
    const outline = 0x6b4220;
    const tan = 0xf2d4a8;
    const ink = 0x3b2a22;
    for (const x of [58, 222]) {
      g.fillStyle(outline, 1).fillCircle(x, 96, 44);
      g.fillStyle(fur, 1).fillCircle(x, 96, 40);
      g.fillStyle(tan, 1).fillCircle(x, 100, 22);
    }
    g.fillStyle(outline, 1).fillEllipse(140, 158, 214, 184);
    g.fillStyle(fur, 1).fillEllipse(140, 158, 206, 176);
    g.fillStyle(tan, 1).fillEllipse(140, 188, 104, 78);
    g.fillStyle(0xff8f8f, 0.45).fillCircle(78, 186, 16).fillCircle(202, 186, 16);
    for (const x of [100, 180]) {
      g.fillStyle(ink, 1).fillCircle(x, 152, 12);
      g.fillStyle(0xffffff, 1).fillCircle(x - 3, 148, 4);
    }
    g.fillStyle(ink, 1).fillEllipse(140, 170, 34, 24);
    g.fillStyle(0xffffff, 0.5).fillEllipse(133, 165, 10, 6);
    g.lineStyle(5, ink, 1);
    g.beginPath().moveTo(140, 182).lineTo(140, 194).strokePath();
    g.beginPath().arc(127, 194, 13, 0, Math.PI).strokePath();
    g.beginPath().arc(153, 194, 13, 0, Math.PI).strokePath();
    // helmet: dome, brim, ridge and a gold badge with a flame
    g.fillStyle(0xa8241a, 1).beginPath().arc(140, 118, 100, Math.PI, 0).closePath().fillPath();
    g.fillStyle(0xe63b2e, 1).beginPath().arc(140, 118, 94, Math.PI, 0).closePath().fillPath();
    g.fillStyle(0xff6a5a, 0.55).fillEllipse(96, 70, 40, 18);
    g.fillStyle(0xa8241a, 1).fillRoundedRect(128, 12, 24, 36, 8);
    g.fillStyle(0xb8281d, 1).fillRoundedRect(34, 110, 212, 26, 13);
    g.fillStyle(0xe63b2e, 1).fillRoundedRect(38, 110, 204, 18, 9);
    g.fillStyle(0xa8241a, 1).fillCircle(140, 76, 28);
    g.fillStyle(0xffd23f, 1).fillCircle(140, 76, 24);
    g.fillStyle(0xe63b2e, 1).fillPoints(teardrop(140, 78, 22, 34, 0), true);
    g.fillStyle(0xffd23f, 1).fillPoints(teardrop(140, 84, 10, 16, 0), true);
  });

  bake(scene, 'wheel', 96, 96, (g) => {
    g.fillStyle(0x24242c, 1).fillCircle(48, 48, 46);
    g.fillStyle(0xc9ced8, 1).fillCircle(48, 48, 26);
    g.fillStyle(0x8a90a0, 1).fillCircle(48, 48, 9);
    g.fillStyle(0x8a90a0, 1);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      g.fillCircle(48 + Math.cos(a) * 17, 48 + Math.sin(a) * 17, 4);
    }
  });

  // Fire engine, side view, facing right. Origin of the texture = its centre.
  bake(scene, 'truck', 480, 210, (g) => {
    // box body
    g.fillStyle(0xe63b2e, 1).fillRoundedRect(8, 56, 300, 118, 20);
    g.fillStyle(0xffffff, 1).fillRect(8, 112, 300, 14);
    g.fillStyle(0xc72f24, 1);
    for (let i = 0; i < 3; i++) g.fillRoundedRect(26 + i * 94, 70, 78, 34, 8);
    for (let i = 0; i < 3; i++) g.fillRoundedRect(26 + i * 94, 134, 78, 30, 8);
    // cab
    g.fillStyle(0xe63b2e, 1).fillRoundedRect(300, 86, 150, 88, 22);
    g.fillRoundedRect(300, 70, 100, 44, 16);
    g.fillStyle(0xdff3ff, 1).fillRoundedRect(316, 78, 74, 40, 10);
    g.fillStyle(0xdff3ff, 1).fillRoundedRect(398, 96, 40, 22, 6);
    g.fillStyle(0xffffff, 1).fillRect(300, 126, 150, 12);
    // bumper, headlight, grille smile
    g.fillStyle(0xc9ced8, 1).fillRoundedRect(436, 140, 22, 34, 6);
    g.fillStyle(0xffe66d, 1).fillCircle(443, 124, 11);
    g.lineStyle(4, 0xffffff, 1).beginPath().arc(405, 150, 14, 0.2, Math.PI - 0.2).strokePath();
    // ladder on the roof
    g.fillStyle(0xb7bcc8, 1).fillRect(20, 30, 270, 7).fillRect(20, 46, 270, 7);
    g.fillStyle(0xd7dae2, 1);
    for (let x = 30; x < 290; x += 26) g.fillRect(x, 30, 6, 23);
    // light bar
    g.fillStyle(0x24242c, 1).fillRoundedRect(330, 56, 56, 16, 6);
  });

  bake(scene, 'siren-light', 40, 40, (g) => {
    for (let r = 18; r > 2; r -= 3) g.fillStyle(0xff3b30, 0.12).fillCircle(20, 20, r);
    g.fillStyle(0xff6b60, 1).fillCircle(20, 20, 6);
  });

  bake(scene, 'cannon', 120, 28, (g) => {
    g.fillStyle(0xd7dae2, 1).fillRoundedRect(0, 4, 100, 20, 8);
    g.fillStyle(0xe63b2e, 1).fillRoundedRect(86, 0, 34, 28, 8);
    g.fillStyle(0x8a90a0, 1).fillCircle(14, 14, 10);
  });

  bake(scene, 'hydrant', 70, 110, (g) => {
    g.fillStyle(0xe63b2e, 1).fillRoundedRect(14, 30, 42, 74, 10).fillRoundedRect(8, 14, 54, 24, 10);
    g.fillStyle(0xffd24a, 1).fillRoundedRect(2, 52, 66, 14, 6);
    g.fillStyle(0xc72f24, 1).fillCircle(35, 8, 9);
  });

  bake(scene, 'start-dot', 64, 64, (g) => {
    g.fillStyle(0x2e7d32, 1).fillCircle(32, 32, 30);
    g.fillStyle(0x66e06b, 1).fillCircle(32, 32, 24);
    g.fillStyle(0xffffff, 1).fillCircle(32, 32, 8);
  });

  bake(scene, 'finger', 80, 80, (g) => {
    g.lineStyle(6, 0xffffff, 0.95).strokeCircle(40, 40, 30);
    g.fillStyle(0xffffff, 0.35).fillCircle(40, 40, 30);
  });
}
