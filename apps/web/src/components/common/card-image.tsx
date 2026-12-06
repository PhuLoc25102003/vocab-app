'use client';

import { useState } from 'react';
import { cn } from '@/lib/utils';

interface CardImageProps {
  src: string;
  alt: string;
  className?: string;
}

const CLOUDINARY_UPLOAD = '/image/upload/';
const CLOUDINARY_TRANSFORM = 'f_auto,q_auto,w_640,c_limit/';

/** Tự động chèn nén định dạng hiện đại (AVIF/WebP) và giới hạn chiều rộng cho ảnh Cloudinary. */
export function optimizeCardImageUrl(src: string): string {
  if (!src.startsWith('https://res.cloudinary.com/')) return src;
  const markerIndex = src.indexOf(CLOUDINARY_UPLOAD);
  if (markerIndex === -1) return src;
  const afterUpload = src.slice(markerIndex + CLOUDINARY_UPLOAD.length);
  if (afterUpload.includes('f_auto') || afterUpload.includes('q_auto')) return src;
  return `${src.slice(0, markerIndex + CLOUDINARY_UPLOAD.length)}${CLOUDINARY_TRANSFORM}${afterUpload}`;
}

/** Ảnh minh hoạ của thẻ, nằm ở kho ảnh ngoài nên không qua bộ tối ưu ảnh của Next. */
export function CardImage({ src, alt, className }: CardImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  if (failedSrc === src) return null;

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={optimizeCardImageUrl(src)}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={() => setFailedSrc(src)}
      className={cn('rounded-lg border border-border bg-bg object-cover', className)}
    />
  );
}
