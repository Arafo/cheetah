import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  use: { baseURL: 'http://localhost:4173' },
  projects: [
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 720 } },
      testIgnore: /mobile\.spec\.ts/,
    },
    {
      // iPhone 13 emulation reports a coarse pointer and touch, which exercises the
      // real selection path rather than only the width branch. Pinned to Chromium:
      // the preset defaults to WebKit, and that is a large extra download for a
      // check that does not depend on the engine. Worth adding WebKit here if
      // Safari-specific rendering ever becomes a concern.
      name: 'mobile',
      use: { ...devices['iPhone 13'], browserName: 'chromium' },
      testMatch: /mobile\.spec\.ts/,
    },
  ],
  webServer: {
    command: 'npm run build && npm run preview -- --port 4173',
    port: 4173,
    reuseExistingServer: !process.env.CI,
  },
});
