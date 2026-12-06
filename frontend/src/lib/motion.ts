/**
 * True when the user asked for reduced motion. Environments without `matchMedia` are
 * treated as reduced so nothing animates where the preference cannot be read.
 */
export function prefersReducedMotion(): boolean {
  return (
    typeof window.matchMedia !== 'function' ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/** Scroll behaviour for programmatic scrolling that respects the reduced-motion preference. */
export function scrollBehavior(): ScrollBehavior {
  return prefersReducedMotion() ? 'auto' : 'smooth';
}
