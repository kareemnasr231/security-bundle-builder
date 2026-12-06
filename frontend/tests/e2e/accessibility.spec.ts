import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

async function expectNoSeriousViolations(page: Page, state: string) {
  // Scan the settled UI, not a panel that is still fading in.
  await page.waitForFunction(() => document.getAnimations().length === 0);
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  const blocking = results.violations.filter(
    (v) => v.impact === 'serious' || v.impact === 'critical',
  );
  expect(blocking, state).toEqual([]);
}

const activeLabel = (page: Page) =>
  page.evaluate(() => {
    const el = document.activeElement;
    if (!el || el === document.body) return 'BODY';
    return el.getAttribute('aria-label') ?? el.textContent.trim();
  });

test.describe('accessibility in interactive states', () => {
  test.beforeEach(() => {
    test.skip(test.info().project.name === 'desktop-1280', 'covered by the 1440 and 390 projects');
  });

  test('has no serious violations with each step open, after saving, and when empty', async ({
    page,
  }) => {
    await page.goto('/');
    for (const step of [2, 3, 4]) {
      await page.getByRole('button', { name: new RegExp(`^Step ${String(step)} of 4`) }).click();
      await expectNoSeriousViolations(page, `step ${String(step)} open`);
    }
    await page.getByRole('button', { name: 'Save my system for later' }).click();
    await expect(page.getByText(/Your system is saved/)).toBeVisible();
    await expectNoSeriousViolations(page, 'after saving');

    await page.evaluate(() => {
      localStorage.setItem(
        'bundle-builder:configuration',
        JSON.stringify({ version: 1, items: {}, activeVariant: {} }),
      );
    });
    await page.reload();
    await expect(page.getByText(/No products selected yet/)).toBeVisible();
    await expectNoSeriousViolations(page, 'empty configuration');
    await page
      .getByRole('region', { name: 'Your security system' })
      .getByRole('button', { name: 'Checkout' })
      .click();
    await expect(page.getByRole('dialog', { name: 'Your system is empty' })).toBeVisible();
    await expectNoSeriousViolations(page, 'empty checkout dialog');
  });

  test('supports a keyboard-only journey with visible focus', async ({ page }) => {
    await page.goto('/');
    await page.keyboard.press('Tab');
    expect(await activeLabel(page)).toMatch(/^Step 1 of 4/);
    const outline = await page.evaluate(() =>
      document.activeElement ? getComputedStyle(document.activeElement).outlineStyle : 'none',
    );
    expect(outline).not.toBe('none');

    // First card: "Learn More", then the variant radio group as one tab stop; arrows change
    // the colour.
    await page.keyboard.press('Tab');
    expect(await activeLabel(page)).toBe('Learn More about Wyze Cam v4');
    await page.keyboard.press('Tab');
    expect(await activeLabel(page)).toBe('White');
    await page.keyboard.press('ArrowRight');
    expect(await activeLabel(page)).toBe('Grey');
    await page.keyboard.press('Tab'); // minus is unavailable at 0 but stays focusable
    await page.keyboard.press('Tab');
    expect(await activeLabel(page)).toBe('Increase quantity of Wyze Cam v4, Grey');
    await page.keyboard.press('Enter');
    await expect(
      page.getByRole('region', { name: 'Your security system' }).getByRole('group', {
        name: 'Quantity of Wyze Cam v4, Grey',
      }),
    ).toBeVisible();

    // Decrementing to zero keeps focus on the control instead of dropping it to <body>.
    await page.keyboard.press('Shift+Tab');
    expect(await activeLabel(page)).toBe('Decrease quantity of Wyze Cam v4, Grey');
    await page.keyboard.press('Enter');
    expect(await activeLabel(page)).toBe('Decrease quantity of Wyze Cam v4, Grey');

    // Next moves focus to the following step header.
    await page.getByRole('button', { name: 'Next: Choose your plan' }).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('button', { name: /^Step 2 of 4/ })).toBeFocused();

    // Plan: plus is unavailable at the limit but focus is kept.
    await page
      .getByRole('region', { name: /^Step 2 of 4/ })
      .getByRole('button', { name: 'Decrease quantity of Cam Unlimited' })
      .focus();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    expect(await activeLabel(page)).toBe('Increase quantity of Cam Unlimited');
  });

  test('removing a review line by keyboard moves focus to the review heading', async ({ page }) => {
    await page.goto('/');
    const review = page.getByRole('region', { name: 'Your security system' });
    await review.getByRole('button', { name: 'Decrease quantity of Wyze Cam v4, White' }).focus();
    await page.keyboard.press('Enter');
    await expect(review.getByRole('group', { name: 'Quantity of Wyze Cam v4, White' })).toHaveCount(
      0,
    );
    await expect(page.getByRole('heading', { name: 'Your security system' })).toBeFocused();
  });

  test('each quantity change is announced once, by pointer or keyboard, and never on load', async ({
    page,
  }) => {
    // Record every message inserted into the page's live region.
    await page.addInitScript(() => {
      const messages: string[] = [];
      Object.assign(window, { announcements: messages });
      new MutationObserver((records) => {
        for (const record of records) {
          for (const node of record.addedNodes) {
            const region = (node.parentElement ?? node) as HTMLElement;
            if (region.closest('[data-testid="live-announcer"]') && node.textContent) {
              messages.push(node.textContent);
            }
          }
        }
      }).observe(document, { childList: true, subtree: true });
    });
    const announcements = () =>
      page.evaluate(() => (window as unknown as { announcements: string[] }).announcements);

    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect(await announcements()).toEqual([]);

    // Pointer, on a product card: the card and review steppers both update; one message.
    await page
      .getByRole('region', { name: /^Step 1 of 4/ })
      .getByRole('button', { name: 'Increase quantity of Wyze Cam Pan v3, White' })
      .click();
    await expect.poll(announcements).toEqual(['Wyze Cam Pan v3, White quantity 3']);

    // Keyboard, on a review line, removing it.
    const review = page.getByRole('region', { name: 'Your security system' });
    await review.getByRole('button', { name: 'Decrease quantity of Wyze Cam v4, White' }).focus();
    await page.keyboard.press('Enter');
    await expect
      .poll(announcements)
      .toEqual(['Wyze Cam Pan v3, White quantity 3', 'Wyze Cam v4, White removed']);
  });

  test('the plan review stepper removes and re-adds the plan by keyboard', async ({ page }) => {
    await page.goto('/');
    const review = page.getByRole('region', { name: 'Your security system' });
    const planStepper = review.getByRole('group', { name: 'Quantity of Cam Unlimited' });
    await expect(planStepper.getByRole('button', { name: /^Increase/ })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    await planStepper.getByRole('button', { name: /^Decrease/ }).focus();
    await page.keyboard.press('Enter');
    await expect(review.getByRole('region', { name: 'Plan' })).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Your security system' })).toBeFocused();
    await expect(review.getByText('Total due today: $199.88')).toBeAttached();

    await page.getByRole('button', { name: /^Step 2 of 4/ }).click();
    await page
      .getByRole('region', { name: /^Step 2 of 4/ })
      .getByRole('button', { name: 'Increase quantity of Cam Unlimited' })
      .click();
    await expect(planStepper.getByRole('status')).toHaveText('1');
    await expect(review.getByText('Total due today: $209.87')).toBeAttached();
  });

  test('Learn More opens product details with managed focus', async ({ page }) => {
    await page.goto('/');
    const learnMore = page.getByRole('button', { name: 'Learn More about Wyze Cam v4' });
    await learnMore.focus();
    await page.keyboard.press('Enter');

    const dialog = page.getByRole('dialog', { name: 'Wyze Cam v4' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Close' })).toBeFocused();
    const results = await new AxeBuilder({ page }).include('dialog[open]').analyze();
    expect(
      results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical'),
    ).toEqual([]);

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(learnMore).toBeFocused();

    // The Close button closes it too and also restores focus.
    await page.keyboard.press('Enter');
    await dialog.getByRole('button', { name: 'Close' }).click();
    await expect(dialog).toBeHidden();
    await expect(learnMore).toBeFocused();
  });

  test('the mobile checkout bar opens checkout and gets focus back', async ({ page }) => {
    test.skip(test.info().project.name !== 'mobile-390', 'the bar exists below 1024px');
    await page.goto('/');
    const bar = page.getByRole('complementary', { name: 'Order total' });
    await expect(bar.getByText('$209.87')).toBeVisible();
    await expectNoSeriousViolations(page, 'with the checkout bar');

    const checkout = bar.getByRole('button', { name: 'Checkout' });
    await checkout.focus();
    await page.keyboard.press('Enter');
    const dialog = page.getByRole('dialog', { name: 'Your order summary' });
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(checkout).toBeFocused();

    // The bar's total follows quantity changes immediately.
    await page
      .getByRole('article', { name: 'Wyze Cam Floodlight v2' })
      .getByRole('button', { name: /^Increase/ })
      .click();
    await expect(bar.getByText('$279.85')).toBeVisible();
  });
});

test.describe('touch targets and accordion motion', () => {
  test.beforeEach(() => {
    test.skip(test.info().project.name !== 'mobile-390', 'touch layout, run once');
  });

  for (const width of [320, 390]) {
    test(`${String(width)}px: steppers and colour chips have large, non-overlapping touch areas`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto('/');
      const problems = await page.evaluate(() => {
        const issues: string[] = [];
        const controls = [
          ...document.querySelectorAll<HTMLElement>(
            'button[aria-label^="Increase"], button[aria-label^="Decrease"], [role="radio"]',
          ),
        ];
        for (const control of controls) {
          control.scrollIntoView({ block: 'center' });
          const r = control.getBoundingClientRect();
          const cx = r.left + r.width / 2;
          const cy = r.top + r.height / 2;
          // Steppers: a 44×44 area around the 20px button. Chips: about 2px beyond each side
          // and 8px above (the space free of other controls).
          const points =
            control.getAttribute('role') === 'radio'
              ? [
                  [r.left - 1.5, r.top - 8],
                  [r.right + 1.5, r.top - 8],
                  [r.left - 1.5, r.bottom - 1],
                  [r.right + 1.5, r.bottom - 1],
                  [cx, cy],
                ]
              : [
                  [cx - 21, cy - 21],
                  [cx + 21, cy - 21],
                  [cx - 21, cy + 21],
                  [cx + 21, cy + 21],
                  [cx, cy],
                ];
          for (const [x = 0, y = 0] of points) {
            const hit = document.elementFromPoint(x, y)?.closest('button');
            if (hit !== control) {
              const name = control.getAttribute('aria-label') ?? control.textContent.trim();
              issues.push(`${name} @${String(Math.round(x - cx))},${String(Math.round(y - cy))}`);
            }
          }
        }
        return issues;
      });
      expect(problems).toEqual([]);
    });
  }

  test('collapsing a step animates while inert, then removes the panel', async ({ page }) => {
    await page.goto('/');
    const header = page.getByRole('button', { name: /^Step 1 of 4/ });
    const wrapper = header.locator('xpath=ancestor::section[1]/div[contains(@class,"grid")]');
    await expect(wrapper).toHaveCSS('transition-duration', '0.2s');
    await header.click();
    // During the transition the panel is hidden from assistive technology and not focusable.
    await expect(wrapper).toHaveAttribute('aria-hidden', 'true');
    await expect(wrapper).toHaveJSProperty('inert', true);
    await expect(page.getByRole('region', { name: /^Step 1 of 4/ })).toHaveCount(0);
    await expect(wrapper).toHaveCount(0);
    await expect(header).toBeFocused();
    await expect(header).toHaveAttribute('aria-expanded', 'false');
  });

  test('reduced motion: no transition and an immediate collapse', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    const header = page.getByRole('button', { name: /^Step 1 of 4/ });
    const wrapper = header.locator('xpath=ancestor::section[1]/div[contains(@class,"grid")]');
    await expect(wrapper).toHaveCSS('transition-property', 'none');
    await header.click();
    expect(await wrapper.count()).toBe(0);
  });

  test('"Next" opens the next step without a scroll jump', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Next: Choose your plan' }).click();
    const step2 = page.getByRole('button', { name: /^Step 2 of 4/ });
    await expect(step2).toBeFocused();
    // The previous step closes at once (no lingering, animating panel above the target).
    await expect(page.locator('[aria-hidden="true"].grid')).toHaveCount(0);
    // Once motion settles, the newly opened step's header sits at the top of the viewport.
    await page.waitForFunction(() => document.getAnimations().length === 0);
    await expect.poll(async () => Math.round((await step2.boundingBox())?.y ?? -1)).toBe(0);
    await expect(page.getByRole('region', { name: /^Step 2 of 4/ })).toBeVisible();
  });

  test('reduced motion: "Next" scrolls to the next step instantly', async ({ page }) => {
    test.skip(test.info().project.name !== 'mobile-390', 'needs a page taller than the viewport');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    // Measure two frames after the click: a smooth scroll would still be in progress.
    const top = await page.evaluate(async () => {
      const next = [...document.querySelectorAll('button')].find(
        (b) => b.textContent.trim() === 'Next: Choose your plan',
      );
      next?.click();
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      return document.getElementById('step-plan-header')?.getBoundingClientRect().top ?? -1;
    });
    expect(Math.round(top)).toBe(0);
  });
});
