import { defineConfig } from '@playwright/test';

const port = process.env.TEST_PORT || '4175';
const launchOptions = {
  // Set CHROMIUM_PATH when the Chromium that Playwright downloads is not the one installed on the machine.
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ['--no-sandbox'],
};

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 90_000,
  use: { baseURL: `http://127.0.0.1:${port}`, launchOptions, hasTouch: true, isMobile: true },
  projects: [
    { name: 'ipad', use: { viewport: { width: 1180, height: 820 }, deviceScaleFactor: 2 } },
    { name: 'iphone', use: { viewport: { width: 844, height: 390 }, deviceScaleFactor: 3 } },
  ],
  webServer: {
    command: `npm run dev -- --host 127.0.0.1 --port ${port} --strictPort`,
    url: `http://127.0.0.1:${port}`,
    reuseExistingServer: true,
  },
});
