import { z } from 'zod';
import { ID_PATTERN, parseLineKey } from './lineKey';

/**
 * Runtime contract for the canonical catalog (`shared/catalog.json`).
 * The optional FastAPI backend mirrors this contract with Pydantic.
 */

const id = z.string().regex(ID_PATTERN, 'IDs must be lowercase kebab-case');
const cents = z.int().nonnegative();
const nonEmpty = z.string().trim().min(1);

const imageSchema = z.strictObject({
  src: nonEmpty,
  /** Empty string marks a purely decorative image. */
  alt: z.string(),
  /**
   * Presentation metadata: visual scale of the photo in the full-width card layout
   * (full-width design), compensating for the different padding of each exported asset.
   */
  fullWidthScale: z.number().min(0.5).max(2).optional(),
});

const variantSchema = z.strictObject({
  id,
  label: nonEmpty,
  swatch: imageSchema.optional(),
  /** Variant-specific product image; falls back to the product image. */
  image: imageSchema.optional(),
});

const oneTimePricingSchema = z.strictObject({
  type: z.literal('one-time'),
  priceCents: cents,
  compareAtCents: cents.optional(),
});

const recurringPricingSchema = z.strictObject({
  type: z.literal('recurring'),
  interval: z.enum(['month', 'year']),
  priceCents: cents,
  compareAtCents: cents.optional(),
});

const pricingSchema = z
  .discriminatedUnion('type', [oneTimePricingSchema, recurringPricingSchema])
  .refine((p) => p.compareAtCents === undefined || p.compareAtCents > p.priceCents, {
    error: 'compareAtCents must be greater than priceCents',
    path: ['compareAtCents'],
  });

const productSchema = z.strictObject({
  id,
  name: nonEmpty,
  categoryId: id,
  description: nonEmpty.optional(),
  learnMore: z.strictObject({ label: nonEmpty, href: z.url().optional() }).optional(),
  image: imageSchema,
  variants: z.array(variantSchema).min(1).optional(),
  pricing: pricingSchema,
  badge: z.strictObject({ label: nonEmpty }).optional(),
  /** Upper bound per line (e.g. 1 for a single optional subscription). Unbounded if absent. */
  maxQuantity: z.int().positive().optional(),
});

const categorySchema = z.strictObject({
  id,
  reviewLabel: nonEmpty,
  /** Review heading used in the compact (mobile) layout, when it differs. */
  compactReviewLabel: nonEmpty.optional(),
  reviewOrder: z.int().positive(),
});

const stepSchema = z.strictObject({
  id,
  title: nonEmpty,
  icon: z.enum(['camera', 'plan', 'sensor', 'protection']),
  categoryId: id,
});

export const CONFIGURATION_VERSION = 1;

const bundleConfigurationSchema = z.strictObject({
  version: z.literal(CONFIGURATION_VERSION),
  items: z.record(z.string(), z.int().positive()),
  activeVariant: z.record(id, id),
});

const shippingSchema = z.strictObject({
  label: nonEmpty,
  priceCents: cents,
  compareAtCents: cents.optional(),
});

const duplicates = (values: string[]) =>
  values.filter((value, index) => values.indexOf(value) !== index);

export const catalogSchema = z
  .strictObject({
    schemaVersion: z.literal(1),
    currency: z.literal('USD'),
    categories: z.array(categorySchema).min(1),
    steps: z.array(stepSchema).min(1),
    products: z.array(productSchema).min(1),
    shipping: shippingSchema,
    defaultConfiguration: bundleConfigurationSchema,
  })
  .superRefine((catalog, ctx) => {
    const issue = (message: string, path: (string | number)[]) => {
      ctx.addIssue({ code: 'custom', message, path });
    };

    for (const [field, values] of [
      ['categories', catalog.categories.map((c) => c.id)],
      ['steps', catalog.steps.map((s) => s.id)],
      ['products', catalog.products.map((p) => p.id)],
    ] as const) {
      for (const dup of new Set(duplicates(values))) issue(`Duplicate id "${dup}"`, [field]);
    }
    for (const dup of new Set(duplicates(catalog.categories.map((c) => String(c.reviewOrder))))) {
      issue(`Duplicate reviewOrder ${dup}`, ['categories']);
    }

    const categoryIds = new Set(catalog.categories.map((c) => c.id));
    catalog.steps.forEach((step, i) => {
      if (!categoryIds.has(step.categoryId)) {
        issue(`Unknown category "${step.categoryId}"`, ['steps', i, 'categoryId']);
      }
    });
    for (const dup of new Set(duplicates(catalog.steps.map((s) => s.categoryId)))) {
      issue(`Category "${dup}" is used by more than one step`, ['steps']);
    }

    const products = new Map(catalog.products.map((p) => [p.id, p]));
    catalog.products.forEach((product, i) => {
      if (!categoryIds.has(product.categoryId)) {
        issue(`Unknown category "${product.categoryId}"`, ['products', i, 'categoryId']);
      }
      for (const dup of new Set(duplicates(product.variants?.map((v) => v.id) ?? []))) {
        issue(`Duplicate variant id "${dup}"`, ['products', i, 'variants']);
      }
    });

    const { items, activeVariant } = catalog.defaultConfiguration;
    for (const key of Object.keys(items)) {
      const parsed = parseLineKey(key);
      const product = parsed ? products.get(parsed.productId) : undefined;
      const valid =
        product !== undefined &&
        (product.variants
          ? product.variants.some((v) => v.id === parsed?.variantId)
          : parsed?.variantId === undefined);
      if (!valid) issue(`Line key "${key}" does not match the catalog`, ['defaultConfiguration']);
      const max = product?.maxQuantity;
      if (max !== undefined && (items[key] ?? 0) > max) {
        issue(`Line key "${key}" exceeds maxQuantity ${String(max)}`, ['defaultConfiguration']);
      }
    }
    for (const [productId, variantId] of Object.entries(activeVariant)) {
      const product = products.get(productId);
      if (!product?.variants?.some((v) => v.id === variantId)) {
        issue(`Active variant "${productId}:${variantId}" does not exist`, [
          'defaultConfiguration',
          'activeVariant',
        ]);
      }
    }
    for (const product of catalog.products) {
      if (product.variants && !(product.id in activeVariant)) {
        issue(`Product "${product.id}" has variants but no default active variant`, [
          'defaultConfiguration',
          'activeVariant',
        ]);
      }
    }
  });

export type Catalog = z.infer<typeof catalogSchema>;
export type Product = Catalog['products'][number];
export type ProductVariant = NonNullable<Product['variants']>[number];
export type ProductPricing = Product['pricing'];
export type Category = Catalog['categories'][number];
export type Step = Catalog['steps'][number];
export type StepIcon = Step['icon'];
export type BundleConfiguration = z.infer<typeof bundleConfigurationSchema>;
