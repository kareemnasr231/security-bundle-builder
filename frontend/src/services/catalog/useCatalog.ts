import { useQuery } from '@tanstack/react-query';
import { loadCatalog, type CatalogLoadResult } from './fetchCatalog';

const CATALOG_QUERY_KEY = ['catalog'] as const;

async function queryCatalog(): Promise<CatalogLoadResult> {
  const result = await loadCatalog({ apiBaseUrl: import.meta.env.VITE_API_BASE_URL });
  if (result.fallbackError) {
    console.warn(
      `Catalog API unavailable (${result.fallbackError.reason}); using the bundled catalog.`,
      result.fallbackError,
    );
  }
  return result;
}

/**
 * The catalog is loaded once per session. It never becomes stale and is never refetched
 * (focus, reconnect, retries), so an active bundle configuration is never reset by a refetch.
 * Failures cannot reach the UI: `loadCatalog` always resolves, falling back to the bundled
 * catalog.
 */
export function useCatalog() {
  return useQuery({
    queryKey: CATALOG_QUERY_KEY,
    queryFn: queryCatalog,
    staleTime: Number.POSITIVE_INFINITY,
    gcTime: Number.POSITIVE_INFINITY,
    retry: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}
