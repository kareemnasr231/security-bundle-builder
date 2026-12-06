import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { DiscountBadge } from '@/components/ui/DiscountBadge';
import { PriceDisplay } from '@/components/ui/PriceDisplay';
import { ProductImage } from '@/components/ui/ProductImage';
import type { Product, ProductVariant } from '@/services/catalog/schema';

export interface ProductDetailsDialogProps {
  product: Product;
  /** Variant shown on the card; its image is shown here too. */
  activeVariant: ProductVariant | undefined;
  open: boolean;
  onClose: () => void;
}

/**
 * "Learn More" details for one product. Everything shown comes from the catalog entry the
 * card renders (name, image, badge, description, price and colours); nothing is fetched or
 * invented.
 */
export function ProductDetailsDialog({
  product,
  activeVariant,
  open,
  onClose,
}: ProductDetailsDialogProps) {
  const titleId = `product-${product.id}-details-title`;
  const image = activeVariant?.image ?? product.image;
  const interval = product.pricing.type === 'recurring' ? product.pricing.interval : undefined;

  return (
    <Dialog open={open} onClose={onClose} labelledBy={titleId}>
      <div className="flex flex-col gap-16 tracking-card">
        <h2 id={titleId} className="text-22 leading-none font-semibold text-heading">
          {product.name}
        </h2>

        <div className="relative aspect-[4/3] w-full overflow-hidden rounded-thumb bg-white">
          <ProductImage
            src={image.src}
            alt={image.alt}
            className="absolute inset-0 size-full object-contain"
          />
          {product.badge && (
            <DiscountBadge label={product.badge.label} className="absolute top-0 left-0" />
          )}
        </div>

        {product.description && (
          <p className="text-14 leading-[1.3] font-medium text-body">{product.description}</p>
        )}

        <dl className="flex flex-col gap-8 border-t border-divider pt-12 text-14 leading-[1.3]">
          <div className="flex items-baseline justify-between gap-16">
            <dt className="font-medium text-heading">Price</dt>
            <dd>
              <PriceDisplay
                appearance="card"
                priceCents={product.pricing.priceCents}
                compareAtCents={product.pricing.compareAtCents}
                interval={interval}
              />
            </dd>
          </div>
          {product.variants && (
            <div className="flex items-baseline justify-between gap-16">
              <dt className="font-medium text-heading">Colours</dt>
              <dd className="text-right text-body">
                {product.variants.map((variant) => variant.label).join(', ')}
              </dd>
            </div>
          )}
          {product.maxQuantity !== undefined && (
            <div className="flex items-baseline justify-between gap-16">
              <dt className="font-medium text-heading">Limit</dt>
              <dd className="text-right text-body">
                {product.maxQuantity === 1
                  ? 'One per system'
                  : `Up to ${String(product.maxQuantity)} per system`}
              </dd>
            </div>
          )}
        </dl>

        <Button variant="primary" onClick={onClose}>
          Close
        </Button>
      </div>
    </Dialog>
  );
}
