import { loadBundledCatalog } from './bundledCatalog';
import { catalogSchema, type Catalog } from './schema';

/**
 * Catalog loading with the optional API. Every source is validated with the same Zod schema.
 *   - No API base URL configured: the bundled catalog, without any network request.
 *   - API configured: one request with a short timeout; any failure falls back to the bundled
 *     catalog.
 * The load rejects only when no valid catalog is available (the bundled catalog is needed and
 * invalid); the app then shows its error state.
 */

const CATALOG_ENDPOINT = '/api/v1/catalog';
const CATALOG_TIMEOUT_MS = 1500;

export type CatalogFailure = 'network' | 'timeout' | 'http' | 'json' | 'schema';

export class CatalogFetchError extends Error {
  readonly reason: CatalogFailure;

  constructor(reason: CatalogFailure, message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'CatalogFetchError';
    this.reason = reason;
  }
}

export interface FetchCatalogOptions {
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

export function catalogUrl(apiBaseUrl: string): string {
  return `${apiBaseUrl.trim().replace(/\/+$/, '')}${CATALOG_ENDPOINT}`;
}

/** Fetches and validates the catalog from the API. Throws `CatalogFetchError` on failure. */
export async function fetchCatalog(
  apiBaseUrl: string,
  { fetchImpl = fetch, timeoutMs = CATALOG_TIMEOUT_MS }: FetchCatalogOptions = {},
): Promise<Catalog> {
  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort();
  }, timeoutMs);

  try {
    let response: Response;
    let body: unknown;
    try {
      response = await fetchImpl(catalogUrl(apiBaseUrl), {
        headers: { Accept: 'application/json' },
        signal: controller.signal,
      });
      if (!response.ok) {
        throw new CatalogFetchError(
          'http',
          `Catalog request failed with HTTP ${String(response.status)}`,
        );
      }
      // The timeout also covers reading the body.
      body = await response.json();
    } catch (error) {
      if (error instanceof CatalogFetchError) throw error;
      if (controller.signal.aborted) {
        throw new CatalogFetchError(
          'timeout',
          `Catalog request timed out after ${String(timeoutMs)} ms`,
          {
            cause: error,
          },
        );
      }
      if (error instanceof SyntaxError) {
        throw new CatalogFetchError('json', 'Catalog response is not valid JSON', { cause: error });
      }
      throw new CatalogFetchError('network', 'Catalog request failed', { cause: error });
    }

    const parsed = catalogSchema.safeParse(body);
    if (!parsed.success) {
      throw new CatalogFetchError('schema', 'Catalog response failed validation', {
        cause: parsed.error,
      });
    }
    return parsed.data;
  } finally {
    clearTimeout(timer);
  }
}

export interface CatalogLoadResult {
  catalog: Catalog;
  source: 'api' | 'bundled';
  /** Why the API was not used, when it was configured but failed. */
  fallbackError?: CatalogFetchError;
}

export interface LoadCatalogOptions extends FetchCatalogOptions {
  /** API base URL (`VITE_API_BASE_URL`); empty or undefined means standalone. */
  apiBaseUrl?: string | undefined;
  /** Source of the bundled catalog (replaceable in tests); throws when invalid. */
  loadBundled?: () => Catalog;
}

export async function loadCatalog({
  apiBaseUrl,
  loadBundled = loadBundledCatalog,
  ...fetchOptions
}: LoadCatalogOptions = {}): Promise<CatalogLoadResult> {
  if (!apiBaseUrl?.trim()) return { catalog: loadBundled(), source: 'bundled' };
  try {
    return { catalog: await fetchCatalog(apiBaseUrl, fetchOptions), source: 'api' };
  } catch (error) {
    const fallbackError =
      error instanceof CatalogFetchError
        ? error
        : new CatalogFetchError('network', 'Catalog request failed', { cause: error });
    // Throws (rejecting the load) when the bundled catalog is invalid too.
    return { catalog: loadBundled(), source: 'bundled', fallbackError };
  }
}
