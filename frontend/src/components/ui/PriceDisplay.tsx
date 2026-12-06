import {
  formatLinePrice,
  formatPrice,
  type BillingInterval,
} from '@/features/bundle-builder/model/format';
import { cx } from '@/lib/cx';

export interface PriceDisplayProps {
  priceCents: number;
  compareAtCents?: number | undefined;
  interval?: BillingInterval | undefined;
  /**
   * `card`: product card (regular 16px, red struck compare-at, grey price).
   * `review`: review line (muted struck compare-at, brand semibold price).
   * Both stack the compare-at price above the current price, and both show "FREE" when the
   * current price is zero.
   */
  appearance: 'card' | 'review';
  className?: string;
}

const APPEARANCE = {
  card: {
    root: 'gap-x-4 gap-y-3 text-16 leading-none tracking-card',
    compareAt: 'text-price-was',
    current: 'text-price',
  },
  review: {
    root: 'gap-x-10 text-12 leading-16 tracking-line md:text-14',
    compareAt: 'font-medium text-muted',
    current: 'font-semibold text-brand',
  },
} as const;

/** Current price with an optional struck-through compare-at price. */
export function PriceDisplay({
  priceCents,
  compareAtCents,
  interval,
  appearance,
  className,
}: PriceDisplayProps) {
  const styles = APPEARANCE[appearance];
  const hasCompareAt = compareAtCents !== undefined && compareAtCents > priceCents;
  const current = formatLinePrice(priceCents, interval);

  return (
    <p
      className={cx('flex flex-col items-end text-right whitespace-nowrap', styles.root, className)}
    >
      {hasCompareAt && (
        <s className={cx('decoration-from-font', styles.compareAt)}>
          <span className="sr-only">Original price: </span>
          {formatPrice(compareAtCents, interval)}
        </s>
      )}
      <span className={styles.current}>
        {hasCompareAt && <span className="sr-only">Current price: </span>}
        {current}
      </span>
    </p>
  );
}
