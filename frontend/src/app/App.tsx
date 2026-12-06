import { QueryClientProvider, type QueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { BundleBuilder } from '@/features/bundle-builder/components/BundleBuilder';
import { loadSavedConfiguration } from '@/features/bundle-builder/persistence/savedConfiguration';
import { BundleStoreProvider } from '@/features/bundle-builder/state/BundleStoreProvider';
import { useCatalog } from '@/services/catalog/useCatalog';
import { createQueryClient } from './queryClient';

function CatalogGate() {
  const catalog = useCatalog();

  if (catalog.isPending) {
    return (
      <p role="status" className="p-31 text-center text-16 text-body">
        Loading your bundle builder…
      </p>
    );
  }
  if (catalog.isError) {
    return (
      <p role="alert" className="p-31 text-center text-16 text-body">
        The product catalog could not be loaded. Please refresh the page.
      </p>
    );
  }

  // The store is created once the catalog is available, from a valid saved configuration or
  // the catalog default.
  return (
    <BundleStoreProvider
      catalog={catalog.data.catalog}
      initialConfiguration={() =>
        loadSavedConfiguration(catalog.data.catalog) ?? catalog.data.catalog.defaultConfiguration
      }
    >
      <BundleBuilder catalog={catalog.data.catalog} />
    </BundleStoreProvider>
  );
}

export function App({ queryClient }: { queryClient?: QueryClient }) {
  const [client] = useState(() => queryClient ?? createQueryClient());
  return (
    <QueryClientProvider client={client}>
      <CatalogGate />
    </QueryClientProvider>
  );
}
