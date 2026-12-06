import rawCatalog from '@shared/catalog.json';
import { catalogSchema, type Catalog } from './schema';

/** The bundled catalog failed validation: a build or data error, not a user-facing condition. */
export class CatalogValidationError extends Error {
  constructor(options?: ErrorOptions) {
    super('Bundled catalog failed validation', options);
    this.name = 'CatalogValidationError';
  }
}

/**
 * The canonical catalog bundled into the frontend build: the default source, and the fallback
 * when the optional API is unavailable. Validated when first needed (not at import), so an
 * invalid catalog becomes a rejected load that the app can show as an error state.
 */
export function loadBundledCatalog(raw: unknown = rawCatalog): Catalog {
  const parsed = catalogSchema.safeParse(raw);
  if (!parsed.success) throw new CatalogValidationError({ cause: parsed.error });
  return parsed.data;
}
