import type { BundleConfiguration, Catalog } from '@/services/catalog/schema';
import type { BundleActions } from '../actions';
import { summarizePricing } from '../model/pricing';
import { buildReviewGroups } from '../model/selection';
import { BuilderAccordion } from './BuilderAccordion';
import { CheckoutBar } from './CheckoutBar';
import { ReviewPanel } from './ReviewPanel';
import type { SaveStatus } from './ReviewSummary';

export interface BundleBuilderPageProps {
  catalog: Catalog;
  configuration: BundleConfiguration;
  actions: BundleActions;
  saveStatus?: SaveStatus;
  hasUnsavedChanges?: boolean;
}

/**
 * Page layout:
 *   < 768    mobile: heading, full-bleed accordion, full-bleed review, fixed checkout bar
 *   768–1023 tablet: same stack inside a 768px column with rounded panels
 *   ≥ 1024   desk:   builder (≤768) + sticky review (399) side by side — two-column design,
 *                    centred and capped at 1196px on wider screens
 *
 * The sticky review is limited to the viewport height (minus its 24px top offset and the page's
 * 49px bottom padding, which also bounds a sticky grid item), so it is never cut off; only a
 * review taller than that scrolls within itself, keeping every line and control reachable.
 */
export function BundleBuilderPage({
  catalog,
  configuration,
  actions,
  saveStatus = 'idle',
  hasUnsavedChanges = false,
}: BundleBuilderPageProps) {
  const groups = buildReviewGroups(catalog, configuration);
  const summary = summarizePricing(catalog, configuration);

  return (
    <>
      <main className="mx-auto flex w-full flex-col pb-(--checkout-bar-space) md:max-w-798 md:gap-34 md:px-15 md:pb-[calc(49px+var(--checkout-bar-space))] desk:grid desk:max-w-1226 desk:grid-cols-[minmax(0,768px)_399px] desk:items-start desk:justify-center desk:gap-29 desk:py-49">
        <h1 className="pt-31 pb-20 text-center text-32 leading-[1.1] font-bold tracking-[-0.064px] text-heading desk:sr-only">
          Let&rsquo;s get started!
        </h1>
        <BuilderAccordion catalog={catalog} configuration={configuration} actions={actions} />
        <div className="desk:sticky desk:top-24 desk:max-h-[calc(100dvh-73px)] desk:overflow-y-auto desk:rounded-card">
          <ReviewPanel
            groups={groups}
            shipping={catalog.shipping}
            summary={summary}
            actions={actions}
            saveStatus={saveStatus}
            hasUnsavedChanges={hasUnsavedChanges}
          />
        </div>
      </main>
      <CheckoutBar summary={summary} onCheckout={actions.checkout} />
    </>
  );
}
