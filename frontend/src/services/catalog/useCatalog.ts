import { useQuery } from '@tanstack/react-query';
import { loadCatalog, type CatalogLoadResult } from './fetchCatalog';

const CATALOG_QUERY_KEY = ['catalog'] as const;

async function queryCatalog(): Promise<CatalogLoadResult> {
  let result: CatalogLoadResult;
  try {
    result = await loadCatalog({ apiBaseUrl: import.meta.env.VITE_API_BASE_URL });
  } catch (error) {
    // Details stay in the console; the UI shows a generic error state.
    console.error('No valid product catalog is available.', error);
    throw error;
  }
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
 * An unavailable or invalid API falls back to the bundled catalog; the query fails only when
 * no valid catalog is available, which the app shows as its error state.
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
