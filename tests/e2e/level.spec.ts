import { expect, test } from '@playwright/test';
import { count, drag, hold, nodes, phase, progress, replayShown, startGame, stars, toClient, traceLetter } from './helpers';

test('the engine arrives and the A can be put out with a finger, stroke by stroke', async ({ page }, info) => {
  await startGame(page);
  await page.screenshot({ path: `test-results/${info.project.name}-1-arrived.png` });
  expect(await progress(page)).toBe(0);

  const cdp = await page.context().newCDPSession(page);
  const all = await nodes(page);
  const strokes = [...new Set(all.map((n) => n.stroke))];
  expect(strokes).toHaveLength(3);

  for (const s of strokes) {
    const path = all.filter((n) => n.stroke === s);
    const pts = await Promise.all(path.map((n) => toClient(page, n)));
    await drag(page, cdp, pts);
    if (s === 0) {
      // the left slanted line is about a third of the flames: some are out, the letter is not finished
      const done = await progress(page);
      expect(done).toBeGreaterThan(0.15);
      expect(done).toBeLessThan(0.6);
      expect(await phase(page)).toBe('play');
      await page.screenshot({ path: `test-results/${info.project.name}-2-halfway.png` });
    }
  }

  await expect.poll(() => phase(page), { timeout: 5000 }).toBe('celebrate');
  expect(await progress(page)).toBe(1);
  expect(await count(page)).toBe(1);
  expect(await stars(page)).toBe(1);
  await page.waitForTimeout(1800);
  await page.screenshot({ path: `test-results/${info.project.name}-3-done.png` });
});

test('in ordered mode, water on the second stroke first does nothing', async ({ page }) => {
  await startGame(page);
  const cdp = await page.context().newCDPSession(page);
  const all = await nodes(page);
  // the right slanted line is far from the first stroke (the left slanted line)
  const bar = all.filter((n) => n.stroke === 1);
  const mid = bar[Math.floor(bar.length / 2)];
  const p = await toClient(page, mid);
  // hold for a few seconds: plenty for drops to fly and land, even on a slow machine
  const moved = await hold(page, cdp, p, async () => (await progress(page)) > 0, 4000);
  expect(moved).toBe(false);
});

test('in free mode, any order works', async ({ page }) => {
  await page.goto('/?debug&mode=free&level=A');
  await page.waitForTimeout(500);
  const size = page.viewportSize()!;
  await page.touchscreen.tap(size.width / 2, size.height * 0.72);
  await page.waitForFunction(() => (window as unknown as { __abc?: { phase(): string } }).__abc?.phase() === 'play', undefined, { timeout: 15_000 });
  const cdp = await page.context().newCDPSession(page);
  const bar = (await nodes(page)).filter((n) => n.stroke === 1);
  const p = await toClient(page, bar[Math.floor(bar.length / 2)]);
  const moved = await hold(page, cdp, p, async () => (await progress(page)) > 0, 15_000);
  expect(moved).toBe(true);
});

test('touch lands where the finger is, on a sharp, correctly sized canvas', async ({ page }) => {
  await startGame(page);
  const canvas = await page.evaluate(() => {
    const c = document.querySelector('canvas')!;
    const r = c.getBoundingClientRect();
    return { cssW: r.width, cssH: r.height, w: c.width, h: c.height, dpr: window.devicePixelRatio, iw: innerWidth, ih: innerHeight };
  });
  expect(canvas.cssW).toBeCloseTo(canvas.iw, 0);
  expect(canvas.cssH).toBeCloseTo(canvas.ih, 0);
  expect(canvas.w).toBeGreaterThanOrEqual(canvas.iw * Math.min(canvas.dpr, 2) - 1);
});

test('the 10th completion earns the 3rd star', async ({ page }, info) => {
  await startGame(page, 9);
  expect(await stars(page)).toBe(2);
  await traceLetter(page);
  await expect.poll(() => phase(page), { timeout: 5000 }).toBe('celebrate');
  expect(await count(page)).toBe(10);
  expect(await stars(page)).toBe(3);
  await page.waitForTimeout(3500);
  await page.screenshot({ path: `test-results/${info.project.name}-4-third-star.png` });
});

test('after the 3rd star, playing again starts a new round of 10', async ({ page }) => {
  await startGame(page, 10);
  expect(await count(page)).toBe(0);
  expect(await stars(page)).toBe(0);
});

test('stars and counts are remembered between visits', async ({ page }) => {
  await startGame(page, 4);
  await page.reload();
  await page.waitForTimeout(500);
  const size = page.viewportSize()!;
  await page.touchscreen.tap(size.width / 2, size.height * 0.72);
  await page.waitForFunction(() => (window as unknown as { __abc?: { phase(): string } }).__abc?.phase() === 'play', undefined, { timeout: 15_000 });
  expect(await count(page)).toBe(4);
});

test('the replay button appears even when the phone never finishes speaking', async ({ page }) => {
  // Simulate a phone whose speech never reports "finished" (and never speaks).
  await page.addInitScript(() => {
    window.speechSynthesis.speak = () => undefined;
  });
  await startGame(page);
  await traceLetter(page);
  await expect.poll(() => phase(page), { timeout: 5000 }).toBe('celebrate');
  await expect.poll(() => replayShown(page), { timeout: 6000 }).toBe(true);
});
