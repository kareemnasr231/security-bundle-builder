import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test.describe('smoke', () => {
  test('loads the app with the design font and no horizontal overflow', async ({ page }) => {
    await page.goto('/');
    // The page heading is visible on mobile/tablet and visually hidden (sr-only) on desktop.
    await expect(
      page.getByRole('heading', { level: 1, name: 'Let’s get started!' }),
    ).toBeAttached();
    await expect(page.getByRole('button', { name: /Step 1 of 4/ })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    await expect(page.getByText('Total due today: $209.87')).toBeVisible();

    const fontFamily = await page.evaluate(
      () => getComputedStyle(document.documentElement).fontFamily,
    );
    expect(fontFamily).toContain('Manrope Variable');

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test('has no serious or critical accessibility violations', async ({ page }) => {
    await page.goto('/');
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();
    const blocking = results.violations.filter(
      (v) => v.impact === 'serious' || v.impact === 'critical',
    );
    expect(blocking).toEqual([]);
  });
});
