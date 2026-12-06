import { Button } from '@/components/ui/Button';
import { cx } from '@/lib/cx';
import { ProductImage } from '@/components/ui/ProductImage';
import { formatCents } from '../model/format';
import type { PriceSummary } from '../model/pricing';

/** Outcome of the last explicit "Save my system for later". */
export type SaveStatus = 'idle' | 'saved' | 'error';

const SAVE_MESSAGES: Record<SaveStatus, string> = {
  idle: '',
  saved: 'Your system is saved. It will be here when you come back.',
  error: 'We couldn’t save your system. Your browser storage may be full or turned off.',
};

export interface ReviewSummaryProps {
  summary: PriceSummary;
  saveStatus: SaveStatus;
  onCheckout: () => void;
  onSaveForLater: () => void;
}

/**
 * Guarantee badge, financing tag, totals, savings message, Checkout and Save for later.
 *
 * Narrow layouts: badge on the left; financing tag and totals stacked on the right.
 * Full-width layout: badge + "30-day hassle-free returns" copy, then tag and totals on one row.
 */
export function ReviewSummary({
  summary,
  saveStatus,
  onCheckout,
  onSaveForLater,
}: ReviewSummaryProps) {
  const { totalCents, compareAtTotalCents, savingsCents } = summary;
  const showCompareAt = compareAtTotalCents > totalCents;

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-[78px_1fr] grid-rows-[1fr_auto_auto_1fr] wide:grid-cols-[131px_1fr] wide:grid-rows-[auto_auto] wide:gap-x-25 wide:gap-y-16">
          <ProductImage
            src="/images/brand/satisfaction-badge.png"
            alt="100% Wyze satisfaction guarantee. Try worry-free for 30 days."
            className="col-start-1 row-span-4 row-start-1 size-78 self-center wide:row-span-1 wide:size-131"
          />

          <p className="hidden text-18 leading-[1.1] tracking-card text-heading wide:col-start-2 wide:row-start-1 wide:block wide:self-center">
            <span className="block font-semibold">30-day hassle-free returns</span>
            <span className="mt-[1.1em] block">
              If you&apos;re not totally in love with the product, we will refund you 100%.
            </span>
          </p>

          {/* Neutral informational label: no financing terms are defined. */}
          <p className="col-start-2 row-start-2 justify-self-end rounded-tag bg-brand px-8 py-5 text-12 leading-none font-medium tracking-[-0.6px] whitespace-nowrap text-white wide:col-span-2 wide:col-start-1 wide:row-start-2 wide:self-center wide:justify-self-start wide:p-8 wide:text-16 wide:tracking-[-0.8px]">
            Financing available
          </p>

          <p className="col-start-2 row-start-3 mt-8 flex items-baseline justify-self-end gap-8 whitespace-nowrap wide:col-span-2 wide:col-start-1 wide:row-start-2 wide:mt-0 wide:self-center">
            {showCompareAt && (
              <s className="text-18 leading-20 font-medium tracking-[0.045px] text-muted decoration-from-font wide:text-22 wide:tracking-[0.055px]">
                <span className="sr-only">Original total: </span>
                {formatCents(compareAtTotalCents)}
              </s>
            )}
            <span className="text-24 leading-32 font-bold tracking-[-0.03px] text-brand wide:text-28 wide:tracking-[-0.035px]">
              <span className="sr-only">Total due today: </span>
              {formatCents(totalCents)}
            </span>
          </p>
        </div>

        <div className="flex flex-col gap-4 pt-10">
          {savingsCents > 0 && (
            <p className="text-center text-12 leading-none font-semibold tracking-[-0.056px] text-success-text wide:text-14">
              Congrats! You&rsquo;re saving {formatCents(savingsCents)} on your security bundle!
            </p>
          )}
          <Button variant="primary" onClick={onCheckout}>
            Checkout
          </Button>
        </div>
      </div>

      <Button variant="link" className="self-center" onClick={onSaveForLater}>
        Save my system for later
      </Button>
      {/* Always mounted so screen readers announce the message when it changes. */}
      <p
        role="status"
        className={cx(
          'text-center text-12 leading-16 font-medium empty:hidden wide:text-14',
          saveStatus === 'error' ? 'text-price-was' : 'text-success-text',
        )}
      >
        {SAVE_MESSAGES[saveStatus]}
      </p>
    </div>
  );
}
