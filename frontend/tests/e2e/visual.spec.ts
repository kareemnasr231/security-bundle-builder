import { expect, test, type Page } from '@playwright/test';

/**
 * Captures full-page screenshots of every layout for side-by-side / overlay comparison with
 * the Figma reference frames.
 * Output: visual-captures/*.png (gitignored).
 *
 * `two-column-1440` sets the test-only `data-layout-preview` hook so the two-column desktop
 * layout can be compared at its 1440px reference width.
 */

interface Capture {
  name: string;
  width: number;
  height: number;
  twoColumnPreview?: boolean;
  /** Accordion state before capture: `collapsed` closes step 1; a number opens that step. */
  accordion?: 'collapsed' | number;
  /** Interaction before capture (interactive states). */
  action?: 'checkout' | 'save';
}

const CAPTURES: Capture[] = [
  { name: 'wide-1440', width: 1440, height: 1606 },
  { name: 'two-column-1440', width: 1440, height: 1077, twoColumnPreview: true },
  { name: 'two-column-1280', width: 1280, height: 1077 },
  { name: 'two-column-1024', width: 1024, height: 1077 },
  { name: 'tablet-768', width: 768, height: 1024 },
  { name: 'mobile-390', width: 390, height: 1252 },
  // Like-for-like with the mobile design, which shows every step collapsed.
  { name: 'mobile-390-collapsed', width: 390, height: 1252, accordion: 'collapsed' },
  { name: 'mobile-320-plan', width: 320, height: 1252, accordion: 2 },
  { name: 'wide-1440-plan', width: 1440, height: 1606, accordion: 2 },
  { name: 'checkout-1440', width: 1440, height: 1077, action: 'checkout' },
  { name: 'checkout-390', width: 390, height: 844, action: 'checkout' },
  { name: 'saved-1280', width: 1280, height: 1077, action: 'save' },
  { name: 'mobile-320', width: 320, height: 1252 },
  { name: 'wide-1920', width: 1920, height: 1606 },
];

async function settle(page: Page) {
  await page.evaluate(() => document.fonts.ready);
  // Lazy images that have not started loading still report `complete`, so wait for real pixels.
  await page.waitForFunction(() =>
    Array.from(document.images).every((img) => img.complete && img.naturalWidth > 0),
  );
  // Full-page captures can skip off-screen images that are loaded but not yet decoded.
  await page.evaluate(() => Promise.all(Array.from(document.images).map((img) => img.decode())));
}

test.describe('visual captures', () => {
  // Viewports are set per capture, so run once (in a single project) rather than per project.
  test.beforeEach(() => {
    test.skip(test.info().project.name !== 'desktop-1440', 'captured once');
  });

  for (const capture of CAPTURES) {
    test(capture.name, async ({ page }) => {
      await page.setViewportSize({ width: capture.width, height: capture.height });
      await page.goto('/');
      if (capture.twoColumnPreview) {
        await page.evaluate(() => {
          document.documentElement.dataset.layoutPreview = 'two-column';
        });
      }
      if (capture.accordion !== undefined) {
        const step = capture.accordion === 'collapsed' ? 1 : capture.accordion;
        await page.getByRole('button', { name: new RegExp(`^Step ${String(step)} of 4`) }).click();
      }
      // Load lazy images before capturing.
      await page.evaluate(() => {
        document.querySelectorAll('img[loading="lazy"]').forEach((img) => {
          img.setAttribute('loading', 'eager');
        });
      });
      await settle(page);
      if (capture.action === 'checkout') {
        await page.getByRole('button', { name: 'Checkout' }).click();
      }
      if (capture.action === 'save') {
        await page.getByRole('button', { name: 'Save my system for later' }).click();
      }

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, 'horizontal overflow').toBeLessThanOrEqual(0);

      await page.screenshot({
        path: `visual-captures/${capture.name}.png`,
        fullPage: capture.action !== 'checkout',
        animations: 'disabled',
      });
    });
  }
});
