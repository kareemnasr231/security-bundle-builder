import { cx } from '@/lib/cx';

/** "Save N%" pill (Figma: brand fill, radius 10, padding 2×6, 12px semibold white). */
export function DiscountBadge({ label, className }: { label: string; className?: string }) {
  return (
    <span
      className={cx(
        'inline-flex items-center rounded-card bg-brand px-6 py-2 text-12 leading-normal font-semibold whitespace-nowrap text-white',
        className,
      )}
    >
      {label}
    </span>
  );
}
