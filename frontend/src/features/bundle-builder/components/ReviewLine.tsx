import { PriceDisplay } from '@/components/ui/PriceDisplay';
import { ProductImage } from '@/components/ui/ProductImage';
import { QuantityStepper } from '@/components/ui/QuantityStepper';
import { lineTotals } from '../model/pricing';
import type { ReviewLineModel } from '../model/selection';

const NAME_CLASSES =
  'text-12 leading-16 font-medium tracking-line text-ink md:text-14 wide:text-18 wide:tracking-line-lg';

/**
 * Minimum price-column width (fits "$999.99", or the side-by-side pair in the full-width
 * layout) so quantity steppers line up in a column regardless of each line's price width.
 */
const REVIEW_PRICE_COLUMN = 'min-w-48 md:min-w-56 wide:min-w-120';

export interface ReviewLineProps {
  line: ReviewLineModel;
  onIncrement: () => void;
  onDecrement: () => void;
}

/** A selected product (or variant) line: thumbnail, name, variant, stepper, line price. */
export function ReviewLine({ line, onIncrement, onDecrement }: ReviewLineProps) {
  const { product, variant, quantity } = line;
  const totals = lineTotals(product.pricing, quantity);
  const itemLabel = variant ? `${product.name}, ${variant.label}` : product.name;

  return (
    <li className="flex items-center gap-16">
      <div className="flex min-w-0 flex-1 items-center gap-12">
        <span className="size-41 shrink-0 overflow-hidden rounded-thumb bg-white">
          <ProductImage src={product.image.src} alt="" className="size-full" />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className={NAME_CLASSES}>{product.name}</span>
          {variant && (
            // Variant label: required to tell variants of one product apart.
            <span className="text-10 leading-12 tracking-line text-muted md:text-12 md:leading-16">
              {variant.label}
            </span>
          )}
        </span>
        <QuantityStepper
          appearance="review"
          value={quantity}
          max={product.maxQuantity}
          itemLabel={itemLabel}
          onIncrement={onIncrement}
          onDecrement={onDecrement}
        />
      </div>
      <PriceDisplay
        appearance="review"
        priceCents={totals.totalCents}
        compareAtCents={totals.compareAtTotalCents}
        className={REVIEW_PRICE_COLUMN}
      />
    </li>
  );
}

/** Plan line: wordmark-style name and recurring price, without a stepper. */
export function PlanReviewLine({ line }: { line: ReviewLineModel }) {
  const { product, quantity } = line;
  const totals = lineTotals(product.pricing, quantity);
  const interval = product.pricing.type === 'recurring' ? product.pricing.interval : undefined;
  const [firstWord, ...rest] = product.name.split(' ');

  return (
    <li className="flex items-start justify-between gap-16">
      <span className="flex items-center gap-3">
        <ProductImage
          src={product.image.src}
          alt=""
          className="h-24 w-20 shrink-0 wide:h-31 wide:w-26"
        />
        <span className="text-14 leading-none font-bold tracking-[-0.032px] whitespace-nowrap text-black md:text-16 wide:text-20">
          {firstWord} {rest.length > 0 && <span className="text-brand">{rest.join(' ')}</span>}
        </span>
      </span>
      <PriceDisplay
        appearance="review"
        priceCents={totals.totalCents}
        compareAtCents={totals.compareAtTotalCents}
        interval={interval}
      />
    </li>
  );
}

/** Shipping row (no stepper). */
export function ShippingReviewLine({
  label,
  priceCents,
  compareAtCents,
}: {
  label: string;
  priceCents: number;
  compareAtCents: number | undefined;
}) {
  return (
    <div className="flex items-center gap-16">
      <div className="flex min-w-0 flex-1 items-center gap-12">
        <span className="flex size-41 shrink-0 items-center justify-center rounded-thumb bg-white">
          <ProductImage src="/images/icons/delivery.svg" alt="" className="size-29" />
        </span>
        <span className={NAME_CLASSES}>{label}</span>
      </div>
      <PriceDisplay
        appearance="review"
        priceCents={priceCents}
        compareAtCents={compareAtCents}
        className={REVIEW_PRICE_COLUMN}
      />
    </div>
  );
}
