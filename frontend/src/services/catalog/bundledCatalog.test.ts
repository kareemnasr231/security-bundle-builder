import { describe, expect, it } from 'vitest';
import { bundledCatalog } from '@/test/catalog';
import { CatalogValidationError, loadBundledCatalog } from './bundledCatalog';
import { parseLineKey } from './lineKey';

/** Pins the bundled catalog to the products, prices and copy shown in the design. */

const product = (id: string) => {
  const found = bundledCatalog.products.find((p) => p.id === id);
  if (!found) throw new Error(`Missing product ${id}`);
  return found;
};

describe('bundled catalog', () => {
  it('maps the four steps to categories in the designed order', () => {
    expect(bundledCatalog.steps.map((s) => [s.title, s.categoryId])).toEqual([
      ['Choose your cameras', 'cameras'],
      ['Choose your plan', 'plan'],
      ['Choose your sensors', 'sensors'],
      ['Add extra protection', 'accessories'],
    ]);
  });

  it('orders review groups cameras → sensors → accessories → plan', () => {
    const ordered = [...bundledCatalog.categories].sort((a, b) => a.reviewOrder - b.reviewOrder);
    expect(ordered.map((c) => c.id)).toEqual(['cameras', 'sensors', 'accessories', 'plan']);
  });

  it('contains exactly the products present in the design', () => {
    expect(bundledCatalog.products.map((p) => p.id)).toEqual([
      'wyze-cam-v4',
      'wyze-cam-pan-v3',
      'wyze-cam-floodlight-v2',
      'wyze-duo-cam-doorbell',
      'wyze-battery-cam-pro',
      'cam-unlimited',
      'wyze-sense-motion-sensor',
      'wyze-sense-hub',
      'wyze-microsd-256gb',
    ]);
  });

  it('seeds the default configuration shown in the design', () => {
    expect(bundledCatalog.defaultConfiguration.items).toEqual({
      'wyze-cam-v4:white': 1,
      'wyze-cam-pan-v3:white': 2,
      'wyze-sense-motion-sensor': 2,
      'wyze-sense-hub': 1,
      'wyze-microsd-256gb': 2,
      'cam-unlimited': 1,
    });
  });

  it('renders "Save N%" badges that agree with the prices (rounded down)', () => {
    for (const p of bundledCatalog.products.filter((item) => item.badge)) {
      const { priceCents, compareAtCents } = p.pricing;
      expect(compareAtCents, p.id).toBeDefined();
      const percent = Math.floor((1 - priceCents / (compareAtCents ?? priceCents)) * 100);
      expect(p.badge?.label, p.id).toBe(`Save ${percent}%`);
    }
  });

  it('reproduces the Figma review line figures from unit prices', () => {
    // [line key, quantity, Figma current line total, Figma compare-at line total]
    const figmaReviewLines: [string, number, number, number | undefined][] = [
      ['wyze-cam-v4:white', 1, 2798, 3598],
      ['wyze-sense-motion-sensor', 2, 5998, undefined],
      ['wyze-sense-hub', 1, 0, 2992],
      ['wyze-microsd-256gb', 2, 4196, undefined],
      ['cam-unlimited', 1, 999, 1299],
    ];
    for (const [key, qty, total, compareTotal] of figmaReviewLines) {
      const parsed = parseLineKey(key);
      if (!parsed) throw new Error(`Invalid line key ${key}`);
      const { pricing } = product(parsed.productId);
      expect(pricing.priceCents * qty, key).toBe(total);
      expect(
        pricing.compareAtCents === undefined ? undefined : pricing.compareAtCents * qty,
        key,
      ).toBe(compareTotal);
    }
  });

  it('documents the Wyze Cam Pan v3 card-vs-review discrepancy (card price is canonical)', () => {
    // Figma card: $34.98 (was $39.98, "Save 12%"). Figma review for qty 2: $47.98 (was $57.98),
    // i.e. $23.99/$28.99 per unit — inconsistent with the card. The catalog keeps the card price.
    const { pricing } = product('wyze-cam-pan-v3');
    expect(pricing.priceCents).toBe(3498);
    expect(pricing.compareAtCents).toBe(3998);
    expect(pricing.priceCents * 2).not.toBe(4798);
  });

  it('ships free with a $5.99 compare-at price', () => {
    expect(bundledCatalog.shipping).toEqual({
      label: 'Fast Shipping',
      priceCents: 0,
      compareAtCents: 599,
    });
  });

  it('rejects invalid catalog data with a validation error instead of returning it', () => {
    expect(() => loadBundledCatalog({ schemaVersion: 1, products: 'nope' })).toThrow(
      CatalogValidationError,
    );
  });
});
