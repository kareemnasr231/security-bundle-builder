import type { Catalog } from '@/services/catalog/schema';
import type { BundleActions } from '../actions';
import { BuilderAccordion } from './BuilderAccordion';
import { CheckoutBar } from './CheckoutBar';
import { ReviewPanel } from './ReviewPanel';
import type { SaveStatus } from './ReviewSummary';

export interface BundleBuilderPageProps {
  catalog: Catalog;
  actions: BundleActions;
  saveStatus?: SaveStatus;
  hasUnsavedChanges?: boolean;
}

/**
 * Page layout (must be rendered inside a <BundleStoreProvider>):
 *   < 768    mobile: heading, full-bleed accordion, full-bleed review, fixed checkout bar
 *   768–1023 tablet: same stack inside a 768px column with rounded panels
 *   ≥ 1024   desk:   builder (≤768) + review (399) side by side — two-column design,
 *                    centred and capped at 1196px on wider screens; the review is sticky on
 *                    viewports at least 640px tall (see ReviewPanel)
 */
export function BundleBuilderPage({
  catalog,
  actions,
  saveStatus = 'idle',
  hasUnsavedChanges = false,
}: BundleBuilderPageProps) {
  return (
    <>
      <main className="mx-auto flex w-full flex-col pb-(--checkout-bar-space) md:max-w-798 md:gap-34 md:px-15 md:pb-[calc(49px+var(--checkout-bar-space))] desk:grid desk:max-w-1226 desk:grid-cols-[minmax(0,768px)_399px] desk:items-start desk:justify-center desk:gap-29 desk:py-49">
        <h1 className="pt-31 pb-20 text-center text-32 leading-[1.1] font-bold tracking-[-0.064px] text-heading desk:sr-only">
          Let&rsquo;s get started!
        </h1>
        <BuilderAccordion catalog={catalog} actions={actions} />
        <ReviewPanel
          catalog={catalog}
          actions={actions}
          saveStatus={saveStatus}
          hasUnsavedChanges={hasUnsavedChanges}
        />
      </main>
      <CheckoutBar catalog={catalog} onCheckout={actions.checkout} />
    </>
  );
}
