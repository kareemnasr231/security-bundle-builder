import type { LineKey } from '@/services/catalog/lineKey';

/**
 * User intents raised by the builder UI. Components only report intent; the owner of the
 * configuration (the Zustand store) decides what happens.
 */
export interface BundleActions {
  increment: (key: LineKey) => void;
  decrement: (key: LineKey) => void;
  setActiveVariant: (productId: string, variantId: string) => void;
  checkout: () => void;
  saveForLater: () => void;
}
