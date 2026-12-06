import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const review = (page: Page) => page.getByRole('region', { name: 'Your security system' });
const card = (page: Page, name: string) => page.getByRole('article', { name });

test.describe('business behaviour in the browser', () => {
  test('uses the catalog for the configured mode', async ({ page }) => {
    const apiRequests: string[] = [];
    page.on('request', (request) => {
      if (request.url().includes('/api/v1/catalog')) apiRequests.push(request.url());
    });
    await page.goto('/');
    await expect(review(page).getByText('Total due today: $209.87')).toBeVisible();
    // Standalone builds never call the API; API-configured builds call it exactly once.
    expect(apiRequests).toHaveLength(process.env.E2E_API_MODE ? 1 : 0);
  });

  test('saves explicitly and restores the configuration after a reload', async ({ page }) => {
    await page.goto('/');
    const cam = card(page, 'Wyze Cam v4');
    await cam.getByRole('radio', { name: 'Grey' }).click();
    await cam.getByRole('button', { name: 'Increase quantity of Wyze Cam v4, Grey' }).click();
    await expect(
      review(page).getByRole('group', { name: 'Quantity of Wyze Cam v4, Grey' }),
    ).toBeVisible();

    await page.reload();
    // Not saved yet: the default configuration comes back.
    await expect(
      review(page).getByRole('group', { name: 'Quantity of Wyze Cam v4, Grey' }),
    ).toHaveCount(0);

    await cam.getByRole('radio', { name: 'Grey' }).click();
    await cam.getByRole('button', { name: 'Increase quantity of Wyze Cam v4, Grey' }).click();
    await page.getByRole('button', { name: 'Save my system for later' }).click();
    await expect(review(page).getByRole('status').filter({ hasText: 'saved' })).toBeVisible();

    await page.reload();
    await expect(cam.getByRole('radio', { name: 'Grey' })).toBeChecked();
    await expect(
      review(page).getByRole('group', { name: 'Quantity of Wyze Cam v4, Grey' }),
    ).toBeVisible();
    await expect(review(page).getByText('Total due today: $237.85')).toBeVisible();
  });

  test('checkout dialog manages focus and closes with Escape', async ({ page }) => {
    await page.goto('/');
    const checkout = review(page).getByRole('button', { name: 'Checkout' });
    await checkout.focus();
    await page.keyboard.press('Enter');

    const dialog = page.getByRole('dialog', { name: 'Your order summary' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText('$209.87')).toBeVisible();
    const close = dialog.getByRole('button', { name: 'Back to my system' });
    await expect(close).toBeFocused();

    // Focus stays inside the modal dialog.
    await page.keyboard.press('Tab');
    expect(
      await dialog.evaluate(
        (el) => el.contains(document.activeElement) || document.activeElement === document.body,
      ),
    ).toBe(true);
    await page.keyboard.press('Shift+Tab');

    const results = await new AxeBuilder({ page }).include('dialog').analyze();
    expect(
      results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical'),
    ).toEqual([]);

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(checkout).toBeFocused();
  });

  test('review controls update the cards immediately', async ({ page }) => {
    await page.goto('/');
    const line = review(page).getByRole('group', { name: 'Quantity of Wyze Cam Pan v3, White' });
    await line.getByRole('button', { name: /Decrease/ }).click();
    await line.getByRole('button', { name: /Decrease/ }).click();
    await expect(line).toHaveCount(0);
    await expect(card(page, 'Wyze Cam Pan v3')).toHaveAttribute('data-selected', 'false');
    await expect(page.getByRole('button', { name: /^Step 1 of 4/ })).toContainText('1 selected');
  });

  test('flags unsaved changes after a save and restores the saved system on reload', async ({
    page,
  }) => {
    await page.goto('/');
    const status = review(page)
      .getByRole('status')
      .filter({ hasText: /saved|unsaved/ });
    await page.getByRole('button', { name: 'Save my system for later' }).click();
    await expect(status).toHaveText(/Your system is saved/);

    const cam = card(page, 'Wyze Cam v4');
    await cam.getByRole('button', { name: /^Increase/ }).click();
    await expect(review(page).getByText('You have unsaved changes.')).toBeVisible();
    await cam.getByRole('button', { name: /^Decrease/ }).click();
    await expect(review(page).getByText('You have unsaved changes.')).toHaveCount(0);

    await cam.getByRole('button', { name: /^Increase/ }).click();
    await page.reload();
    // The unsaved increase is gone; the saved system comes back without a warning.
    await expect(review(page).getByText('Total due today: $209.87')).toBeVisible();
    await expect(review(page).getByText('You have unsaved changes.')).toHaveCount(0);
  });
});
