import { defineConfig, devices } from '@playwright/test';

// Tests run against the production build, in the Chrome already installed on this machine.
export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  reporter: [['list']],
  use: { baseURL: 'http://127.0.0.1:4329', channel: 'chrome' },
  webServer: {
    // The chat box is tested in helper/; it is left off here so the site tests don't call the live helper.
    command: 'PUBLIC_HELPER_URL= npm run build && npx astro preview --port 4329 --host 127.0.0.1 --ignore-lock',
    url: 'http://127.0.0.1:4329',
    reuseExistingServer: false,
    timeout: 120_000,
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], channel: 'chrome', viewport: { width: 1280, height: 800 } } },
    { name: 'mobile', use: { ...devices['Pixel 7'], channel: 'chrome' } },
  ],
});
