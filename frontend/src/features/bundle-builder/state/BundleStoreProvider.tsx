import { useState, type ReactNode } from 'react';
import type { BundleConfiguration, Catalog } from '@/services/catalog/schema';
import { BundleStoreContext } from './context';
import { createBundleStore } from './store';

export interface BundleStoreProviderProps {
  catalog: Catalog;
  /** Initial configuration, or a function producing it; evaluated once, on mount. */
  initialConfiguration: BundleConfiguration | (() => BundleConfiguration);
  children: ReactNode;
}

/** Creates one store per mounted provider, after the catalog is available. */
export function BundleStoreProvider({
  catalog,
  initialConfiguration,
  children,
}: BundleStoreProviderProps) {
  const [store] = useState(() =>
    createBundleStore(
      catalog,
      typeof initialConfiguration === 'function' ? initialConfiguration() : initialConfiguration,
    ),
  );
  return <BundleStoreContext value={store}>{children}</BundleStoreContext>;
}
