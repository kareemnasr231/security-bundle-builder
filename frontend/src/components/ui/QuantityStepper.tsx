import { useState } from 'react';
import { cx } from '@/lib/cx';
import { MinusGlyph, PlusGlyph } from './icons';

export interface QuantityStepperProps {
  value: number;
  /** Upper bound; plus is disabled at this value. Unbounded if absent. */
  max?: number | undefined;
  /** Item name used in accessible labels, e.g. "Wyze Cam v4, White". */
  itemLabel: string;
  onIncrement: () => void;
  onDecrement: () => void;
  /** `card`: product card styling · `review`: compact review-line styling. */
  appearance: 'card' | 'review';
  className?: string;
}

/**
 * − value + control. Minus is unavailable at zero and plus at `max`. Quantities are owned by the caller
 * (configuration state); this component only renders and reports intent.
 * Unavailable buttons use `aria-disabled` rather than `disabled` so they stay focusable: the
 * button a keyboard user just pressed keeps focus when it reaches its limit.
 *
 * The same quantity is shown by more than one stepper (product card and review line), so only
 * the stepper that contains focus announces changes; the others stay silent and a change is
 * announced once.
 */
export function QuantityStepper({
  value,
  max,
  itemLabel,
  onIncrement,
  onDecrement,
  appearance,
  className,
}: QuantityStepperProps) {
  const canDecrement = value > 0;
  const canIncrement = max === undefined || value < max;
  const isCard = appearance === 'card';
  const [hasFocus, setHasFocus] = useState(false);

  // 20px visual buttons with a 44×44px touch area: an invisible pseudo-element offset 14px
  // from the padding box. Every button has a 2px border (transparent where none is drawn) so
  // the touch area is the same size in every state.
  const buttonBase =
    "relative flex size-20 shrink-0 items-center justify-center rounded-control border-2 focus-visible:outline-offset-1 before:absolute before:-inset-14 before:content-['']";
  const minusClasses = isCard
    ? canDecrement
      ? 'border-stepper-fill bg-stepper-fill text-icon'
      : 'border-stepper-border bg-white text-icon-disabled'
    : cx('border-transparent bg-white text-icon-review', !canDecrement && 'opacity-40');
  const plusClasses = isCard
    ? canIncrement
      ? 'border-transparent bg-stepper-fill text-icon'
      : 'border-stepper-border bg-white text-icon-disabled'
    : cx('border-transparent bg-white text-icon-review', !canIncrement && 'opacity-40');

  return (
    <div
      role="group"
      aria-label={`Quantity of ${itemLabel}`}
      onFocus={() => {
        setHasFocus(true);
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setHasFocus(false);
      }}
      className={cx(
        'flex shrink-0 items-center py-4',
        isCard ? 'w-80 justify-center gap-10' : 'w-72 justify-between',
        className,
      )}
    >
      <button
        type="button"
        className={cx(buttonBase, minusClasses)}
        onClick={canDecrement ? onDecrement : undefined}
        aria-disabled={!canDecrement}
        aria-label={`Decrease quantity of ${itemLabel}`}
      >
        <MinusGlyph />
      </button>
      <output
        aria-live={hasFocus ? 'polite' : 'off'}
        aria-label={`${itemLabel} quantity`}
        className={cx(
          'min-w-8 text-center text-ink tabular-nums',
          isCard ? 'text-16 leading-20 font-medium' : 'text-14 leading-16 font-semibold',
        )}
      >
        {value}
      </output>
      <button
        type="button"
        className={cx(buttonBase, plusClasses)}
        onClick={canIncrement ? onIncrement : undefined}
        aria-disabled={!canIncrement}
        aria-label={`Increase quantity of ${itemLabel}`}
      >
        <PlusGlyph />
      </button>
    </div>
  );
}
