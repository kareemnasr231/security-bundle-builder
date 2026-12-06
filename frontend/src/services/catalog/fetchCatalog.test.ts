import { describe, expect, it, vi } from 'vitest';
import rawCatalog from '@shared/catalog.json';
import { bundledCatalog } from '@/test/catalog';
import { CatalogValidationError } from './bundledCatalog';
import { catalogUrl, loadCatalog, type CatalogFetchError } from './fetchCatalog';

const API = 'http://api.test';
const json = (body: unknown, init?: ResponseInit) =>
  new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/json' }, ...init });

describe('catalogUrl', () => {
  it('joins the base URL and the versioned endpoint', () => {
    expect(catalogUrl('http://127.0.0.1:8000')).toBe('http://127.0.0.1:8000/api/v1/catalog');
    expect(catalogUrl(' http://host/prefix/ ')).toBe('http://host/prefix/api/v1/catalog');
  });
});

describe('loadCatalog', () => {
  it('uses the bundled catalog without any request when no API is configured', async () => {
    const fetchImpl = vi.fn<typeof fetch>();
    for (const apiBaseUrl of [undefined, '', '   ']) {
      const result = await loadCatalog({ apiBaseUrl, fetchImpl });
      expect(result).toEqual({ catalog: bundledCatalog, source: 'bundled' });
    }
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('loads and validates the catalog from the API', async () => {
    const remote = structuredClone(rawCatalog);
    remote.shipping.label = 'Express Shipping';
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(json(remote));

    const result = await loadCatalog({ apiBaseUrl: API, fetchImpl });

    expect(result.source).toBe('api');
    expect(result.catalog.shipping.label).toBe('Express Shipping');
    expect(result.fallbackError).toBeUndefined();
    expect(fetchImpl).toHaveBeenCalledOnce();
    expect(fetchImpl.mock.calls[0]?.[0]).toBe(`${API}/api/v1/catalog`);
  });

  const failures: [string, CatalogFetchError['reason'], () => Promise<Response>][] = [
    ['a network failure', 'network', () => Promise.reject(new TypeError('Failed to fetch'))],
    ['an HTTP error', 'http', () => Promise.resolve(json({ detail: 'down' }, { status: 503 }))],
    ['invalid JSON', 'json', () => Promise.resolve(new Response('{"schemaVersion": 1,'))],
    [
      'a schema validation failure',
      'schema',
      () => Promise.resolve(json({ ...rawCatalog, currency: 'EUR' })),
    ],
  ];

  it.each(failures)('falls back to the bundled catalog on %s', async (_label, reason, respond) => {
    const fetchImpl = vi.fn<typeof fetch>().mockImplementation(respond);
    const result = await loadCatalog({ apiBaseUrl: API, fetchImpl });
    expect(result.source).toBe('bundled');
    expect(result.catalog).toEqual(bundledCatalog);
    expect(result.fallbackError?.reason).toBe(reason);
    expect(fetchImpl).toHaveBeenCalledOnce(); // no retries
  });

  it('falls back after the timeout when the API does not answer', async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockImplementation(
      (_url, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => {
            reject(new DOMException('The operation was aborted.', 'AbortError'));
          });
        }),
    );
    const started = Date.now();
    const result = await loadCatalog({ apiBaseUrl: API, fetchImpl, timeoutMs: 30 });
    expect(result.source).toBe('bundled');
    expect(result.fallbackError?.reason).toBe('timeout');
    expect(Date.now() - started).toBeLessThan(1000);
  });

  describe('when the bundled catalog is invalid', () => {
    const invalidBundled = () => {
      throw new CatalogValidationError();
    };

    it('rejects in standalone mode instead of using invalid data', async () => {
      await expect(loadCatalog({ loadBundled: invalidBundled })).rejects.toThrow(
        CatalogValidationError,
      );
    });

    it('rejects when the API fails too, so no catalog is available', async () => {
      const fetchImpl = vi.fn<typeof fetch>().mockRejectedValue(new TypeError('Failed to fetch'));
      await expect(
        loadCatalog({ apiBaseUrl: API, fetchImpl, loadBundled: invalidBundled }),
      ).rejects.toThrow(CatalogValidationError);
    });

    it('still uses a valid API catalog without touching the bundled one', async () => {
      const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(json(rawCatalog));
      const loadBundled = vi.fn(invalidBundled);
      const result = await loadCatalog({ apiBaseUrl: API, fetchImpl, loadBundled });
      expect(result.source).toBe('api');
      expect(loadBundled).not.toHaveBeenCalled();
    });
  });
});
