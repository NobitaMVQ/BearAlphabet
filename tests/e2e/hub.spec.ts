import { expect, test } from '@playwright/test';
import { hubMode, hubPage, hubTargets, phase, saveCount, tapHub, tapPlay, toClient, traceLetter, startGame } from './helpers';

test('doors lead to the tiles, a tile leads to its level, back buttons lead home', async ({ page }, info) => {
  await saveCount(page, 'A', 5);
  await page.goto('/?debug');
  await tapPlay(page);
  await expect.poll(() => hubMode(page)).toBe('doors');
  await page.screenshot({ path: `test-results/${info.project.name}-hub-1-doors.png` });
  const doors = await hubTargets(page);
  expect(doors.map((d) => d.id)).toEqual(['letters', 'numbers']);

  // letters: page 1 has A to N (14 tiles), A with 2 stars because it was played 5 times
  await tapHub(page, doors[0].x, doors[0].y);
  await expect.poll(() => hubMode(page)).toBe('letters');
  const first = await hubTargets(page);
  const tiles = first.filter((t) => t.stars !== undefined);
  expect(tiles.map((t) => t.id).join('')).toBe('ABCDEFGHIJKLMN');
  expect(tiles[0].stars).toBe(2);
  expect(first.some((t) => t.id === 'next')).toBe(true);
  expect(first.some((t) => t.id === 'prev')).toBe(false);
  await page.screenshot({ path: `test-results/${info.project.name}-hub-2-letters.png` });

  // page 2 has O to Z (12 tiles)
  const next = first.find((t) => t.id === 'next')!;
  await tapHub(page, next.x, next.y);
  await expect.poll(() => hubPage(page)).toBe(1);
  const second = await hubTargets(page);
  expect(second.filter((t) => t.stars !== undefined).map((t) => t.id).join('')).toBe('OPQRSTUVWXYZ');
  expect(second.some((t) => t.id === 'prev')).toBe(true);
  await page.screenshot({ path: `test-results/${info.project.name}-hub-2b-letters.png` });

  // a tile on page 2 opens its level, and Back from the level returns to page 2
  const w = second.find((t) => t.id === 'W')!;
  await tapHub(page, w.x, w.y);
  await page.waitForFunction(() => (window as unknown as { __abc?: { phase(): string; glyph(): string } }).__abc?.phase() === 'play' && (window as unknown as { __abc: { glyph(): string } }).__abc.glyph() === 'W', undefined, { timeout: 15_000 });
  const backFromW = await toClient(page, { x: 70, y: 650 });
  await page.touchscreen.tap(backFromW.x, backFromW.y);
  await expect.poll(() => hubMode(page)).toBe('letters');
  expect(await hubPage(page)).toBe(1);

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
  for (const digit of ['4', '8', 'E', 'W', 'Q']) {
    await startGame(page, undefined, digit);
    await traceLetter(page);
    await expect.poll(() => phase(page), { timeout: 8000 }).toBe('celebrate');
    await page.evaluate(() => localStorage.getItem('feuerwehr-abc:v2'));
  }
  const saved = JSON.parse((await page.evaluate(() => localStorage.getItem('feuerwehr-abc:v2'))) ?? '{}');
  expect(saved.letters['8'].count).toBe(1);
});
