import rawCatalog from '@shared/catalog.json';
import { describe, expect, it } from 'vitest';
import { catalogSchema } from './schema';

type RawCatalog = typeof rawCatalog;
type RawProduct = RawCatalog['products'][number];

/** Deep-clones the canonical catalog and applies a mutation for negative tests. */
function mutated(mutate: (catalog: RawCatalog) => void): unknown {
  const copy = structuredClone(rawCatalog);
  mutate(copy);
  return copy;
}

function productById(catalog: RawCatalog, id: string): RawProduct {
  const product = catalog.products.find((p) => p.id === id);
  if (!product) throw new Error(`Fixture is missing product ${id}`);
  return product;
}

function issues(input: unknown): string[] {
  const result = catalogSchema.safeParse(input);
  return result.success ? [] : result.error.issues.map((i) => i.message);
}

describe('catalogSchema', () => {
  it('accepts the canonical catalog', () => {
    expect(issues(rawCatalog)).toEqual([]);
  });

  it('rejects duplicate product ids', () => {
    const input = mutated((c) => {
      c.products.push(structuredClone(productById(c, 'wyze-cam-v4')));
    });
    expect(issues(input)).toContain('Duplicate id "wyze-cam-v4"');
  });

  it('rejects products that reference an unknown category', () => {
    const input = mutated((c) => {
      productById(c, 'wyze-cam-v4').categoryId = 'doorbells';
    });
    expect(issues(input)).toContain('Unknown category "doorbells"');
  });

  it('rejects a compare-at price that is not higher than the price', () => {
    const input = mutated((c) => {
      const { pricing } = productById(c, 'wyze-cam-v4');
      pricing.compareAtCents = pricing.priceCents;
    });
    expect(issues(input)).toContain('compareAtCents must be greater than priceCents');
  });

  it('rejects fractional or negative cents', () => {
    const fractional = mutated((c) => {
      productById(c, 'wyze-cam-v4').pricing.priceCents = 27.98;
    });
    const negative = mutated((c) => {
      c.shipping.compareAtCents = -1;
    });
    expect(issues(fractional)).not.toEqual([]);
    expect(issues(negative)).not.toEqual([]);
  });

  it('rejects recurring pricing without an interval', () => {
    const input = mutated((c) => {
      delete (productById(c, 'cam-unlimited').pricing as { interval?: string }).interval;
    });
    expect(issues(input)).not.toEqual([]);
  });

  it('rejects default items that do not resolve to a product/variant', () => {
    const withItem = (key: string) =>
      mutated((c) => {
        (c.defaultConfiguration.items as Record<string, number>)[key] = 1;
      });
    expect(issues(withItem('wyze-cam-v4:purple'))).toContain(
      'Line key "wyze-cam-v4:purple" does not match the catalog',
    );
    expect(issues(withItem('wyze-sense-hub:white'))).toContain(
      'Line key "wyze-sense-hub:white" does not match the catalog',
    );
    expect(issues(withItem('wyze-cam-v4'))).toContain(
      'Line key "wyze-cam-v4" does not match the catalog',
    );
  });

  it('rejects zero or fractional default quantities', () => {
    const withHubQuantity = (qty: number) =>
      mutated((c) => {
        c.defaultConfiguration.items['wyze-sense-hub'] = qty;
      });
    expect(issues(withHubQuantity(0))).not.toEqual([]);
    expect(issues(withHubQuantity(1.5))).not.toEqual([]);
  });

  it('requires a default active variant for every variant product', () => {
    const input = mutated((c) => {
      const activeVariant: Record<string, string> = c.defaultConfiguration.activeVariant;
      delete activeVariant['wyze-battery-cam-pro'];
    });
    expect(issues(input)).toContain(
      'Product "wyze-battery-cam-pro" has variants but no default active variant',
    );
  });

  it('rejects unknown properties (strict contract)', () => {
    const input = mutated((c) => {
      Object.assign(productById(c, 'wyze-cam-v4'), { inStock: true });
    });
    expect(issues(input)).not.toEqual([]);
  });
});
