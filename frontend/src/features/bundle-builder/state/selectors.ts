import { useShallow } from 'zustand/react/shallow';
import type { Catalog } from '@/services/catalog/schema';
import { summarizePricing, type PriceSummary } from '../model/pricing';
import { useBundleStore } from './useBundleStore';

/** The figures shown with the total (review summary and checkout bar). */
export type Totals = Pick<PriceSummary, 'totalCents' | 'compareAtTotalCents' | 'savingsCents'>;

/** Live totals; re-renders the caller only when one of the three figures changes. */
export function useTotals(catalog: Catalog): Totals {
  return useBundleStore(
    useShallow((state) => {
      const { totalCents, compareAtTotalCents, savingsCents } = summarizePricing(
        catalog,
        state.configuration,
      );
      return { totalCents, compareAtTotalCents, savingsCents };
    }),
  );
}
