import { useState, type CSSProperties } from 'react';
import { cx } from '@/lib/cx';

export interface ProductImageProps {
  src: string;
  alt: string;
  className?: string;
  style?: CSSProperties;
}

/**
 * Product imagery, contained within its box. If an image file is missing or fails to load,
 * it degrades to an empty,
 * neutral box instead of a broken-image icon.
 */
export function ProductImage({ src, alt, className, style }: ProductImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (failedSrc === src) {
    return (
      <span role={alt ? 'img' : undefined} aria-label={alt || undefined} className={className} />
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      className={cx('object-contain', className)}
      style={style}
      onError={() => {
        setFailedSrc(src);
      }}
    />
  );
}
