import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import type { Catalog } from '@/services/catalog/schema';
import type { BundleActions } from '../actions';
import { saveConfiguration } from '../persistence/savedConfiguration';
import { useBundleStore } from '../state/useBundleStore';
import { BundleBuilderPage } from './BundleBuilderPage';
import { CheckoutDialog } from './CheckoutDialog';
import type { SaveStatus } from './ReviewSummary';

const SAVE_MESSAGE_MS = 6000;

/**
 * Connects the presentational page to the configuration store and owns the transient UI
 * state: the checkout dialog and the "saved" message.
 */
export function BundleBuilder({ catalog }: { catalog: Catalog }) {
  const configuration = useBundleStore((state) => state.configuration);
  const increment = useBundleStore((state) => state.increment);
  const decrement = useBundleStore((state) => state.decrement);
  const setActiveVariant = useBundleStore((state) => state.setActiveVariant);

  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');

  useEffect(() => {
    if (saveStatus === 'idle') return;
    const timer = setTimeout(() => {
      setSaveStatus('idle');
    }, SAVE_MESSAGE_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [saveStatus]);

  // Any edit makes a previous "saved" message stale.
  const edited = () => {
    setSaveStatus('idle');
  };

  const actions: BundleActions = {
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
      const result = saveConfiguration(configuration).ok ? 'saved' : 'error';
      // Clear the message first so a repeated save inserts fresh text into the live region
      // (screen readers announce it again) and the hide timer restarts.
      flushSync(() => {
        setSaveStatus('idle');
      });
      setSaveStatus(result);
    },
  };

  return (
    <>
      <BundleBuilderPage
        catalog={catalog}
        configuration={configuration}
        actions={actions}
        saveStatus={saveStatus}
      />
      <CheckoutDialog
        open={checkoutOpen}
        onClose={() => {
          setCheckoutOpen(false);
        }}
        catalog={catalog}
        configuration={configuration}
      />
    </>
  );
}
