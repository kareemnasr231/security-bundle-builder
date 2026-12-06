import { toLineKey, type LineKey } from '@/services/catalog/lineKey';
import type { BundleConfiguration, Catalog, Product } from '@/services/catalog/schema';
import { activeVariantOf, resolveLine } from './selection';

/**
 * Pure configuration updates. Invariants (enforced here, relied on everywhere else):
 *   - `items` only holds resolvable line keys with integer quantities in [1, maxQuantity];
 *     a quantity of zero removes the key.
 *   - `activeVariant` only holds existing variants and never affects `items`, so switching
 *     colour preserves every variant's quantity.
 * Updates return the same object when nothing changes, so store subscribers do not re-render.
 */

function maxQuantityOf(product: Product): number {
  return product.maxQuantity ?? Number.POSITIVE_INFINITY;
}

export function setLineQuantity(
  catalog: Catalog,
  configuration: BundleConfiguration,
  key: LineKey,
  quantity: number,
): BundleConfiguration {
  const line = resolveLine(catalog, key);
  if (!line || !Number.isFinite(quantity)) return configuration;
  const next = Math.min(Math.max(0, Math.trunc(quantity)), maxQuantityOf(line.product));
  const current = configuration.items[key] ?? 0;
  if (next === current) return configuration;

  const items =
    next === 0
      ? Object.fromEntries(Object.entries(configuration.items).filter(([k]) => k !== key))
      : { ...configuration.items, [key]: next };
  return { ...configuration, items };
}

export function changeLineQuantity(
  catalog: Catalog,
  configuration: BundleConfiguration,
  key: LineKey,
  delta: number,
): BundleConfiguration {
  return setLineQuantity(catalog, configuration, key, (configuration.items[key] ?? 0) + delta);
}

export function setActiveVariant(
  catalog: Catalog,
  configuration: BundleConfiguration,
  productId: string,
  variantId: string,
): BundleConfiguration {
  const product = catalog.products.find((p) => p.id === productId);
  if (!product?.variants?.some((v) => v.id === variantId)) return configuration;
  if (configuration.activeVariant[productId] === variantId) return configuration;
  return {
    ...configuration,
    activeVariant: { ...configuration.activeVariant, [productId]: variantId },
  };
}

/** Untrusted configuration-like input, e.g. parsed from storage. */
export interface ConfigurationInput {
  items: Record<string, unknown>;
  activeVariant: Record<string, unknown>;
}

/**
 * Rebuilds a valid configuration from untrusted input against the current catalog:
 * drops unknown products and variants and invalid quantities, clamps to `maxQuantity`, and
 * fills a missing or invalid active variant from the catalog default (or the first variant).
 * An input with no items yields a valid empty configuration.
 */
export function sanitizeConfiguration(
  catalog: Catalog,
  input: ConfigurationInput,
): BundleConfiguration {
  const items: Record<LineKey, number> = {};
  for (const [key, value] of Object.entries(input.items)) {
    const line = resolveLine(catalog, key);
    if (!line || typeof value !== 'number' || !Number.isInteger(value) || value <= 0) continue;
    items[toLineKey(line.product.id, line.variant?.id)] = Math.min(
      value,
      maxQuantityOf(line.product),
    );
  }

  const activeVariant: Record<string, string> = {};
  for (const product of catalog.products) {
    if (!product.variants) continue;
    const requested = input.activeVariant[product.id];
    const fallback = catalog.defaultConfiguration.activeVariant[product.id];
    const valid = (id: unknown): id is string =>
      typeof id === 'string' && product.variants?.some((v) => v.id === id) === true;
    const chosen = [requested, fallback, product.variants[0]?.id].find(valid);
    if (chosen) activeVariant[product.id] = chosen;
  }

  return { version: catalog.defaultConfiguration.version, items, activeVariant };
}

/**
 * True when two configurations describe the same system: the same quantity for every line and
 * the same effective colour for every product with variants (an omitted active variant means
 * the product's first variant). Used to detect unsaved changes.
 */
export function configurationsEqual(
  catalog: Catalog,
  a: BundleConfiguration,
  b: BundleConfiguration,
): boolean {
  const keys = new Set([...Object.keys(a.items), ...Object.keys(b.items)]);
  for (const key of keys) {
    if ((a.items[key] ?? 0) !== (b.items[key] ?? 0)) return false;
  }
  return catalog.products.every(
    (product) => activeVariantOf(product, a)?.id === activeVariantOf(product, b)?.id,
  );
}
