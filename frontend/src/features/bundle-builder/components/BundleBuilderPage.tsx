import type { BundleConfiguration, Catalog } from '@/services/catalog/schema';
import type { BundleActions } from '../actions';
import { summarizePricing } from '../model/pricing';
import { buildReviewGroups } from '../model/selection';
import { BuilderAccordion } from './BuilderAccordion';
import { ReviewPanel } from './ReviewPanel';
import type { SaveStatus } from './ReviewSummary';

export interface BundleBuilderPageProps {
  catalog: Catalog;
  configuration: BundleConfiguration;
  actions: BundleActions;
  saveStatus?: SaveStatus;
}

/**
 * Page layout:
 *   < 768      mobile: heading, full-bleed accordion, full-bleed review
 *   768–1023   tablet: same stack inside a 768px column with rounded panels
 *   1024–1439  desk:   builder (≤768) + review (399) side by side — two-column design
 *   ≥ 1440     wide:   full-width builder (1213) with the review below — full-width design
 */
export function BundleBuilderPage({
  catalog,
  configuration,
  actions,
  saveStatus = 'idle',
}: BundleBuilderPageProps) {
  const groups = buildReviewGroups(catalog, configuration);
  const summary = summarizePricing(catalog, configuration);

  return (
    <main className="mx-auto flex w-full flex-col md:max-w-798 md:gap-34 md:px-15 md:pb-49 lg:py-49 desk:grid desk:max-w-1226 desk:grid-cols-[minmax(0,768px)_399px] desk:items-start desk:justify-center desk:gap-29 wide:max-w-1213 wide:px-0">
      <h1 className="pt-31 pb-20 text-center text-32 leading-[1.1] font-bold tracking-[-0.064px] text-heading desk:sr-only wide:sr-only">
        Let&rsquo;s get started!
      </h1>
      <BuilderAccordion catalog={catalog} configuration={configuration} actions={actions} />
      <ReviewPanel
        groups={groups}
        shipping={catalog.shipping}
        summary={summary}
        actions={actions}
        saveStatus={saveStatus}
      />
    </main>
  );
}
