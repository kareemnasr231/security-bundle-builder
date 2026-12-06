import { defineConfig } from '@playwright/test';
import base from './playwright.config';

/**
 * Screenshot captures for manual comparison with the design (`npm run capture:visual`).
 * Not part of the test run: writes visual-captures/*.png (gitignored) and asserts nothing
 * beyond what responsive.spec.ts already checks.
 */
export default defineConfig({
  ...base,
  testIgnore: [],
  testMatch: ['visual.spec.ts'],
  outputDir: 'test-results/visual',
  projects: base.projects?.filter((project) => project.name === 'desktop-1440'),
});
