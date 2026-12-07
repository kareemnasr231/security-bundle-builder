import type { BundleConfiguration, Catalog, ProductPricing } from '@/services/catalog/schema';
import { resolveLine } from './selection';

/**
 * Pure pricing functions. All amounts are integer cents.
 *
 * Totals are derived from catalog prices with the documented policy below, not copied from
 * the design, whose example totals are inconsistent with its own card prices:
 *   total          = one-time line totals + first period of recurring plans + shipping price
 *   compare-at     = one-time compare-at totals + recurring compare-at (first period)
 *                    + shipping price (shipping's own compare-at is NOT counted)
 *   savings        = compare-at − total (never negative)
 */

export interface LineTotals {
  totalCents: number;
  /** Equals `totalCents` when the product has no compare-at price. */
  compareAtTotalCents: number;
}

export function lineTotals(pricing: ProductPricing, quantity: number): LineTotals {
  return {
    totalCents: pricing.priceCents * quantity,
    compareAtTotalCents: (pricing.compareAtCents ?? pricing.priceCents) * quantity,
  };
}

export interface PriceSummary {
  oneTime: LineTotals;
  /** First billing period of recurring items. */
  recurring: LineTotals;
  shippingCents: number;
  totalCents: number;
  compareAtTotalCents: number;
  savingsCents: number;
}

export function summarizePricing(
  catalog: Catalog,
  configuration: BundleConfiguration,
): PriceSummary {
  const oneTime: LineTotals = { totalCents: 0, compareAtTotalCents: 0 };
  const recurring: LineTotals = { totalCents: 0, compareAtTotalCents: 0 };

  for (const [key, quantity] of Object.entries(configuration.items)) {
    const line = resolveLine(catalog, key);
    if (!line || quantity <= 0) continue;
    const { pricing } = line.product;
    const totals = lineTotals(pricing, quantity);
    const bucket = pricing.type === 'recurring' ? recurring : oneTime;
    bucket.totalCents += totals.totalCents;
    bucket.compareAtTotalCents += totals.compareAtTotalCents;
  }

  const shippingCents = catalog.shipping.priceCents;
  const totalCents = oneTime.totalCents + recurring.totalCents + shippingCents;
  const compareAtTotalCents =
    oneTime.compareAtTotalCents + recurring.compareAtTotalCents + shippingCents;

  return {
    oneTime,
    recurring,
    shippingCents,
    totalCents,
    compareAtTotalCents,
    savingsCents: Math.max(0, compareAtTotalCents - totalCents),
  };
}
