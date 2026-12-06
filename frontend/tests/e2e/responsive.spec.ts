import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

/**
 * Layout per breakpoint, at the Figma reference widths and intermediate sizes:
 *   < 768 mobile · 768–1023 tablet (both stacked, with a fixed checkout bar) · ≥ 1024 two-column.
 */

type Layout = 'stacked' | 'two-column';

const VIEWPORTS: { width: number; layout: Layout }[] = [
  { width: 320, layout: 'stacked' },
  { width: 360, layout: 'stacked' },
  { width: 390, layout: 'stacked' },
  { width: 767, layout: 'stacked' },
  { width: 768, layout: 'stacked' },
  { width: 1023, layout: 'stacked' },
  { width: 1024, layout: 'two-column' },
  { width: 1280, layout: 'two-column' },
  { width: 1439, layout: 'two-column' },
  { width: 1440, layout: 'two-column' },
  { width: 1920, layout: 'two-column' },
  { width: 2560, layout: 'two-column' },
];

async function boxes(page: Page) {
  const builder = await page.getByRole('button', { name: /Step 1 of 4/ }).boundingBox();
  const review = await page.getByRole('region', { name: 'Your security system' }).boundingBox();
  if (!builder || !review) throw new Error('layout regions not rendered');
  return { builder, review };
}

/**
 * Component-level overflow: page-level scroll width cannot see content clipped or squeezed
 * inside a card (e.g. a subscription price cut off by the card's `overflow: hidden`, or
 * pushed over the quantity stepper). For each product card and review row this measures the
 * glyph boxes of every visible text run plus every icon-only button, and reports any that
 * fall outside the container or overlap one another. Elements that clip their content are
 * reported too, except image frames, which crop their photos on purpose. The content of every
 * button (e.g. a colour chip's swatch and label) must also stay inside the button itself.
 */
async function componentOverflow(page: Page) {
  return page.evaluate(() => {
    const review = 'section[aria-labelledby="review-heading"]';
    const containers = [
      ...document.querySelectorAll<HTMLElement>('article'),
      ...document.querySelectorAll<HTMLElement>(`${review} li`),
      ...document.querySelectorAll<HTMLElement>(review),
      // Fixed checkout bar (rendered below 1024px only).
      ...[...document.querySelectorAll<HTMLElement>('aside')].filter((el) => el.offsetParent),
    ];
    const problems = new Set<string>();

    for (const container of containers) {
      const name = container.getAttribute('aria-labelledby') ?? container.tagName.toLowerCase();
      const bounds = container.getBoundingClientRect();
      const boxes: { label: string; rect: DOMRect }[] = [];

      const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const text = (node as Text).data.trim();
        if (!text || node.parentElement?.closest('.sr-only')) continue;
        const range = document.createRange();
        range.selectNodeContents(node);
        // One box per line fragment, so wrapped text and inline links are measured exactly.
        for (const rect of range.getClientRects()) {
          if (rect.width > 0) boxes.push({ label: `"${text.slice(0, 30)}"`, rect });
        }
      }
      for (const button of container.querySelectorAll('button')) {
        if (!button.textContent.trim()) {
          boxes.push({
            label: `[${button.getAttribute('aria-label') ?? 'button'}]`,
            rect: button.getBoundingClientRect(),
          });
        }
      }

      for (const control of container.querySelectorAll<HTMLElement>('button')) {
        const edge = control.getBoundingClientRect();
        const parts: DOMRect[] = [...control.querySelectorAll('img')].map((img) =>
          img.getBoundingClientRect(),
        );
        const text = document.createTreeWalker(control, NodeFilter.SHOW_TEXT);
        for (let node = text.nextNode(); node; node = text.nextNode()) {
          const range = document.createRange();
          range.selectNodeContents(node);
          parts.push(...[...range.getClientRects()].filter((rect) => rect.width > 0));
        }
        if (parts.some((rect) => rect.left < edge.left - 0.5 || rect.right > edge.right + 0.5)) {
          const name = control.getAttribute('aria-label') ?? control.textContent.trim();
          problems.add(`${name}: content extends outside its button`);
        }
      }

      for (const { label, rect } of boxes) {
        if (rect.left < bounds.left - 0.5 || rect.right > bounds.right + 0.5) {
          problems.add(`${name}: ${label} extends outside its container`);
        }
      }
      boxes.forEach((first, i) => {
        for (const second of boxes.slice(i + 1)) {
          const a = first.rect;
          const b = second.rect;
          const overlapX = Math.min(a.right, b.right) - Math.max(a.left, b.left);
          const overlapY = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
          // Tight line-heights make stacked glyph boxes touch; require a substantial overlap.
          if (overlapX > 1 && overlapY > Math.min(a.height, b.height) / 2) {
            problems.add(`${name}: ${first.label} overlaps ${second.label}`);
          }
        }
      });
      for (const el of container.querySelectorAll<HTMLElement>('*')) {
        // An <img> only "clips" while a missing file shows its alt text, until ProductImage
        // swaps in an empty box.
        if (el.closest('.sr-only') || el.tagName === 'IMG' || el.querySelector(':scope > img')) {
          continue;
        }
        if (getComputedStyle(el).overflowX !== 'visible' && el.scrollWidth > el.clientWidth + 1) {
          problems.add(`${name}: <${el.tagName.toLowerCase()}> clips its content`);
        }
      }
    }
    return [...problems];
  });
}

