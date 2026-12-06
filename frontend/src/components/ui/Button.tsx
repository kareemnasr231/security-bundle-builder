import type { ButtonHTMLAttributes } from 'react';
import { cx } from '@/lib/cx';

type ButtonVariant = 'primary' | 'outline' | 'link';

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  // Checkout (Figma: brand fill, radius 4, py 13, 17px bold, full width)
  primary:
    'w-full rounded-control bg-brand px-16 py-13 text-17 leading-normal font-bold text-white hover:bg-brand/90',
  // "Next: …" (Figma: 1px brand border, radius 7, height 39, px 24, 18px semibold)
  outline:
    'inline-flex h-39 items-center justify-center rounded-button border border-brand px-24 py-5 text-18 leading-24 font-semibold text-brand hover:bg-brand/5',
  // "Save my system for later" (Figma: 14px italic, underlined, #484848)
  link: 'text-14 leading-[1.2] tracking-[-0.016px] text-eyebrow italic underline decoration-from-font underline-offset-2 hover:text-ink',
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant: ButtonVariant;
}

export function Button({ variant, className, type = 'button', ...props }: ButtonProps) {
  return <button type={type} className={cx(VARIANT_CLASSES[variant], className)} {...props} />;
}
