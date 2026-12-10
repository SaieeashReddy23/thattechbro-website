import { defineConfig, devices } from '@playwright/test';

// Runs the helper locally with canned replies (no AI calls, no cost).
const PORT = 8788;
export default defineConfig({
  testDir: 'tests',
  fullyParallel: false,
  workers: 1,
  use: { baseURL: `http://127.0.0.1:${PORT}`, channel: 'chrome' },
  webServer: {
    command: `npx wrangler dev --port ${PORT} --ip 127.0.0.1 --var MOCK:1 --var EXTRA_ORIGINS:http://site.test`,
    url: `http://127.0.0.1:${PORT}/widget.js`,
    reuseExistingServer: false,
    timeout: 60_000,
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1280, height: 800 } } },
    { name: 'mobile', use: { ...devices['Pixel 7'], channel: 'chrome' } },
  ],
});
