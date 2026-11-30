import { expect, test } from '@playwright/test';
import { hubMode } from './helpers';

test('the title screen names the game and one tap leads to the fire station', async ({ page }, info) => {
  await page.goto('/?debug');
  await expect(page).toHaveTitle('Bear’s Alphabet');
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `test-results/${info.project.name}-title.png` });
  const size = page.viewportSize()!;
  await page.touchscreen.tap(size.width / 2, size.height / 2);
  await expect.poll(() => hubMode(page), { timeout: 10_000 }).toBe('doors');
});

test('the app can be installed with its name and icons', async ({ request }) => {
  const manifest = await (await request.get('/manifest.webmanifest')).json();
  expect(manifest.name).toBe('Bear’s Alphabet');
  expect(manifest.orientation).toBe('landscape');
  for (const icon of manifest.icons) expect((await request.get(icon.src)).ok()).toBe(true);
  expect((await request.get('/apple-touch-icon.png')).ok()).toBe(true);
});
