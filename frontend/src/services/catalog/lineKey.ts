/**
 * Configuration line keys identify one purchasable line: a product, or one
 * variant of a product.
 *
 * - Product without variants: `productId`
 * - Product with variants:    `productId:variantId`
 *
 * IDs are restricted to `[a-z0-9-]` by the catalog schema, so the separator
 * can never appear inside an ID. Callers should resolve keys against the
 * catalog (`resolveLineKey`) rather than splitting strings themselves.
 */
export type LineKey = string;

const LINE_KEY_SEPARATOR = ':';

export const ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function toLineKey(productId: string, variantId?: string): LineKey {
  return variantId === undefined ? productId : `${productId}${LINE_KEY_SEPARATOR}${variantId}`;
}

export interface ParsedLineKey {
  productId: string;
  variantId: string | undefined;
}

/** Splits a key into its parts. Returns `null` for structurally invalid keys. */
export function parseLineKey(key: string): ParsedLineKey | null {
  const parts = key.split(LINE_KEY_SEPARATOR);
  const [productId, variantId] = parts;
  if (parts.length > 2 || productId === undefined || !ID_PATTERN.test(productId)) return null;
  if (variantId !== undefined && !ID_PATTERN.test(variantId)) return null;
  return { productId, variantId };
}
