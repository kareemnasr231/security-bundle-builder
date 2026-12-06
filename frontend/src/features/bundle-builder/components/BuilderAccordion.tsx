import { memo, useRef, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { Button } from '@/components/ui/Button';
import { scrollBehavior } from '@/lib/motion';
import { toLineKey } from '@/services/catalog/lineKey';
import type { Catalog, Product } from '@/services/catalog/schema';
import type { BundleActions } from '../actions';
import { REVIEW_HEADING_ID } from '../ids';
import {
  activeVariantOf,
  isProductSelected,
  quantityOf,
  selectedProductCount,
} from '../model/selection';
import { useBundleStore } from '../state/useBundleStore';
import { AccordionStep } from './AccordionStep';
import { ProductCard } from './ProductCard';

export interface BuilderAccordionProps {
  catalog: Catalog;
  actions: BundleActions;
}

/**
 * Four-step accordion. Step 1 is open on load; at most one step is open, and the open
 * step can be collapsed. Which step is open is transient UI state.
 *
 * The accordion subscribes only to the per-step "N selected" counts; each product card
 * subscribes to its own quantity and colour, so a change re-renders just the affected card.
 */
export function BuilderAccordion({ catalog, actions }: BuilderAccordionProps) {
  const { steps } = catalog;
  const [openStepId, setOpenStepId] = useState<string | null>(steps[0]?.id ?? null);
  const headerRefs = useRef(new Map<string, HTMLButtonElement>());
  const selectedCounts = useBundleStore(
    useShallow((state) =>
      steps.map((step) => selectedProductCount(catalog, state.configuration, step.categoryId)),
    ),
  );

  const goToStep = (stepId: string) => {
    setOpenStepId(stepId);
    // Move focus to the newly opened step's header so keyboard and screen-reader users
    // continue from the right place.
    requestAnimationFrame(() => {
      const header = headerRefs.current.get(stepId);
      header?.focus({ preventScroll: true });
      header?.scrollIntoView({ block: 'start', behavior: scrollBehavior() });
    });
  };

  const goToReview = () => {
    const heading = document.getElementById(REVIEW_HEADING_ID);
    heading?.focus({ preventScroll: true });
    heading?.scrollIntoView({ block: 'start', behavior: scrollBehavior() });
  };

  return (
    <div className="flex flex-col md:gap-13">
      {steps.map((step, index) => {
        const nextStep = steps[index + 1];
        const products = catalog.products.filter((p) => p.categoryId === step.categoryId);
        const expanded = openStepId === step.id;

        return (
          <AccordionStep
            key={step.id}
            step={step}
            stepNumber={index + 1}
            totalSteps={steps.length}
            expanded={expanded}
            selectedCount={selectedCounts[index] ?? 0}
            animateCollapse={openStepId === null}
            onToggle={() => {
              setOpenStepId(expanded ? null : step.id);
            }}
            headerRef={(element) => {
              if (element) headerRefs.current.set(step.id, element);
              else headerRefs.current.delete(step.id);
            }}
          >
            <ul className="@container flex w-full flex-wrap justify-center gap-15">
              {products.map((product) => (
                <li key={product.id} className="flex w-full @min-[700px]:w-[calc(50%-7.5px)]">
                  <ConnectedProductCard product={product} actions={actions} />
                </li>
              ))}
            </ul>
            <Button
              variant="outline"
              onClick={() => {
                if (nextStep) goToStep(nextStep.id);
                else goToReview();
              }}
            >
              {nextStep ? `Next: ${nextStep.title}` : 'Next: Review'}
            </Button>
          </AccordionStep>
        );
      })}
    </div>
  );
}

/** A product card bound to its own slice of the configuration. */
const ConnectedProductCard = memo(function ConnectedProductCard({
  product,
  actions,
}: {
  product: Product;
  actions: BundleActions;
}) {
  const activeVariantId = useBundleStore(
    (state) => activeVariantOf(product, state.configuration)?.id,
  );
  const key = toLineKey(product.id, activeVariantId);
  const quantity = useBundleStore((state) => quantityOf(state.configuration, key));
  const selected = useBundleStore((state) => isProductSelected(product, state.configuration));

  return (
    <ProductCard
      product={product}
      activeVariant={product.variants?.find((variant) => variant.id === activeVariantId)}
      quantity={quantity}
      selected={selected}
      onIncrement={() => {
        actions.increment(key);
      }}
      onDecrement={() => {
        actions.decrement(key);
      }}
      onVariantChange={(variantId) => {
        actions.setActiveVariant(product.id, variantId);
      }}
    />
  );
});
