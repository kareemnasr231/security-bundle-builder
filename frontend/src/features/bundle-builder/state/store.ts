import { createStore, type StoreApi } from 'zustand/vanilla';
import type { LineKey } from '@/services/catalog/lineKey';
import type { BundleConfiguration, Catalog } from '@/services/catalog/schema';
import { changeLineQuantity, setActiveVariant } from '../model/configuration';

/**
 * The single source of truth for the bundle configuration. The store holds only the
 * configuration; selection state, counts, review groups and prices are always derived from
 * it with the pure functions in `model/`. Transient UI state (open step, dialog, save status)
 * stays in components.
 */
export interface BundleState {
  configuration: BundleConfiguration;
  increment: (key: LineKey) => void;
  decrement: (key: LineKey) => void;
  setActiveVariant: (productId: string, variantId: string) => void;
}

export type BundleStore = StoreApi<BundleState>;

export function createBundleStore(catalog: Catalog, initial: BundleConfiguration): BundleStore {
  return createStore<BundleState>()((set) => {
    const update = (fn: (configuration: BundleConfiguration) => BundleConfiguration) => {
      set((state) => {
        const configuration = fn(state.configuration);
        return configuration === state.configuration ? state : { configuration };
      });
    };
    return {
      configuration: initial,
      increment: (key) => {
        update((c) => changeLineQuantity(catalog, c, key, 1));
      },
      decrement: (key) => {
        update((c) => changeLineQuantity(catalog, c, key, -1));
      },
      setActiveVariant: (productId, variantId) => {
        update((c) => setActiveVariant(catalog, c, productId, variantId));
      },
    };
  });
}
