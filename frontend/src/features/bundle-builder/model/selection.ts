import { parseLineKey, toLineKey, type LineKey } from '@/services/catalog/lineKey';
import type {
  BundleConfiguration,
  Catalog,
  Category,
  Product,
  ProductVariant,
} from '@/services/catalog/schema';

/**
 * Pure, read-only derivations over a configuration. Nothing here is stored:
 * selection state, counts and review groups are always derived from `items`.
 */

export interface ResolvedLine {
  key: LineKey;
  product: Product;
  variant: ProductVariant | undefined;
}

/** Resolves a line key against the catalog; `null` for unknown products or variants. */
export function resolveLine(catalog: Catalog, key: LineKey): ResolvedLine | null {
  const parsed = parseLineKey(key);
  if (!parsed) return null;
  const product = catalog.products.find((p) => p.id === parsed.productId);
  if (!product) return null;
  if (!product.variants) {
    return parsed.variantId === undefined ? { key, product, variant: undefined } : null;
  }
  const variant = product.variants.find((v) => v.id === parsed.variantId);
  return variant ? { key, product, variant } : null;
}

/** The variant a product card currently targets (undefined for products without variants). */
export function activeVariantOf(
  product: Product,
  configuration: BundleConfiguration,
): ProductVariant | undefined {
  if (!product.variants) return undefined;
  const activeId = configuration.activeVariant[product.id];
  return product.variants.find((v) => v.id === activeId) ?? product.variants[0];
}

export function quantityOf(configuration: BundleConfiguration, key: LineKey): number {
  return configuration.items[key] ?? 0;
}

/** A product is selected when any of its variants has a positive quantity. */
export function isProductSelected(product: Product, configuration: BundleConfiguration): boolean {
  const keys = product.variants
    ? product.variants.map((v) => toLineKey(product.id, v.id))
    : [product.id];
  return keys.some((key) => quantityOf(configuration, key) > 0);
}

/** Distinct selected products in a category (not units, not variants). */
export function selectedProductCount(
  catalog: Catalog,
  configuration: BundleConfiguration,
  categoryId: string,
): number {
  return catalog.products.filter(
    (p) => p.categoryId === categoryId && isProductSelected(p, configuration),
  ).length;
}

export interface ReviewLineModel extends ResolvedLine {
  quantity: number;
}

export interface ReviewGroupModel<Line extends ResolvedLine = ReviewLineModel> {
  category: Category;
  lines: Line[];
}

/**
 * Every possible line grouped by category in review order. Within a group, lines follow
 * catalog product order, then variant order.
 */
function allLinesByCategory(catalog: Catalog): ReviewGroupModel<ResolvedLine>[] {
  const categories = [...catalog.categories].sort((a, b) => a.reviewOrder - b.reviewOrder);
  return categories.map((category) => ({
    category,
    lines: catalog.products
      .filter((product) => product.categoryId === category.id)
      .flatMap((product) =>
        (product.variants ?? [undefined]).map((variant) => ({
          key: toLineKey(product.id, variant?.id),
          product,
          variant,
        })),
      ),
  }));
}

/** Selected lines with their quantities, grouped in review order. Unknown keys are ignored. */
export function buildReviewGroups(
  catalog: Catalog,
  configuration: BundleConfiguration,
): ReviewGroupModel[] {
  return allLinesByCategory(catalog)
    .map(({ category, lines }) => ({
      category,
      lines: lines
        .map((line) => ({ ...line, quantity: quantityOf(configuration, line.key) }))
        .filter((line) => line.quantity > 0),
    }))
    .filter((group) => group.lines.length > 0);
}

/** Keys of the selected lines in review order: a stable, primitive store selection. */
export function selectedLineKeys(catalog: Catalog, configuration: BundleConfiguration): LineKey[] {
  return buildReviewGroups(catalog, configuration).flatMap((group) =>
    group.lines.map((line) => line.key),
  );
}

/** The given lines grouped in review order, without quantities (each line reads its own). */
export function groupLines(
  catalog: Catalog,
  keys: readonly LineKey[],
): ReviewGroupModel<ResolvedLine>[] {
  const selected = new Set(keys);
  return allLinesByCategory(catalog)
    .map(({ category, lines }) => ({
      category,
      lines: lines.filter((line) => selected.has(line.key)),
    }))
    .filter((group) => group.lines.length > 0);
}
