import type { CDPSession, Page } from '@playwright/test';

export interface NodeInfo {
  x: number;
  y: number;
  stroke: number;
  index: number;
  out: boolean;
}

type Abc = {
  phase(): string;
  nodes(): NodeInfo[];
  progress(): number;
  client(x: number, y: number): { x: number; y: number };
};

export const phase = (page: Page) => page.evaluate(() => (window as unknown as { __abc: Abc }).__abc.phase());
export const nodes = (page: Page) => page.evaluate(() => (window as unknown as { __abc: Abc }).__abc.nodes());
export const progress = (page: Page) => page.evaluate(() => (window as unknown as { __abc: Abc }).__abc.progress());

/** Stage coordinates -> CSS pixels in the page. */
export const toClient = (page: Page, p: { x: number; y: number }) =>
  page.evaluate(([x, y]) => (window as unknown as { __abc: Abc }).__abc.client(x, y), [p.x, p.y] as const);

export async function startGame(page: Page): Promise<void> {
  await page.goto('/?debug');
  await page.waitForTimeout(500);
  // the big play button is in the middle of the screen
  const size = page.viewportSize()!;
  await page.touchscreen.tap(size.width / 2, size.height * 0.72);
  await page.waitForFunction(() => (window as unknown as { __abc?: Abc }).__abc?.phase() === 'play', undefined, { timeout: 15_000 });
}

/** A finger that touches down, follows the points with a short dwell on each, and lifts. */
export async function drag(page: Page, cdp: CDPSession, points: { x: number; y: number }[], dwell = 90): Promise<void> {
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', p?: { x: number; y: number }) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ x: p.x, y: p.y, id: 1 }] : [] });
  await touch('touchStart', points[0]);
  for (const p of points) {
    await touch('touchMove', p);
    await page.waitForTimeout(dwell);
  }
  await touch('touchEnd');
}

/** Touch one spot and keep the finger there until `until()` is true or `maxMs` pass. Returns whether it became true. */
export async function hold(
  page: Page,
  cdp: CDPSession,
  at: { x: number; y: number },
  until: () => Promise<boolean>,
  maxMs: number,
): Promise<boolean> {
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', p?: { x: number; y: number }) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ x: p.x, y: p.y, id: 1 }] : [] });
  await touch('touchStart', at);
  const end = Date.now() + maxMs;
  let ok = false;
  while (Date.now() < end && !(ok = await until())) await page.waitForTimeout(100);
  await touch('touchEnd');
  return ok;
}
