import { describe, expect, it } from 'vitest';
import { bundledCatalog } from '@/services/catalog/bundledCatalog';
import type { BundleConfiguration, Product } from '@/services/catalog/schema';
import {
  activeVariantOf,
  buildReviewGroups,
  cardLineKey,
  isProductSelected,
  resolveLine,
  selectedProductCount,
} from './selection';

const catalog = bundledCatalog;
const config = catalog.defaultConfiguration;
const product = (id: string): Product => {
  const found = catalog.products.find((p) => p.id === id);
  if (!found) throw new Error(`missing product ${id}`);
  return found;
};

describe('resolveLine', () => {
  it('resolves products and variants', () => {
    expect(resolveLine(catalog, 'wyze-cam-v4:grey')?.variant?.label).toBe('Grey');
    expect(resolveLine(catalog, 'wyze-sense-hub')?.product.id).toBe('wyze-sense-hub');
  });

  it('rejects unknown products, unknown variants and mismatched key shapes', () => {
    expect(resolveLine(catalog, 'nope')).toBeNull();
    expect(resolveLine(catalog, 'wyze-cam-v4:purple')).toBeNull();
    expect(resolveLine(catalog, 'wyze-cam-v4')).toBeNull();
    expect(resolveLine(catalog, 'wyze-sense-hub:white')).toBeNull();
  });
});

describe('card targeting', () => {
  it('targets the active variant, falling back to the first variant', () => {
    expect(cardLineKey(product('wyze-cam-v4'), config)).toBe('wyze-cam-v4:white');
    const noActive: BundleConfiguration = { ...config, activeVariant: {} };
    expect(activeVariantOf(product('wyze-cam-pan-v3'), noActive)?.id).toBe('white');
    expect(cardLineKey(product('wyze-sense-hub'), config)).toBe('wyze-sense-hub');
  });
});

describe('selection counts', () => {
  it('treats a product as selected when any variant has quantity', () => {
    const blackOnly: BundleConfiguration = { ...config, items: { 'wyze-cam-v4:black': 1 } };
    expect(isProductSelected(product('wyze-cam-v4'), blackOnly)).toBe(true);
    expect(isProductSelected(product('wyze-cam-floodlight-v2'), config)).toBe(false);
  });

  it('counts distinct selected products per category', () => {
    expect(selectedProductCount(catalog, config, 'cameras')).toBe(2);
    expect(selectedProductCount(catalog, config, 'sensors')).toBe(2);
    expect(selectedProductCount(catalog, config, 'accessories')).toBe(1);
    expect(selectedProductCount(catalog, config, 'plan')).toBe(1);
  });
});

describe('buildReviewGroups', () => {
  it('groups selected lines by review order with catalog then variant ordering', () => {
    const groups = buildReviewGroups(catalog, {
      ...config,
      items: {
        'cam-unlimited': 1,
        'wyze-cam-v4:black': 1,
        'wyze-microsd-256gb': 2,
        'wyze-cam-v4:white': 3,
        'wyze-sense-hub': 0,
      },
    });
    expect(groups.map((g) => g.category.id)).toEqual(['cameras', 'accessories', 'plan']);
    expect(groups[0]?.lines.map((l) => [l.key, l.quantity])).toEqual([
      ['wyze-cam-v4:white', 3],
      ['wyze-cam-v4:black', 1],
    ]);
  });
});
