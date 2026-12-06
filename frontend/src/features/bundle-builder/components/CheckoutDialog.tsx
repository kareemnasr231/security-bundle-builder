import { useEffect, useRef } from 'react';
import { Button } from '@/components/ui/Button';
import type { BundleConfiguration, Catalog } from '@/services/catalog/schema';
import { formatCents, formatLinePrice, formatPrice } from '../model/format';
import { lineTotals, summarizePricing } from '../model/pricing';
import { buildReviewGroups } from '../model/selection';

export interface CheckoutDialogProps {
  open: boolean;
  onClose: () => void;
  catalog: Catalog;
  configuration: BundleConfiguration;
}

const TITLE_ID = 'checkout-title';

/**
 * Lightweight checkout confirmation using the native modal `<dialog>`: focus moves
 * into the dialog, Tab is contained, Esc closes it and focus returns to the Checkout button.
 * No payment is taken and no order is placed.
 */
export function CheckoutDialog({ open, onClose, catalog, configuration }: CheckoutDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const lines = open ? buildReviewGroups(catalog, configuration).flatMap((g) => g.lines) : [];
  const summary = summarizePricing(catalog, configuration);
  const recurringLines = lines.filter((line) => line.product.pricing.type === 'recurring');

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={TITLE_ID}
      onClose={onClose}
      className="m-auto w-[min(440px,calc(100%-30px))] rounded-card bg-white p-24 text-ink backdrop:bg-ink/50"
    >
      {open && (
        <div className="flex flex-col gap-16">
          <h2 id={TITLE_ID} className="text-22 leading-none font-semibold text-heading">
            {lines.length > 0 ? 'Your order summary' : 'Your system is empty'}
          </h2>

          {lines.length === 0 ? (
            <p className="text-14 leading-[1.3] text-body">
              Add at least one product to your security system before checking out.
            </p>
          ) : (
            <>
              <ul className="flex flex-col gap-8 border-t border-divider pt-12 text-14 leading-[1.3]">
                {lines.map(({ key, product, variant, quantity }) => {
                  const interval =
                    product.pricing.type === 'recurring' ? product.pricing.interval : undefined;
                  const lineCents = lineTotals(product.pricing, quantity).totalCents;
                  return (
                    <li key={key} className="flex items-baseline justify-between gap-16">
                      <span>
                        {product.name}
                        {variant && <span className="text-muted"> · {variant.label}</span>}
                        {quantity > 1 && <span className="text-muted"> × {quantity}</span>}
                      </span>
                      <span className="whitespace-nowrap">
                        {formatLinePrice(lineCents, interval)}
                      </span>
                    </li>
                  );
                })}
                <li className="flex items-baseline justify-between gap-16">
                  <span>{catalog.shipping.label}</span>
                  <span>{formatLinePrice(summary.shippingCents)}</span>
                </li>
              </ul>

              <div className="flex flex-col gap-4 border-t border-divider pt-12">
                <p className="flex items-baseline justify-between gap-16 text-18 font-bold">
                  <span>Total due today</span>
                  <span className="text-brand">{formatCents(summary.totalCents)}</span>
                </p>
                {recurringLines.map(({ key, product }) =>
                  product.pricing.type === 'recurring' ? (
                    <p key={key} className="text-12 leading-[1.3] text-body">
                      Includes the first {product.pricing.interval} of {product.name}, then{' '}
                      {formatPrice(product.pricing.priceCents, product.pricing.interval)}.
                    </p>
                  ) : null,
                )}
                {summary.savingsCents > 0 && (
                  <p className="text-12 leading-[1.3] font-semibold text-success-text">
                    You&rsquo;re saving {formatCents(summary.savingsCents)}.
                  </p>
                )}
              </div>

              <p className="text-12 leading-[1.3] text-muted">
                This prototype doesn&rsquo;t take payment or place an order.
              </p>
            </>
          )}

          <Button variant="primary" onClick={onClose}>
            Back to my system
          </Button>
        </div>
      )}
    </dialog>
  );
}