async function horizontalOverflow(page: Page) {
  return page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
}

test.describe('responsive layout', () => {
  // Viewports are set per test, so run once rather than in every project.
  test.beforeEach(() => {
    test.skip(test.info().project.name !== 'desktop-1440', 'viewports set per test');
  });

  for (const { width, layout } of VIEWPORTS) {
    test(`${String(width)}px renders the ${layout} layout accessibly`, async ({ page }) => {
      await page.setViewportSize({ width, height: 1000 });
      await page.goto('/');

      expect(await horizontalOverflow(page), 'horizontal overflow').toBeLessThanOrEqual(0);

      const { builder, review } = await boxes(page);
      if (layout === 'two-column') {
        // Review panel sits to the right of the builder, top-aligned.
        expect(review.x).toBeGreaterThan(builder.x + builder.width);
        expect(review.width).toBeCloseTo(399, 0);
      } else {
        expect(review.y).toBeGreaterThan(builder.y);
        expect(Math.abs(review.x - builder.x)).toBeLessThanOrEqual(1);
      }

      const heading = page.getByRole('heading', { level: 1 });
      const headingBox = await heading.boundingBox();
      if (layout === 'stacked') expect(headingBox?.height ?? 0).toBeGreaterThan(1);
      else expect(headingBox?.height ?? 0).toBeLessThanOrEqual(1); // sr-only on desktop

      // The fixed checkout bar exists only in the stacked layouts.
      const bar = page.getByRole('complementary', { name: 'Order total' });
      if (layout === 'stacked') await expect(bar).toBeVisible();
      else await expect(bar).toBeHidden();

      const cards = page.getByRole('region', { name: /Step 1 of 4/ }).getByRole('article');
      await expect(cards).toHaveCount(5);

      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze();
      const blocking = results.violations.filter(
        (v) => v.impact === 'serious' || v.impact === 'critical',
      );
      expect(blocking).toEqual([]);
    });
  }

  for (const { width } of VIEWPORTS) {
    test(`${String(width)}px keeps every card and review row free of clipped content`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 1000 });
      await page.goto('/');
      for (let step = 1; step <= 4; step++) {
        // Step 1 is open on load; open each later step in turn.
        if (step > 1) {
          await page
            .getByRole('button', { name: new RegExp(`^Step ${String(step)} of 4`) })
            .click();
        }
        expect(await componentOverflow(page), `step ${String(step)}`).toEqual([]);
      }
    });
  }

  test('the two-column layout is capped and centred on ultrawide screens', async ({ page }) => {
    await page.setViewportSize({ width: 2560, height: 1440 });
    await page.goto('/');
    const { builder, review } = await boxes(page);
    const left = builder.x;
    const right = 2560 - (review.x + review.width);
    expect(review.x + review.width - left).toBeLessThanOrEqual(1196 + 1);
    expect(Math.abs(left - right)).toBeLessThanOrEqual(2);
  });

  for (const width of [1024, 1440, 1920]) {
    test(`${String(width)}px: the review stays in view while the builder scrolls`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/');
      // Scroll the page to the end of the builder.
      await page.evaluate(() => {
        window.scrollTo(0, document.documentElement.scrollHeight);
      });
      const review = page.getByRole('region', { name: 'Your security system' });
      const box = await review.boundingBox();
      if (!box) throw new Error('review not rendered');
      expect(box.y).toBeGreaterThanOrEqual(0);
      expect(box.y).toBeLessThan(900);
      await expect(review.getByRole('button', { name: 'Checkout' })).toBeInViewport();
    });
  }

  test('a review taller than the viewport scrolls within itself and every control is reachable', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 600 });
    await page.goto('/');
    // Build a long configuration: add every camera variant and every sensor and accessory.
    for (const step of [1, 3, 4]) {
      if (step > 1) {
        await page.getByRole('button', { name: new RegExp(`^Step ${String(step)} of 4`) }).click();
      }
      const panel = page.getByRole('region', { name: new RegExp(`^Step ${String(step)} of 4`) });
      for (const card of await panel.getByRole('article').all()) {
        const radios = card.getByRole('radio');
        const count = await radios.count();
        for (let i = 0; i < Math.max(count, 1); i++) {
          if (count > 0) await radios.nth(i).click();
          const plus = card.getByRole('button', { name: /^Increase/ });
          if ((await plus.getAttribute('aria-disabled')) !== 'true') await plus.click();
        }
      }
    }
    const scroller = page.getByRole('region', { name: 'Your security system' }).locator('..');
    const metrics = await scroller.evaluate((el) => ({
      scrollHeight: el.scrollHeight,
      clientHeight: el.clientHeight,
      overflowY: getComputedStyle(el).overflowY,
      bottom: el.getBoundingClientRect().bottom,
    }));
    expect(metrics.scrollHeight).toBeGreaterThan(metrics.clientHeight);
    expect(metrics.overflowY).toBe('auto');
    expect(metrics.bottom).toBeLessThanOrEqual(600);

    // Keyboard focus brings the last controls into view inside the panel.
    const save = page.getByRole('button', { name: 'Save my system for later' });
    await save.focus();
    await expect(save).toBeInViewport();
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
  });

  for (const width of [320, 390, 768, 1023]) {
    test(`${String(width)}px: the fixed checkout bar never hides content or focused controls`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 700 });
      await page.goto('/');
      const bar = page.getByRole('complementary', { name: 'Order total' });
      const barBox = await bar.boundingBox();
      if (!barBox) throw new Error('checkout bar not rendered');
      expect(barBox.y + barBox.height).toBeCloseTo(700, 0);

      // At the end of the page, the save link sits fully above the bar.
      await page.evaluate(() => {
        window.scrollTo(0, document.documentElement.scrollHeight);
      });
      const saveBox = await page
        .getByRole('button', { name: 'Save my system for later' })
        .boundingBox();
      expect((saveBox?.y ?? 0) + (saveBox?.height ?? 0)).toBeLessThanOrEqual(barBox.y);

      // Tabbing to a control near the bottom scrolls it clear of the bar.
      await page.evaluate(() => {
        window.scrollTo(0, 0);
      });
      const nextButton = page.getByRole('button', { name: 'Next: Choose your plan' });
      await nextButton.focus();
      const nextBox = await nextButton.boundingBox();
      expect((nextBox?.y ?? 0) + (nextBox?.height ?? 0)).toBeLessThanOrEqual(barBox.y);
    });
  }
});
