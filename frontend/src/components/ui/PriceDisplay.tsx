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
   * `review`: review line (muted struck compare-at, brand semibold price, "FREE" at zero).
   * Both stack vertically, and sit side by side in the full-width (`wide`) layout, wrapping
   * onto two lines when the pair does not fit (e.g. long recurring prices in narrow cards).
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
    root: 'gap-x-10 text-12 leading-16 tracking-line md:text-14 wide:text-16 wide:tracking-[0.08px]',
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
  const current =
    appearance === 'review'
      ? formatLinePrice(priceCents, interval)
      : formatPrice(priceCents, interval);

  return (
    <p
      className={cx(
        'flex flex-col items-end text-right whitespace-nowrap wide:flex-row wide:flex-wrap wide:items-baseline wide:justify-end',
        styles.root,
        className,
      )}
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
