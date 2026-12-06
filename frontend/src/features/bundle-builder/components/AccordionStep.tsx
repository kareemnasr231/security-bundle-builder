import { useEffect, useState, type ReactNode, type Ref } from 'react';
import { CaretGlyph } from '@/components/ui/icons';
import { cx } from '@/lib/cx';
import type { Step } from '@/services/catalog/schema';
import { StepIcon } from './StepIcon';

export interface AccordionStepProps {
  step: Step;
  stepNumber: number;
  totalSteps: number;
  expanded: boolean;
  /** Distinct selected products in this step's category. */
  selectedCount: number;
  /** True when this step collapses without another step opening (its own header was clicked). */
  animateCollapse: boolean;
  onToggle: () => void;
  headerRef?: Ref<HTMLButtonElement>;
  children: ReactNode;
}

/** Matches the panel's `duration-200` transition. */
const TRANSITION_MS = 200;

function prefersReducedMotion(): boolean {
  return (
    typeof window.matchMedia !== 'function' ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/**
 * One accordion step following the WAI-ARIA accordion pattern: a heading containing a
 * button that controls a region. The "STEP X OF 4" eyebrow is part of the button so the
 * whole header is one target and its accessible name includes the step position.
 *
 * The panel opens with a short height and opacity transition (CSS only). Collapsing it from its
 * own header animates too, while the panel is inert and hidden from assistive technology.
 * When another step opens instead, this one closes at once so the new step's header stays
 * put while "Next" scrolls to it. Reduced-motion users get no animation.
 */
export function AccordionStep({
  step,
  stepNumber,
  totalSteps,
  expanded,
  selectedCount,
  animateCollapse,
  onToggle,
  headerRef,
  children,
}: AccordionStepProps) {
  const buttonId = `step-${step.id}-header`;
  const panelId = `step-${step.id}-panel`;

  const [closing, setClosing] = useState(false);
  // Only animate opens the user triggers, not the step that is open on page load.
  const [animateOpen, setAnimateOpen] = useState(false);
  const [wasExpanded, setWasExpanded] = useState(expanded);
  if (wasExpanded !== expanded) {
    setWasExpanded(expanded);
    setAnimateOpen(expanded);
    setClosing(!expanded && animateCollapse && !prefersReducedMotion());
  }
  useEffect(() => {
    if (!closing) return;
    const timer = setTimeout(() => {
      setClosing(false);
    }, TRANSITION_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [closing]);

  return (
    <section
      className={cx(
        'flex flex-col',
        expanded && 'bg-panel pt-15 md:rounded-card',
        !expanded && stepNumber > 1 && 'pt-5 md:pt-0',
      )}
    >
      <h2>
        <button
          ref={headerRef}
          id={buttonId}
          type="button"
          aria-expanded={expanded}
          aria-controls={panelId}
          onClick={onToggle}
          className="flex w-full flex-col gap-5 text-left focus-visible:-outline-offset-2"
        >
          <span
            className={cx(
              'px-15 leading-none font-medium tracking-eyebrow text-eyebrow uppercase',
              expanded ? 'text-10 md:text-12' : 'text-10',
            )}
          >
            Step {stepNumber} of {totalSteps}
          </span>
          <span
            className={cx(
              'flex w-full items-center justify-between gap-3 border-t-[0.5px] border-rule px-15 pt-20',
              expanded ? 'pb-0' : 'border-b-[0.5px] pb-20',
            )}
          >
            <span className="flex min-w-0 flex-1 items-center gap-8">
              <StepIcon icon={step.icon} />
              <span className="text-18 leading-none font-semibold text-ink md:text-22 wide:text-28">
                {step.title}
              </span>
            </span>
            <span className="flex shrink-0 items-center gap-4 text-brand">
              {/* Mobile shows the count on every step in the mobile design; wider layouts show it
                  on the open step only in the desktop designs. */}
              <span
                className={cx(
                  'text-14 leading-16 font-medium whitespace-nowrap',
                  !expanded && 'md:hidden',
                )}
              >
                {selectedCount} selected
              </span>
              <CaretGlyph direction={expanded ? 'up' : 'down'} />
            </span>
          </span>
        </button>
      </h2>

      {(expanded || closing) && (
        <div
          aria-hidden={closing || undefined}
          inert={closing}
          className={cx(
            'grid bg-panel transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none md:rounded-b-card',
            expanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
            animateOpen && 'starting:grid-rows-[0fr] starting:opacity-0',
          )}
        >
          <div className="min-h-0 overflow-hidden">
            <div
              id={panelId}
              role="region"
              aria-labelledby={buttonId}
              className="flex flex-col items-center gap-15 px-15 pt-15 pb-20"
            >
              {children}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
