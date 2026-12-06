import { useState } from 'react';
import { DiscountBadge } from '@/components/ui/DiscountBadge';
import { PriceDisplay } from '@/components/ui/PriceDisplay';
import { ProductImage } from '@/components/ui/ProductImage';
import { QuantityStepper } from '@/components/ui/QuantityStepper';
import { VariantSelector } from '@/components/ui/VariantSelector';
import { cx } from '@/lib/cx';
import type { Product, ProductVariant } from '@/services/catalog/schema';
import { ProductDetailsDialog } from './ProductDetailsDialog';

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
 * Product card rendered entirely from catalog data, horizontal (image left) at every width.
 * Paddings/gaps follow Figma, which differ by selection state. "Learn More" opens the
 * product's details dialog.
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
  const [detailsOpen, setDetailsOpen] = useState(false);

  return (
    <article
      aria-labelledby={titleId}
      data-selected={selected}
      className={cx(
        'flex w-full items-center overflow-hidden rounded-card bg-white p-11',
        selected ? 'gap-19 border-2 border-brand-border' : 'gap-13',
      )}
    >
      <div className="relative min-h-101 w-101 shrink-0 self-stretch overflow-hidden rounded-thumb bg-white">
        <ProductImage src={image.src} alt={image.alt} className="absolute inset-0 size-full" />
        {product.badge && (
          <DiscountBadge label={product.badge.label} className="absolute top-0 left-0" />
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-10">
        <div className="flex flex-col gap-8 tracking-card">
          <h3 id={titleId} className="text-16 leading-none font-semibold text-heading">
            {product.name}
          </h3>
          {product.description && (
            <p className="text-12 leading-[1.3] font-medium text-body">
              {product.description}
              {product.learnMore && (
                <>
                  {' '}
                  <button
                    type="button"
                    aria-haspopup="dialog"
                    aria-label={`${product.learnMore.label} about ${product.name}`}
                    className="text-link underline decoration-from-font"
                    onClick={() => {
                      setDetailsOpen(true);
                    }}
                  >
                    {product.learnMore.label}
                  </button>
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

        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
          <QuantityStepper
            appearance="card"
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
            className="ml-auto"
          />
        </div>
      </div>

      {product.learnMore && (
        <ProductDetailsDialog
          product={product}
          activeVariant={activeVariant}
          open={detailsOpen}
          onClose={() => {
            setDetailsOpen(false);
          }}
        />
      )}
    </article>
  );
}
