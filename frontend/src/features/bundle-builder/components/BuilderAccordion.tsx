import { useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import type { BundleConfiguration, Catalog } from '@/services/catalog/schema';
import type { BundleActions } from '../actions';
import {
  activeVariantOf,
  cardLineKey,
  isProductSelected,
  quantityOf,
  selectedProductCount,
} from '../model/selection';
import { AccordionStep } from './AccordionStep';
import { ProductCard } from './ProductCard';

export const REVIEW_HEADING_ID = 'review-heading';

export interface BuilderAccordionProps {
  catalog: Catalog;
  configuration: BundleConfiguration;
  actions: BundleActions;
}

/**
 * Four-step accordion. Step 1 is open on load; at most one step is open, and the open
 * step can be collapsed. Which step is open is transient UI state.
 */
export function BuilderAccordion({ catalog, configuration, actions }: BuilderAccordionProps) {
  const { steps } = catalog;
  const [openStepId, setOpenStepId] = useState<string | null>(steps[0]?.id ?? null);
  const headerRefs = useRef(new Map<string, HTMLButtonElement>());

  const goToStep = (stepId: string) => {
    setOpenStepId(stepId);
    // Move focus to the newly opened step's header so keyboard and screen-reader users
    // continue from the right place.
    requestAnimationFrame(() => {
      const header = headerRefs.current.get(stepId);
      header?.focus({ preventScroll: true });
      header?.scrollIntoView({ block: 'start', behavior: 'smooth' });
    });
  };

  const goToReview = () => {
    const heading = document.getElementById(REVIEW_HEADING_ID);
    heading?.focus({ preventScroll: true });
    heading?.scrollIntoView({ block: 'start', behavior: 'smooth' });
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
            selectedCount={selectedProductCount(catalog, configuration, step.categoryId)}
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
              {products.map((product) => {
                const key = cardLineKey(product, configuration);
                return (
                  <li
                    key={product.id}
                    className="flex w-full @min-[700px]:w-[calc(50%-7.5px)] wide:w-[calc((100%-60px)/5)]"
                  >
                    <ProductCard
                      product={product}
                      activeVariant={activeVariantOf(product, configuration)}
                      quantity={quantityOf(configuration, key)}
                      selected={isProductSelected(product, configuration)}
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
                  </li>
                );
              })}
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
