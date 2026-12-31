'use client';

import { useState } from 'react';
import { optimizeImageUrl } from '@/lib/cloudinary';
import { cn } from '@/lib/utils';

interface UserAvatarProps {
  name: string;
  /** Ảnh tự tải hoặc ảnh Google. Không có, hoặc ảnh lỗi, thì hiện chữ cái đầu của tên. */
  src?: string | null;
  className?: string;
}

/** Ảnh đại diện tròn. Chỉ để trang trí: tên người dùng luôn nằm ở chữ bên cạnh. */
export function UserAvatar({ name, src, className }: UserAvatarProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const initial = name.trim().charAt(0).toLocaleUpperCase('vi') || '?';
  const showImage = Boolean(src) && failedSrc !== src;

  return (
    <span
      aria-hidden
      className={cn(
        'flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary font-semibold text-primary-fg',
        className,
      )}
    >
      {showImage && src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={optimizeImageUrl(src, 128)}
          alt=""
          loading="lazy"
          decoding="async"
          // Ảnh Google trả 403 khi có Referer từ trang khác.
          referrerPolicy="no-referrer"
          draggable={false}
          className="size-full object-cover"
          onError={() => setFailedSrc(src)}
        />
      ) : (
        initial
      )}
    </span>
  );
}
