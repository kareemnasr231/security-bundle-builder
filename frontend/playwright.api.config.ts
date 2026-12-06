import { defineConfig } from '@playwright/test';
import base from './playwright.config';

/**
 * API-backed mode: the real FastAPI catalog API plus a production build pointed at it via
 * VITE_API_BASE_URL. Runs the API spec and the existing smoke and behaviour specs.
 * Requires the backend virtual environment (`npm run setup:api`).
 */
process.env.E2E_API_MODE = '1';

const WEB_PORT = 4174;
const API_PORT = 8010;
const WEB_ORIGIN = `http://127.0.0.1:${String(WEB_PORT)}`;
const API_ORIGIN = `http://127.0.0.1:${String(API_PORT)}`;

export default defineConfig({
  ...base,
  testIgnore: [],
  testMatch: ['api.spec.ts', 'smoke.spec.ts', 'behaviour.spec.ts'],
  outputDir: 'test-results/api-mode',
  use: { ...base.use, baseURL: WEB_ORIGIN },
  webServer: [
    {
      command: `node ../scripts/backend.mjs serve --port ${String(API_PORT)}`,
      url: `${API_ORIGIN}/health`,
      // Only the test page's origin may call the API.
      env: { CORS_ORIGINS: WEB_ORIGIN },
      reuseExistingServer: false,
      timeout: 60_000,
    },
    {
      command: 'node scripts/serve-e2e.mjs',
      url: WEB_ORIGIN,
      env: { E2E_PORT: String(WEB_PORT), VITE_API_BASE_URL: API_ORIGIN },
      reuseExistingServer: false,
      timeout: 120_000,
    },
  ],
});
