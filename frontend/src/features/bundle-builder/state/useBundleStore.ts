import { useContext } from 'react';
import { useStore } from 'zustand';
import { BundleStoreContext } from './context';
import type { BundleState, BundleStore } from './store';

/** The store of the nearest <BundleStoreProvider>, for reads outside rendering (e.g. on save). */
export function useBundleStoreApi(): BundleStore {
  const store = useContext(BundleStoreContext);
  if (!store) throw new Error('useBundleStore must be used inside <BundleStoreProvider>');
  return store;
}

/**
 * Subscribes to a slice of the store. The component re-renders only when the selected value
 * changes (`Object.is`), so selectors should return primitives, stable references, or be
 * wrapped in `useShallow` when they build arrays or objects.
 */
export function useBundleStore<T>(selector: (state: BundleState) => T): T {
  return useStore(useBundleStoreApi(), selector);
}
