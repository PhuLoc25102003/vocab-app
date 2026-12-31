'use client';

import type { Route } from 'next';
import Link from 'next/link';
import {
  forwardRef,
  useState,
  useSyncExternalStore,
  type ComponentPropsWithoutRef,
  type ReactNode,
} from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { ContextMenu, ContextMenuTrigger } from '@/components/ui/context-menu';
import { buildImageSrcSet, optimizeImageUrl } from '@/lib/cloudinary';
import { cn } from '@/lib/utils';
import { LoadingState } from './loading-state';

const FINE_POINTER_QUERY = '(hover: hover) and (pointer: fine)';

function subscribePointer(onChange: () => void) {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return () => undefined;
  }
  const media = window.matchMedia(FINE_POINTER_QUERY);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}

function getFinePointerSnapshot() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return true;
  }
  const media = window.matchMedia(FINE_POINTER_QUERY);
  // jsdom mặc định không giả lập media query nên `matches` là false dù không phải cảm ứng;
  // chỉ tắt ContextMenu khi trình duyệt báo rõ thiết bị là `pointer: coarse`.
  return media.matches || !window.matchMedia('(pointer: coarse)').matches;
}

/**
 * Số cột theo bề rộng vùng chứa, không theo màn hình, để thẻ rộng gần bằng nhau ở mọi trang
 * (trang Bộ từ có cột thư mục nên hẹp hơn): 2 cột từ 448 px, 3 từ 768 px, 4 từ 1024 px.
 */
const GRID = 'grid gap-3 @md:grid-cols-2 @3xl:grid-cols-3 @5xl:grid-cols-4';

/** Lưới thẻ bộ từ ở mọi trang. */
export function SetCardList({ children }: { children: ReactNode }) {
  return (
    <div className="@container">
      <ul className={GRID}>{children}</ul>
    </div>
  );
}

export interface SetCardShellProps extends Omit<ComponentPropsWithoutRef<'li'>, 'contextMenu'> {
  href: Route;
  title: string;
  /** Đầu hàng thông tin cuối thẻ, ví dụ nhãn phạm vi hoặc "Đến hạn". */
  badge?: ReactNode;
  /** Sau nhãn, ví dụ số thẻ. */
  count: ReactNode;
  description?: string | null;
  /** Ảnh bìa của bộ, hiện nhỏ cạnh tên. */
  coverUrl?: string | null;
  /** Cuối hàng thông tin: ngày cập nhật, tác giả... Thiếu chỗ thì xuống dòng. */
  footer?: ReactNode;
  /** Góc trên bên phải cạnh tên, nằm trên lớp link nên bấm được riêng. */
  actions?: ReactNode;
  /** Menu chuột phải nổi khi thao tác trên thẻ. */
  contextMenu?: ReactNode;
  /** Thuộc tính thêm cho thẻ, ví dụ để kéo thả. */
  itemProps?: Record<string, unknown>;
}

/**
 * Khung thẻ bộ từ dùng chung để bộ từ trông giống nhau ở Bộ từ, Khám phá, Tổng quan và Ôn hôm nay.
 * Cả thẻ bấm được nhờ link phủ toàn thẻ.
 */
export const SetCardShell = forwardRef<HTMLLIElement, SetCardShellProps>(function SetCardShell(
  {
    href,
    title,
    badge,
    count,
    description,
    coverUrl,
    footer,
    actions,
    contextMenu,
    itemProps,
    className,
    ...rest
  },
  ref,
) {
  const allowContextMenu = useSyncExternalStore(
    subscribePointer,
    getFinePointerSnapshot,
    () => true,
  );
  // Danh sách dài có hàng chục thẻ: nội dung menu chỉ dựng khi mở lần đầu.
  const [menuOpened, setMenuOpened] = useState(false);
  const hasCover = Boolean(coverUrl);
  const card = (
    <li
      ref={ref}
      {...rest}
      {...itemProps}
      className={cn(
        'glass-surface group relative isolate flex h-36 flex-col gap-1 overflow-hidden rounded-xl border border-border p-3.5 transition-colors duration-fast ease-standard hover:border-primary/60 hover:bg-primary-soft',
        hasCover && 'text-on-scrim',
        className,
      )}
    >
      {coverUrl ? (
        <>
          {/* Ảnh bìa phủ cả thẻ, lớp phủ tối giữ chữ sáng đọc được ở cả light và dark. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={optimizeImageUrl(coverUrl, 640)}
            srcSet={buildImageSrcSet(coverUrl, [320, 640, 960])}
            sizes="(max-width: 640px) 100vw, 400px"
            alt=""
            aria-hidden
            loading="lazy"
            decoding="async"
            draggable={false}
            className="absolute inset-0 -z-20 size-full object-cover transition-transform duration-base ease-standard group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
          />
          <div
            aria-hidden
            className="absolute inset-0 -z-10 bg-linear-to-t from-scrim/90 via-scrim/75 to-scrim/60"
          />
        </>
      ) : null}
      <div className="flex items-start gap-2">
        {/* Link phủ cả thẻ; tự nó cũng cao tối thiểu 44 px để đạt vùng bấm. */}
        <Link
          href={href}
          title={title}
          draggable={false}
          className="line-clamp-2 min-h-11 min-w-0 flex-1 py-0.5 font-semibold wrap-anywhere after:absolute after:inset-0 after:rounded-md"
        >
          {title}
        </Link>
        {actions ? (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className={cn(
              'relative z-10 -mt-1.5 -mr-1.5 flex shrink-0 items-center gap-1',
              hasCover && 'rounded-full bg-scrim/60 [&_button]:text-on-scrim',
            )}
          >
            {actions}
          </div>
        ) : null}
      </div>
      {description ? (
        <p
          className={cn(
            'line-clamp-1 text-small wrap-anywhere',
            hasCover ? 'text-on-scrim-muted' : 'text-text-muted',
          )}
          title={description}
        >
          {description}
        </p>
      ) : null}
      <div
        className={cn(
          'mt-auto flex min-w-0 items-center gap-x-2 pt-1 text-tiny sm:text-small',
          hasCover ? 'text-on-scrim-muted' : 'text-text-muted',
        )}
      >
        {badge ? <span className="shrink-0">{badge}</span> : null}
        <span className="flex shrink-0 items-center gap-1 whitespace-nowrap tabular-nums">
          {count}
        </span>
        {footer ? (
          <span className="ml-auto flex min-w-0 items-center truncate whitespace-nowrap">
            {footer}
          </span>
        ) : null}
      </div>
    </li>
  );

  if (contextMenu && allowContextMenu) {
    return (
      <ContextMenu onOpenChange={(open) => open && setMenuOpened(true)}>
        <ContextMenuTrigger asChild>{card}</ContextMenuTrigger>
        {menuOpened ? contextMenu : null}
      </ContextMenu>
    );
  }

  return card;
});

/** Giữ chỗ cho thẻ chưa dựng, cùng chiều cao với `SetCardShell`. */
export function SetCardPlaceholder() {
  return <li aria-hidden className="h-36" />;
}

export function SetCardsSkeleton({ count, label }: { count: number; label: string }) {
  return (
    <LoadingState label={label}>
      <div className="@container">
        <div className={GRID}>
          {Array.from({ length: count }, (_, index) => (
            <Skeleton key={index} className="h-36 w-full rounded-xl" />
          ))}
        </div>
      </div>
    </LoadingState>
  );
}
