const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

/** Formats integer cents for display, e.g. 2798 → "$27.98". */
export function formatCents(cents: number): string {
  return usd.format(cents / 100);
}

const INTERVAL_SUFFIX = { month: '/mo', year: '/yr' } as const;

export type BillingInterval = keyof typeof INTERVAL_SUFFIX;

/** Formats a price with an optional recurring suffix, e.g. "$9.99/mo". */
export function formatPrice(cents: number, interval?: BillingInterval): string {
  return interval ? `${formatCents(cents)}${INTERVAL_SUFFIX[interval]}` : formatCents(cents);
}

/** A line or shipping price: "FREE" when nothing is charged. */
export function formatLinePrice(cents: number, interval?: BillingInterval): string {
  return cents === 0 ? 'FREE' : formatPrice(cents, interval);
}
