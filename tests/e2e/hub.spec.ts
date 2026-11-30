import { expect, test } from '@playwright/test';
import { hubMode, hubTargets, phase, saveCount, tapHub, tapPlay, toClient, traceLetter, startGame } from './helpers';

test('doors lead to the tiles, a tile leads to its level, back buttons lead home', async ({ page }, info) => {
  await saveCount(page, 'A', 5);
  await page.goto('/?debug');
  await tapPlay(page);
  await expect.poll(() => hubMode(page)).toBe('doors');
  await page.screenshot({ path: `test-results/${info.project.name}-hub-1-doors.png` });
  const doors = await hubTargets(page);
  expect(doors.map((d) => d.id)).toEqual(['letters', 'numbers']);

  // letters: all 26 on one board, A with 2 stars because it was played 5 times
  await tapHub(page, doors[0].x, doors[0].y);
  await expect.poll(() => hubMode(page)).toBe('letters');
  const board = await hubTargets(page);
  expect(board.map((t) => t.id).join('')).toBe('ABCDEFGHIJKLMNOPQRSTUVWXYZ');
  expect(board[0].stars).toBe(2);
  expect(board.some((t) => t.id === 'next' || t.id === 'prev')).toBe(false);
  await page.screenshot({ path: `test-results/${info.project.name}-hub-2-letters.png` });

  // even with 26 tiles on one board, a tile is at least 58 css pixels wide (the touch area is wider still)
  const clientX = (t: { x: number; y: number }) =>
    page.evaluate(([x, y]) => (window as unknown as { __hub: { client(x: number, y: number): { x: number } } }).__hub.client(x, y).x, [t.x, t.y] as const);
  expect((await clientX(board[1])) - (await clientX(board[0]))).toBeGreaterThan(58 + 12 * 0.5);

  // the last tile (Z) opens its level, and Back returns to the letters board
  const z = board.find((t) => t.id === 'Z')!;
  await tapHub(page, z.x, z.y);
  await page.waitForFunction(() => (window as unknown as { __abc?: { phase(): string; glyph(): string } }).__abc?.phase() === 'play' && (window as unknown as { __abc: { glyph(): string } }).__abc.glyph() === 'Z', undefined, { timeout: 15_000 });
  const backFromZ = await toClient(page, { x: 70, y: 650 });
  await page.touchscreen.tap(backFromZ.x, backFromZ.y);
  await expect.poll(() => hubMode(page)).toBe('letters');

  // back to the doors, then numbers: ten tiles 0..9 without stars
  await tapHub(page, 70, 650);
  await expect.poll(() => hubMode(page)).toBe('doors');
  await tapHub(page, doors[1].x, doors[1].y);
  await expect.poll(() => hubMode(page)).toBe('numbers');
  const numbers = await hubTargets(page);
  expect(numbers.map((t) => t.id)).toEqual(['0', '1', '2', '3', '4', '5', '6', '7', '8', '9']);
  expect(numbers.every((t) => t.stars === 0)).toBe(true);
  await page.screenshot({ path: `test-results/${info.project.name}-hub-3-numbers.png` });

  // all tiles are big enough for a small finger: at least 90 css pixels
  const size = page.viewportSize()!;
  const a = await page.evaluate(([x, y]) => (window as unknown as { __hub: { client(x: number, y: number): { x: number } } }).__hub.client(x, y).x, [numbers[0].x, numbers[0].y] as const);
  const b = await page.evaluate(([x, y]) => (window as unknown as { __hub: { client(x: number, y: number): { x: number } } }).__hub.client(x, y).x, [numbers[1].x, numbers[1].y] as const);
  expect(b - a).toBeGreaterThan(Math.min(90, size.height * 0.2));

  // the 7 starts its level; back leads to the numbers again
  const seven = numbers.find((t) => t.id === '7')!;
  await tapHub(page, seven.x, seven.y);
  await page.waitForFunction(() => (window as unknown as { __abc?: { phase(): string; glyph(): string } }).__abc?.phase() === 'play' && (window as unknown as { __abc: { glyph(): string } }).__abc.glyph() === '7', undefined, { timeout: 15_000 });
  const back = await toClient(page, { x: 70, y: 650 });
  await page.touchscreen.tap(back.x, back.y);
  await expect.poll(() => hubMode(page)).toBe('numbers');
});

test('numbers and tricky letters (4, 8, E, W, Q) can be put out', async ({ page }, info) => {
  test.skip(info.project.name === 'ipad', 'slow on the software renderer; the iPhone size covers it');
  test.setTimeout(300_000); // five glyphs, each flame traced until it is out
  for (const digit of ['4', '8', 'E', 'W', 'Q']) {
    await startGame(page, undefined, digit);
    await traceLetter(page);
    await expect.poll(() => phase(page), { timeout: 8000 }).toBe('celebrate');
    await page.evaluate(() => localStorage.getItem('feuerwehr-abc:v2'));
  }
  const saved = JSON.parse((await page.evaluate(() => localStorage.getItem('feuerwehr-abc:v2'))) ?? '{}');
  expect(saved.letters['8'].count).toBe(1);
});
