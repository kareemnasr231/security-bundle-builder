import type { Catalog } from '@/services/catalog/schema';
import type { BundleActions } from '../actions';
import type { PriceSummary } from '../model/pricing';
import type { ReviewGroupModel } from '../model/selection';
import { REVIEW_HEADING_ID } from './BuilderAccordion';
import { PlanReviewLine, ReviewLine, ShippingReviewLine } from './ReviewLine';
import { ReviewSummary, type SaveStatus } from './ReviewSummary';

export interface ReviewPanelProps {
  groups: ReviewGroupModel[];
  shipping: Catalog['shipping'];
  summary: PriceSummary;
  actions: BundleActions;
  saveStatus: SaveStatus;
}

const GROUP_CLASSES = 'flex flex-col gap-8 border-t border-divider pt-15';
const GROUP_LABEL_CLASSES =
  'text-12 leading-16 font-normal tracking-group text-group-label uppercase';

/**
 * "Your security system" review. Every figure comes from the configuration and the
 * catalog; nothing here is stored separately.
 */
export function ReviewPanel({ groups, shipping, summary, actions, saveStatus }: ReviewPanelProps) {
  return (
    <section
      aria-labelledby={REVIEW_HEADING_ID}
      className="flex flex-col gap-5 bg-panel pt-15 md:rounded-card"
    >
      <p
        aria-hidden="true"
        className="px-15 text-10 leading-none font-medium tracking-eyebrow text-eyebrow uppercase md:text-12 wide:hidden"
      >
        Review
      </p>

      <div className="flex flex-col gap-10 px-20 pt-20 pb-31 desk:pr-29 wide:flex-row wide:items-start wide:justify-center wide:gap-52">
        <div className="flex flex-col gap-10 wide:w-552">
          <header className="flex flex-col gap-5 tracking-card">
            <h2
              id={REVIEW_HEADING_ID}
              tabIndex={-1}
              className="text-22 leading-none font-semibold text-heading wide:text-28"
            >
              Your security system
            </h2>
            <p className="text-12 leading-[1.3] font-medium text-body md:text-14 wide:text-16">
              Review your personalized protection system designed to keep what matters most safe.
            </p>
          </header>

          <div className="flex flex-col gap-10">
            {groups.length === 0 && (
              <p className="border-t border-divider pt-15 text-12 leading-[1.3] font-medium text-body md:text-14">
                No products selected yet. Add products from the steps to build your system.
              </p>
            )}
            {groups.map(({ category, lines }) => (
              <section
                key={category.id}
                aria-label={category.reviewLabel}
                className={GROUP_CLASSES}
              >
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
                <ul className="flex flex-col gap-12">
                  {lines.map((line) =>
                    line.product.pricing.type === 'recurring' ? (
                      <PlanReviewLine key={line.key} line={line} />
                    ) : (
                      <ReviewLine
                        key={line.key}
                        line={line}
                        onIncrement={() => {
                          actions.increment(line.key);
                        }}
                        onDecrement={() => {
                          actions.decrement(line.key);
                          // Removing the last unit removes the line and its focused button;
                          // move focus to the panel heading instead of losing it.
                          if (line.quantity === 1)
                            document.getElementById(REVIEW_HEADING_ID)?.focus();
                        }}
                      />
                    ),
                  )}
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
        </div>

        <div className="wide:w-486">
          <ReviewSummary
            summary={summary}
            saveStatus={saveStatus}
            onCheckout={actions.checkout}
            onSaveForLater={actions.saveForLater}
          />
        </div>
      </div>
    </section>
  );
}
