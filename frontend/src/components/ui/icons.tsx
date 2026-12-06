/**
 * Generic UI glyphs redrawn as inline SVG (geometry from the Figma 12/minus, 12/add and
 * 12/carrot components) so that they render without external assets. They inherit
 * `currentColor` and are decorative: the controls that use them carry accessible names.
 */

interface GlyphProps {
  className?: string;
}

export function MinusGlyph({ className }: GlyphProps) {
  return (
    <svg className={className} width="8" height="2" viewBox="0 0 8 1.6" aria-hidden="true">
      <rect width="8" height="1.6" rx="0.8" fill="currentColor" />
    </svg>
  );
}

export function PlusGlyph({ className }: GlyphProps) {
  return (
    <svg className={className} width="8" height="8" viewBox="0 0 8 8" aria-hidden="true">
      <rect y="3.33" width="8" height="1.34" rx="0.67" fill="currentColor" />
      <rect x="3.33" width="1.34" height="8" rx="0.67" fill="currentColor" />
    </svg>
  );
}

export function CaretGlyph({ className, direction }: GlyphProps & { direction: 'up' | 'down' }) {
  return (
    <svg
      className={className}
      width="12"
      height="12"
      viewBox="0 0 12 12"
      aria-hidden="true"
      style={direction === 'down' ? { transform: 'rotate(180deg)' } : undefined}
    >
      <path
        d="M5.593 2.57a.5.5 0 0 1 .814 0l4.028 5.64A.5.5 0 0 1 10.028 9H1.972a.5.5 0 0 1-.407-.79L5.593 2.57Z"
        fill="currentColor"
      />
    </svg>
  );
}
