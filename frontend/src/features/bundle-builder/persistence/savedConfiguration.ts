import { z } from 'zod';
import {
  CONFIGURATION_VERSION,
  type BundleConfiguration,
  type Catalog,
} from '@/services/catalog/schema';
import { sanitizeConfiguration } from '../model/configuration';

/**
 * Explicit "Save my system for later" persistence: written only when the user asks,
 * restored on the next visit. Only `{ version, items, activeVariant }` is stored; prices are
 * always recomputed from the current catalog.
 */
export const STORAGE_KEY = 'bundle-builder:configuration';

/**
 * Structural envelope of a saved configuration. Entries are validated individually by
 * `sanitizeConfiguration`, so one stale product does not discard the whole saved system.
 */
const savedEnvelopeSchema = z.object({
  version: z.literal(CONFIGURATION_VERSION),
  items: z.record(z.string(), z.unknown()),
  activeVariant: z.record(z.string(), z.unknown()),
});

export type SaveResult = { ok: true } | { ok: false; error: unknown };

/** `localStorage` itself can throw (e.g. blocked storage), so access is guarded. */
function getStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function saveConfiguration(
  configuration: BundleConfiguration,
  storage: Storage | null = getStorage(),
): SaveResult {
  if (!storage) return { ok: false, error: new Error('Storage is unavailable') };
  const { version, items, activeVariant } = configuration;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify({ version, items, activeVariant }));
    return { ok: true };
  } catch (error) {
    // Quota exceeded, private mode, or storage disabled.
    return { ok: false, error };
  }
}

/**
 * Returns the saved configuration, sanitized against the current catalog, or `null` when
 * nothing usable is stored (missing, unreadable, corrupted, wrong shape or outdated version),
 * in which case the caller uses the catalog default. A saved empty system is returned as is.
 */
export function loadSavedConfiguration(
  catalog: Catalog,
  storage: Storage | null = getStorage(),
): BundleConfiguration | null {
  let raw: string | null;
  try {
    raw = storage?.getItem(STORAGE_KEY) ?? null;
  } catch {
    return null;
  }
  if (raw === null) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  const envelope = savedEnvelopeSchema.safeParse(parsed);
  return envelope.success ? sanitizeConfiguration(catalog, envelope.data) : null;
}
