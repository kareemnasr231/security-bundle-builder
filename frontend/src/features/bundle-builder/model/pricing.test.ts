import { describe, expect, it } from 'vitest';
import { bundledCatalog } from '@/services/catalog/bundledCatalog';
import type { BundleConfiguration } from '@/services/catalog/schema';
import { lineTotals, summarizePricing } from './pricing';

const catalog = bundledCatalog;
const withItems = (items: Record<string, number>): BundleConfiguration => ({
  ...catalog.defaultConfiguration,
  items,
});

describe('lineTotals', () => {
  it('multiplies price and compare-at by quantity', () => {
    expect(lineTotals({ type: 'one-time', priceCents: 3498, compareAtCents: 3998 }, 2)).toEqual({
      totalCents: 6996,
      compareAtTotalCents: 7996,
    });
  });

  it('uses the price as compare-at when there is none', () => {
    expect(lineTotals({ type: 'one-time', priceCents: 2999 }, 2)).toEqual({
      totalCents: 5998,
      compareAtTotalCents: 5998,
    });
  });
});

describe('summarizePricing', () => {
  it('computes the approved default totals from the canonical catalog', () => {
    const summary = summarizePricing(catalog, catalog.defaultConfiguration);
    // 2798 + 2×3498 + 2×2999 + 0 + 2×2098 one-time, 999 first plan month, free shipping.
    expect(summary.oneTime.totalCents).toBe(19988);
    expect(summary.recurring.totalCents).toBe(999);
    expect(summary.shippingCents).toBe(0);
    expect(summary.totalCents).toBe(20987);
    expect(summary.compareAtTotalCents).toBe(26079);
    expect(summary.savingsCents).toBe(5092);
  });

  it('excludes shipping compare-at from savings', () => {
    const summary = summarizePricing(catalog, withItems({ 'wyze-sense-motion-sensor': 1 }));
    expect(summary.totalCents).toBe(2999);
    expect(summary.compareAtTotalCents).toBe(2999);
    expect(summary.savingsCents).toBe(0);
  });

  it('ignores unknown keys and non-positive quantities', () => {
    const summary = summarizePricing(
      catalog,
      withItems({ 'not-a-product': 3, 'wyze-cam-v4:purple': 1, 'wyze-microsd-256gb': 0 }),
    );
    expect(summary.totalCents).toBe(0);
    expect(summary.savingsCents).toBe(0);
  });
});
