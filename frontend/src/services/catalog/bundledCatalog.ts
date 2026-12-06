import rawCatalog from '@shared/catalog.json';
import { catalogSchema, type Catalog } from './schema';

/**
 * The canonical catalog bundled into the frontend build. It is the default
 * source and the fallback when the optional API is unavailable.
 * Validated eagerly so that a malformed catalog fails loudly at startup.
 */
export const bundledCatalog: Catalog = catalogSchema.parse(rawCatalog);
