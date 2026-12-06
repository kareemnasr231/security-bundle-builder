import { useRef, type KeyboardEvent } from 'react';
import { cx } from '@/lib/cx';
import { ProductImage } from './ProductImage';

export interface VariantOption {
  id: string;
  label: string;
  swatch?: { src: string; alt: string } | undefined;
}

export interface VariantSelectorProps {
  /** Accessible group name, e.g. "Wyze Cam v4 colour". */
  label: string;
  options: VariantOption[];
  value: string;
  onChange: (variantId: string) => void;
}

/**
 * Colour chips implemented as an ARIA radio group (one tab stop, arrow keys move and
 * select). The checked chip is the product's active variant — the variant the card's
 * quantity stepper edits — and is always highlighted.
 */
export function VariantSelector({ label, options, value, onChange }: VariantSelectorProps) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    let next: number | undefined;
    if (step !== undefined) next = (index + step + options.length) % options.length;
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = options.length - 1;
    const option = next === undefined ? undefined : options[next];
    if (next === undefined || !option) return;
    event.preventDefault();
    refs.current[next]?.focus();
    onChange(option.id);
  };

  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="flex min-w-0 flex-wrap items-end gap-x-6 gap-y-10"
    >
      {options.map((option, index) => {
        const checked = option.id === value;
        return (
          <button
            key={option.id}
            ref={(element) => {
              refs.current[index] = element;
            }}
            type="button"
            role="radio"
            aria-checked={checked}
            tabIndex={checked ? 0 : -1}
            onClick={() => {
              onChange(option.id);
            }}
            onKeyDown={(event) => {
              handleKeyDown(event, index);
            }}
            className={cx(
              // Figma chips are 65px wide and equal. In narrow columns they shrink equally, but never
              // below their content (swatch + label); when that does not fit, the group wraps.
              'relative flex h-26 max-w-65 min-w-fit flex-1 items-center justify-center gap-2 rounded-chip border-[0.5px] px-3 py-1',
              // Larger touch area, kept within the free space around the chip (the 10px gap above
              // and between wrapped rows, the 6px gap between chips) so targets never overlap.
              "before:absolute before:-inset-x-3 before:-top-9 before:-bottom-1 before:content-['']",
              checked ? 'border-success bg-success-tint' : 'border-chip-border bg-white',
            )}
          >
            {option.swatch && (
              <ProductImage
                src={option.swatch.src}
                alt=""
                className="size-22 shrink-0 rounded-thumb"
              />
            )}
            <span className="text-10 leading-none font-medium tracking-card whitespace-nowrap text-heading">
              {option.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
