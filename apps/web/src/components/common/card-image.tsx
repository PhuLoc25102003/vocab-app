'use client';

import { useState } from 'react';
import { buildImageSrcSet, optimizeImageUrl } from '@/lib/cloudinary';
import { cn } from '@/lib/utils';

interface CardImageProps {
  src: string;
  alt: string;
  className?: string;
}

/** Tự động chèn nén định dạng hiện đại (AVIF/WebP) và giới hạn chiều rộng cho ảnh Cloudinary. */
export function optimizeCardImageUrl(src: string): string {
  return optimizeImageUrl(src, 640);
}

/** Ảnh minh hoạ của thẻ, nằm ở kho ảnh ngoài nên không qua bộ tối ưu ảnh của Next. */
export function CardImage({ src, alt, className }: CardImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  if (failedSrc === src) return null;

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={optimizeImageUrl(src, 640)}
      srcSet={buildImageSrcSet(src, [320, 640, 960])}
      sizes="(max-width: 640px) 100vw, 480px"
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={() => setFailedSrc(src)}
      className={cn('rounded-lg border border-border bg-bg object-cover', className)}
    />
  );
}
