import { useContext } from 'react';
import { useStore } from 'zustand';
import { BundleStoreContext } from './context';
import type { BundleState } from './store';

export function useBundleStore<T>(selector: (state: BundleState) => T): T {
  const store = useContext(BundleStoreContext);
  if (!store) throw new Error('useBundleStore must be used inside <BundleStoreProvider>');
  return useStore(store, selector);
}
