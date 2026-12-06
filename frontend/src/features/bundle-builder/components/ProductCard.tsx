import type { CSSProperties } from 'react';
import { DiscountBadge } from '@/components/ui/DiscountBadge';
import { PriceDisplay } from '@/components/ui/PriceDisplay';
import { ProductImage } from '@/components/ui/ProductImage';
import { QuantityStepper } from '@/components/ui/QuantityStepper';
import { VariantSelector } from '@/components/ui/VariantSelector';
import { cx } from '@/lib/cx';
import type { Product, ProductVariant } from '@/services/catalog/schema';

export interface ProductCardProps {
  product: Product;
  /** Variant the stepper edits; undefined for products without variants. */
  activeVariant: ProductVariant | undefined;
  /** Quantity of the active variant (or of the product). */
  quantity: number;
  /** True when any variant of the product has a positive quantity. */
  selected: boolean;
  onIncrement: () => void;
  onDecrement: () => void;
  onVariantChange: (variantId: string) => void;
}

/**
 * Product card rendered entirely from catalog data.
 * Horizontal (image left) in the mobile, tablet and two-column layouts; vertical in the
 * full-width layout. Paddings/gaps follow Figma, which differ by selection state.
 */
export function ProductCard({
  product,
  activeVariant,
  quantity,
  selected,
  onIncrement,
  onDecrement,
  onVariantChange,
}: ProductCardProps) {
  const titleId = `product-${product.id}-title`;
  const image = activeVariant?.image ?? product.image;
  const itemLabel = activeVariant ? `${product.name}, ${activeVariant.label}` : product.name;

  return (
    <article
      aria-labelledby={titleId}
      data-selected={selected}
      className={cx(
        'flex w-full items-center overflow-hidden rounded-card bg-white p-11',
        // Full-width layout: every card shares the selected geometry (2px border, 15px
        // vertical padding, 19px gap) so titles align across the row and selecting a card
        // does not shift its content. Figma centres each card's content instead.
        'wide:flex-col wide:items-stretch wide:gap-19 wide:border-2 wide:py-15',
        selected ? 'gap-19 border-2 border-brand-border' : 'gap-13 wide:border-transparent',
      )}
    >
      <div className="relative min-h-101 w-101 shrink-0 self-stretch overflow-hidden rounded-thumb bg-white wide:aspect-[214/140] wide:min-h-0 wide:w-full wide:self-auto">
        <ProductImage
          src={image.src}
          alt={image.alt}
          className="absolute inset-0 size-full wide:origin-bottom wide:scale-(--image-scale) wide:object-bottom"
          style={{ '--image-scale': image.fullWidthScale ?? 1 } as CSSProperties}
        />
        {product.badge && (
          <DiscountBadge label={product.badge.label} className="absolute top-0 left-0" />
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-10">
        <div className="flex flex-col gap-8 tracking-card">
          <h3 id={titleId} className="text-16 leading-none font-semibold text-heading wide:text-18">
            {product.name}
          </h3>
          {product.description && (
            <p className="text-12 leading-[1.3] font-medium text-body wide:text-14">
              {product.description}
              {product.learnMore && (
                <>
                  {' '}
                  {/* Non-interactive until a real destination exists. */}
                  <span className="text-link underline decoration-from-font">
                    {product.learnMore.label}
                  </span>
                </>
              )}
            </p>
          )}
        </div>

        {product.variants && activeVariant && (
          <VariantSelector
            label={`${product.name} colour`}
            options={product.variants}
            value={activeVariant.id}
            onChange={onVariantChange}
          />
        )}

        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4 wide:mt-auto wide:items-center wide:gap-x-4">
          <QuantityStepper
            appearance="card"
            // Trims the 80px Figma box to its content in narrow full-width cards so the
            // price pair keeps to one line.
            className="wide:w-72"
            value={quantity}
            max={product.maxQuantity}
            itemLabel={itemLabel}
            onIncrement={onIncrement}
            onDecrement={onDecrement}
          />
          <PriceDisplay
            appearance="card"
            priceCents={product.pricing.priceCents}
            compareAtCents={product.pricing.compareAtCents}
            interval={product.pricing.type === 'recurring' ? product.pricing.interval : undefined}
            className="ml-auto wide:min-w-0 wide:flex-1"
          />
        </div>
      </div>
    </article>
  );
}
