import { expect, test } from '@playwright/test';

// Runs only with playwright.api.config.ts (FastAPI backend + API-configured build).
test.describe('API-backed catalog', () => {
  test('loads the catalog from the API across origins and stays fully functional', async ({
    page,
  }) => {
    const catalogResponse = page.waitForResponse((r) => r.url().endsWith('/api/v1/catalog'));
    await page.goto('/');
    const response = await catalogResponse;
    expect(response.status()).toBe(200);
    expect(response.headers()['access-control-allow-origin']).toBe(new URL(page.url()).origin);

    const review = page.getByRole('region', { name: 'Your security system' });
    await expect(review.getByText('Total due today: $209.87')).toBeVisible();

    const pan = page.getByRole('article', { name: 'Wyze Cam Pan v3' });
    await pan.getByRole('button', { name: /Increase/ }).click();
    await expect(review.getByText('Total due today: $244.85')).toBeVisible();
  });
});
