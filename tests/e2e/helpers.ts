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
  count(): number;
  replay(): boolean;
  stars(): number;
  client(x: number, y: number): { x: number; y: number };
};

export const phase = (page: Page) => page.evaluate(() => (window as unknown as { __abc: Abc }).__abc.phase());
export const nodes = (page: Page) => page.evaluate(() => (window as unknown as { __abc: Abc }).__abc.nodes());
export const count = (page: Page) => page.evaluate(() => (window as unknown as { __abc: Abc }).__abc.count());
export const replayShown = (page: Page) => page.evaluate(() => (window as unknown as { __abc: Abc }).__abc.replay());
export const stars = (page: Page) => page.evaluate(() => (window as unknown as { __abc: Abc }).__abc.stars());
export const progress = (page: Page) => page.evaluate(() => (window as unknown as { __abc: Abc }).__abc.progress());

/** Stage coordinates -> CSS pixels in the page. */
export const toClient = (page: Page, p: { x: number; y: number }) =>
  page.evaluate(([x, y]) => (window as unknown as { __abc: Abc }).__abc.client(x, y), [p.x, p.y] as const);

/** Pretend a letter or number was already completed this many times (0..10) before the page loads. */
export async function saveCount(page: Page, id: string, n: number): Promise<void> {
  await page.addInitScript(([key, count]) => {
    localStorage.setItem('feuerwehr-abc:v2', JSON.stringify({ letters: { [key]: { count, rounds: 0 } } }));
  }, [id, n] as const);
}

/** Start straight in a level (deep link), with an optional saved number of completions. */
export async function startGame(page: Page, savedCount?: number, level = 'A'): Promise<void> {
  if (savedCount !== undefined) await saveCount(page, level, savedCount);
  await page.goto(`/?debug&level=${level}`);
  await page.waitForTimeout(500);
  // the big play button is in the middle of the screen
  const size = page.viewportSize()!;
  await page.touchscreen.tap(size.width / 2, size.height * 0.72);
  await page.waitForFunction(() => (window as unknown as { __abc?: Abc }).__abc?.phase() === 'play', undefined, { timeout: 15_000 });
}

/** A finger that touches down, follows the points with a short dwell on each, and lifts. */
export async function drag(page: Page, cdp: CDPSession, points: { x: number; y: number }[], dwell = 170): Promise<void> {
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

/**
 * Trace one stroke the way a child does: touch the first flame, then move on flame by flame, keeping the finger on
 * each until it is out (up to 3 s). Waiting for the game, not for the clock, keeps this reliable on a slow machine.
 */
export async function traceStroke(page: Page, cdp: CDPSession, stroke: number): Promise<void> {
  const path = (await nodes(page)).filter((n) => n.stroke === stroke);
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', p?: { x: number; y: number }) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ x: p.x, y: p.y, id: 1 }] : [] });
  await touch('touchStart', await toClient(page, path[0]));
  for (const n of path) {
    await touch('touchMove', await toClient(page, n));
    const end = Date.now() + 3000;
    while (Date.now() < end) {
      const now = (await nodes(page)).find((c) => c.stroke === n.stroke && c.index === n.index);
      if (now?.out) break;
      await page.waitForTimeout(60);
    }
  }
  await touch('touchEnd');
}

/** Put out the whole letter, stroke by stroke, the way a child would. */
export async function traceLetter(page: Page): Promise<void> {
  const cdp = await page.context().newCDPSession(page);
  const strokes = [...new Set((await nodes(page)).map((n) => n.stroke))];
  for (const s of strokes) await traceStroke(page, cdp, s);
}

type Hub = {
  mode(): string;
  targets(): { id: string; x: number; y: number; stars?: number }[];
  client(x: number, y: number): { x: number; y: number };
};
export const hubMode = (page: Page) => page.evaluate(() => (window as unknown as { __hub: Hub }).__hub.mode());
export const hubTargets = (page: Page) => page.evaluate(() => (window as unknown as { __hub: Hub }).__hub.targets());

/** Tap a stage position on the hub screen. */
export async function tapHub(page: Page, x: number, y: number): Promise<void> {
  const c = await page.evaluate(([px, py]) => (window as unknown as { __hub: Hub }).__hub.client(px, py), [x, y] as const);
  await page.touchscreen.tap(c.x, c.y);
}

/** The play button on the first screen. */
export async function tapPlay(page: Page): Promise<void> {
  await page.waitForTimeout(500);
  const size = page.viewportSize()!;
  await page.touchscreen.tap(size.width / 2, size.height * 0.72);
}
