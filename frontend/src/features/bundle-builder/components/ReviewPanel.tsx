import { memo } from 'react';
import { useShallow } from 'zustand/react/shallow';
import type { LineKey } from '@/services/catalog/lineKey';
import type { Catalog, Product, ProductVariant } from '@/services/catalog/schema';
import type { BundleActions } from '../actions';
import { REVIEW_HEADING_ID } from '../ids';
import { groupLines, quantityOf, selectedLineKeys } from '../model/selection';
import { useTotals } from '../state/selectors';
import { useBundleStore } from '../state/useBundleStore';
import { PlanReviewLine, ReviewLine, ShippingReviewLine } from './ReviewLine';
import { REVIEW_LIST_GRID, REVIEW_ROW } from './reviewGrid';
import { ReviewSummary, type SaveStatus } from './ReviewSummary';

export interface ReviewPanelProps {
  catalog: Catalog;
  actions: BundleActions;
  saveStatus: SaveStatus;
  hasUnsavedChanges: boolean;
}

const GROUP_CLASSES = `${REVIEW_ROW} gap-y-8 border-t border-divider pt-15`;
const GROUP_LABEL_CLASSES =
  'col-span-full text-12 leading-16 font-normal tracking-group text-group-label uppercase';

/**
 * "Your security system" review. Every figure is derived from the configuration and the
 * catalog. The panel subscribes to which lines are selected and to the totals; each line
 * subscribes to its own quantity.
 *
 * On desktop viewports tall enough (`desk-sticky`), the panel is sticky and limited to the
 * viewport: the header and the summary (total, Checkout, Save) stay in view and only the list
 * of lines scrolls, when it does not fit. The 73px is the 24px sticky offset plus the page's
 * 49px bottom padding, which also bounds a sticky grid item.
 */
export function ReviewPanel({ catalog, actions, saveStatus, hasUnsavedChanges }: ReviewPanelProps) {
  const lineKeys = useBundleStore(
    useShallow((state) => selectedLineKeys(catalog, state.configuration)),
  );
  const totals = useTotals(catalog);
  const groups = groupLines(catalog, lineKeys);
  const { shipping } = catalog;

  return (
    <section
      aria-labelledby={REVIEW_HEADING_ID}
      className="flex flex-col gap-5 bg-panel pt-15 md:rounded-card desk-sticky:sticky desk-sticky:top-24 desk-sticky:max-h-[calc(100dvh-73px)]"
    >
      <p
        aria-hidden="true"
        className="shrink-0 px-15 text-10 leading-none font-medium tracking-eyebrow text-eyebrow uppercase md:text-12"
      >
        Review
      </p>

      <div className="flex min-h-0 flex-col gap-10 px-20 pt-20 pb-31 desk:pr-29">
        <header className="flex shrink-0 flex-col gap-5 tracking-card">
          <h2
            id={REVIEW_HEADING_ID}
            tabIndex={-1}
            className="text-22 leading-none font-semibold text-heading"
          >
            Your security system
          </h2>
          <p className="text-12 leading-[1.3] font-medium text-body md:text-14">
            Review your personalized protection system designed to keep what matters most safe.
          </p>
        </header>

        <div
          className={`${REVIEW_LIST_GRID} min-h-0 content-start gap-y-10 desk-sticky:overflow-y-auto desk-sticky:[scrollbar-width:thin]`}
        >
          {groups.length === 0 && (
            <p className="col-span-full border-t border-divider pt-15 text-12 leading-[1.3] font-medium text-body md:text-14">
              No products selected yet. Add products from the steps to build your system.
            </p>
          )}
          {groups.map(({ category, lines }) => (
            <section key={category.id} aria-label={category.reviewLabel} className={GROUP_CLASSES}>
              <h3 className={GROUP_LABEL_CLASSES}>
                {category.compactReviewLabel ? (
                  <>
                    <span className="md:hidden">{category.compactReviewLabel}</span>
                    <span className="hidden md:inline">{category.reviewLabel}</span>
                  </>
                ) : (
                  category.reviewLabel
                )}
              </h3>
              <ul className={`${REVIEW_ROW} gap-y-12`}>
                {lines.map((line) => (
                  <ConnectedReviewLine
                    key={line.key}
                    lineKey={line.key}
                    product={line.product}
                    variant={line.variant}
                    actions={actions}
                  />
                ))}
              </ul>
            </section>
          ))}

          <div className={GROUP_CLASSES}>
            <ShippingReviewLine
              label={shipping.label}
              priceCents={shipping.priceCents}
              compareAtCents={shipping.compareAtCents}
            />
          </div>
        </div>

        <div className="shrink-0">
          <ReviewSummary
            summary={totals}
            saveStatus={saveStatus}
            hasUnsavedChanges={hasUnsavedChanges}
            onCheckout={actions.checkout}
            onSaveForLater={actions.saveForLater}
          />
        </div>
      </div>
    </section>
  );
}

/** One review line bound to its own quantity. */
const ConnectedReviewLine = memo(function ConnectedReviewLine({
  lineKey,
  product,
  variant,
  actions,
}: {
  lineKey: LineKey;
  product: Product;
  variant: ProductVariant | undefined;
  actions: BundleActions;
}) {
  const quantity = useBundleStore((state) => quantityOf(state.configuration, lineKey));
  if (quantity === 0) return null;

  const LineComponent = product.pricing.type === 'recurring' ? PlanReviewLine : ReviewLine;
  return (
    <LineComponent
      line={{ key: lineKey, product, variant, quantity }}
      onIncrement={() => {
        actions.increment(lineKey);
      }}
      onDecrement={() => {
        actions.decrement(lineKey);
        // Removing the last unit removes the line and its focused button; move focus to the
        // panel heading instead of losing it.
        if (quantity === 1) document.getElementById(REVIEW_HEADING_ID)?.focus();
      }}
    />
  );
});
