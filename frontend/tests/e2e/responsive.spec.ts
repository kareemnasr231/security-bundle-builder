import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

/**
 * Layout per breakpoint, at the Figma reference widths and intermediate sizes:
 *   < 768 mobile · 768–1023 tablet (both stacked) · 1024–1439 two-column · ≥ 1440 full-width.
 */

type Layout = 'stacked' | 'two-column' | 'full-width';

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
  { width: 1440, layout: 'full-width' },
  { width: 1920, layout: 'full-width' },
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

      const cards = page.getByRole('region', { name: /Step 1 of 4/ }).getByRole('article');
      await expect(cards).toHaveCount(5);
      if (layout === 'full-width') {
        // Five cards on one row.
        const ys = await cards.evaluateAll((els) => els.map((el) => el.getBoundingClientRect().y));
        expect(new Set(ys.map(Math.round)).size).toBe(1);
      }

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

  test('test-only preview hook shows the two-column layout at 1440px', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1077 });
    await page.goto('/');
    await page.evaluate(() => {
      document.documentElement.dataset.layoutPreview = 'two-column';
    });
    const { builder, review } = await boxes(page);
    expect(review.x).toBeGreaterThan(builder.x + builder.width);
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
  });
});
