import { useEffect, useMemo, useState } from 'react';
import { flushSync } from 'react-dom';
import { LiveAnnouncerProvider } from '@/components/ui/LiveAnnouncer';
import type { Catalog } from '@/services/catalog/schema';
import type { BundleActions } from '../actions';
import { configurationsEqual } from '../model/configuration';
import { loadSavedConfiguration, saveConfiguration } from '../persistence/savedConfiguration';
import { useBundleStore, useBundleStoreApi } from '../state/useBundleStore';
import { BundleBuilderPage } from './BundleBuilderPage';
import { CheckoutDialog } from './CheckoutDialog';
import type { SaveStatus } from './ReviewSummary';

const SAVE_MESSAGE_MS = 6000;

/**
 * Connects the page to the configuration store and owns the transient UI state: the checkout
 * dialog, the save message and the last saved configuration, which tells whether there are
 * unsaved changes. Of the configuration it subscribes only to the derived "unsaved changes"
 * flag, so edits re-render only the components that show the changed data.
 */
export function BundleBuilder({ catalog }: { catalog: Catalog }) {
  const store = useBundleStoreApi();
  const increment = useBundleStore((state) => state.increment);
  const decrement = useBundleStore((state) => state.decrement);
  const setActiveVariant = useBundleStore((state) => state.setActiveVariant);

  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  // Last configuration known to be in storage: read once on mount, then updated only by a
  // successful save. `null` until the first save when nothing was stored.
  const [savedConfiguration, setSavedConfiguration] = useState(() =>
    loadSavedConfiguration(catalog),
  );
  const hasUnsavedChanges = useBundleStore(
    (state) =>
      savedConfiguration !== null &&
      !configurationsEqual(catalog, state.configuration, savedConfiguration),
  );

  useEffect(() => {
    if (saveStatus === 'idle') return;
    const timer = setTimeout(() => {
      setSaveStatus('idle');
    }, SAVE_MESSAGE_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [saveStatus]);

  // Stable for the component's lifetime: memoized cards and lines receive the same object.
  const actions = useMemo<BundleActions>(() => {
    // Any edit makes a previous save message stale.
    const edited = () => {
      setSaveStatus('idle');
    };
    return {
      increment: (key) => {
        increment(key);
        edited();
      },
      decrement: (key) => {
        decrement(key);
        edited();
      },
      setActiveVariant: (productId, variantId) => {
        setActiveVariant(productId, variantId);
        edited();
      },
      checkout: () => {
        setCheckoutOpen(true);
      },
      saveForLater: () => {
        const { configuration } = store.getState();
        const result = saveConfiguration(configuration).ok ? 'saved' : 'error';
        // A failed save leaves the previous saved configuration (and any unsaved changes) as is.
        if (result === 'saved') setSavedConfiguration(configuration);
        // Clear the message first so a repeated save inserts fresh text into the live region
        // (screen readers announce it again) and the hide timer restarts.
        flushSync(() => {
          setSaveStatus('idle');
        });
        setSaveStatus(result);
      },
    };
  }, [store, increment, decrement, setActiveVariant]);

  return (
    <LiveAnnouncerProvider>
      <BundleBuilderPage
        catalog={catalog}
        actions={actions}
        saveStatus={saveStatus}
        hasUnsavedChanges={hasUnsavedChanges}
      />
      <CheckoutDialog
        open={checkoutOpen}
        onClose={() => {
          setCheckoutOpen(false);
        }}
        catalog={catalog}
      />
    </LiveAnnouncerProvider>
  );
}
