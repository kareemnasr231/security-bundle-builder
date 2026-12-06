import { Button } from '@/components/ui/Button';
import type { Catalog } from '@/services/catalog/schema';
import { formatCents } from '../model/format';
import { useTotals } from '../state/selectors';

export interface CheckoutBarProps {
  catalog: Catalog;
  onCheckout: () => void;
}

/**
 * Fixed bottom bar below the desktop breakpoint: the live total and a Checkout button that
 * opens the same checkout dialog as the review panel. Its figures come from the same pricing
 * selector as the review summary, so the totals cannot disagree. The total is not a live
 * region: the quantity steppers already announce changes.
 */
export function CheckoutBar({ catalog, onCheckout }: CheckoutBarProps) {
  const { totalCents, compareAtTotalCents } = useTotals(catalog);

  return (
    <aside
      aria-label="Order total"
      className="fixed inset-x-0 bottom-0 z-10 border-t border-divider bg-white pb-[env(safe-area-inset-bottom,0px)] desk:hidden"
    >
      <div className="mx-auto flex h-(--checkout-bar-height) max-w-798 items-center justify-between gap-16 px-[max(15px,env(safe-area-inset-left,0px))]">
        <p className="flex min-w-0 flex-col">
          <span className="text-12 leading-16 font-medium text-body">Total due today</span>
          <span className="flex items-baseline gap-8 whitespace-nowrap">
            <span className="text-22 leading-28 font-bold tracking-[-0.03px] text-brand">
              {formatCents(totalCents)}
            </span>
            {compareAtTotalCents > totalCents && (
              <s className="text-14 leading-16 font-medium text-muted decoration-from-font">
                <span className="sr-only">Original total: </span>
                {formatCents(compareAtTotalCents)}
              </s>
            )}
          </span>
        </p>
        <div className="w-[min(180px,45%)] shrink-0">
          <Button variant="primary" onClick={onCheckout}>
            Checkout
          </Button>
        </div>
      </div>
    </aside>
  );
}
