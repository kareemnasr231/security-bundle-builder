import { defineConfig, devices } from '@playwright/test';

const PORT = 4173;

/**
 * Viewports mirror the Figma frames: 390px mobile and the two 1440px desktop
 * layouts. 1280px exercises the two-column builder below 1440px.
 */
export default defineConfig({
  testDir: './tests/e2e',
  // api.spec.ts needs the backend (playwright.api.config.ts); visual.spec.ts only captures
  // screenshots (playwright.visual.config.ts).
  testIgnore: ['**/api.spec.ts', '**/visual.spec.ts'],
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'desktop-1440',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 1077 } },
    },
    {
      name: 'desktop-1280',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 900 } },
    },
    {
      name: 'mobile-390',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
        deviceScaleFactor: 3,
      },
    },
  ],
  webServer: {
    command: 'node scripts/serve-e2e.mjs',
    env: { E2E_PORT: String(PORT) },
    url: `http://127.0.0.1:${PORT}`,
    // Always test a fresh build of the current source.
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
