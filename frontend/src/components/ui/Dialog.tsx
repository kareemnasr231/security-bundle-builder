import { useEffect, useRef, type ReactNode } from 'react';
import { cx } from '@/lib/cx';

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  /** Id of the element that names the dialog (usually its heading). */
  labelledBy: string;
  className?: string;
  /** Rendered only while open. */
  children: ReactNode;
}

/**
 * Modal dialog on the native `<dialog>` element: `showModal()` moves focus into the dialog,
 * keeps Tab inside it and makes the page behind it inert; Escape closes it; closing returns
 * focus to the control that opened it.
 */
export function Dialog({ open, onClose, labelledBy, className, children }: DialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={labelledBy}
      onClose={onClose}
      className={cx(
        'm-auto max-h-[calc(100dvh-30px)] w-[min(440px,calc(100%-30px))] overflow-y-auto rounded-card bg-white p-24 text-ink backdrop:bg-ink/50',
        className,
      )}
    >
      {open && children}
    </dialog>
  );
}
