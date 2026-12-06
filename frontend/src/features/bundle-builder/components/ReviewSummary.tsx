import { Button } from '@/components/ui/Button';
import { cx } from '@/lib/cx';
import { ProductImage } from '@/components/ui/ProductImage';
import { formatCents } from '../model/format';
import type { PriceSummary } from '../model/pricing';

/** Outcome of the last explicit "Save my system for later", shown briefly after saving. */
export type SaveStatus = 'idle' | 'saved' | 'error';

const SAVE_MESSAGES: Record<SaveStatus, string> = {
  idle: '',
  saved: 'Your system is saved. It will be here when you come back.',
  error: 'We couldn’t save your system. Your browser storage may be full or turned off.',
};

export const UNSAVED_CHANGES_MESSAGE = 'You have unsaved changes.';

export interface ReviewSummaryProps {
  summary: PriceSummary;
  saveStatus: SaveStatus;
  /** True when the configuration differs from the last successfully saved one. */
  hasUnsavedChanges: boolean;
  onCheckout: () => void;
  onSaveForLater: () => void;
}

/**
 * Guarantee badge, financing tag, totals, savings message, Checkout and Save for later:
 * badge on the left; financing tag and totals stacked on the right.
 *
 * The save status line shows the result of a save for a few seconds, then "unsaved changes"
 * while the configuration differs from the saved one (nothing before the first save, or when
 * edits are reverted to the saved configuration).
 */
export function ReviewSummary({
  summary,
  saveStatus,
  hasUnsavedChanges,
  onCheckout,
  onSaveForLater,
}: ReviewSummaryProps) {
  const { totalCents, compareAtTotalCents, savingsCents } = summary;
  const showCompareAt = compareAtTotalCents > totalCents;
  const statusMessage =
    saveStatus !== 'idle'
      ? SAVE_MESSAGES[saveStatus]
      : hasUnsavedChanges
        ? UNSAVED_CHANGES_MESSAGE
        : '';

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-[78px_1fr] grid-rows-[1fr_auto_auto_1fr]">
          <ProductImage
            src="/images/brand/satisfaction-badge.png"
            alt="100% Wyze satisfaction guarantee. Try worry-free for 30 days."
            className="col-start-1 row-span-4 row-start-1 size-78 self-center"
          />

          {/* Neutral informational label: no financing terms are defined. */}
          <p className="col-start-2 row-start-2 justify-self-end rounded-tag bg-brand px-8 py-5 text-12 leading-none font-medium tracking-[-0.6px] whitespace-nowrap text-white">
            Financing available
          </p>

          <p className="col-start-2 row-start-3 mt-8 flex items-baseline justify-self-end gap-8 whitespace-nowrap">
            {showCompareAt && (
              <s className="text-18 leading-20 font-medium tracking-[0.045px] text-muted decoration-from-font">
                <span className="sr-only">Original total: </span>
                {formatCents(compareAtTotalCents)}
              </s>
            )}
            <span className="text-24 leading-32 font-bold tracking-[-0.03px] text-brand">
              <span className="sr-only">Total due today: </span>
              {formatCents(totalCents)}
            </span>
          </p>
        </div>

        <div className="flex flex-col gap-4 pt-10">
          {savingsCents > 0 && (
            <p className="text-center text-12 leading-none font-semibold tracking-[-0.056px] text-success-text">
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
          'text-center text-12 leading-16 font-medium empty:hidden',
          saveStatus === 'error'
            ? 'text-price-was'
            : saveStatus === 'saved'
              ? 'text-success-text'
              : 'text-eyebrow',
        )}
      >
        {statusMessage}
      </p>
    </div>
  );
}
