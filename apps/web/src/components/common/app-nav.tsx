'use client';

import {
  BookOpen,
  CalendarCheck,
  Compass,
  LayoutDashboard,
  School,
  type LucideIcon,
} from 'lucide-react';
import type { Route } from 'next';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { GlassTabGroup, GlassTabIndicator } from '@/components/ui/glass-tabs';
import { cn } from '@/lib/utils';
import { useTranslation } from 'react-i18next';

const NAV_ITEMS = [
  { href: '/dashboard', label: 'dashboard', icon: LayoutDashboard },
  { href: '/sets', label: 'sets', icon: BookOpen },
  { href: '/explore', label: 'explore', icon: Compass },
  { href: '/review', label: 'review', icon: CalendarCheck },
  { href: '/classes', label: 'classes', icon: School },
] as const satisfies readonly { href: Route; label: string; icon: LucideIcon }[];

function isCurrent(
  pathname: string,
  href: string,
  fromExplore?: boolean,
  fromReview?: boolean,
): boolean {
  if (fromReview && (pathname === '/sets' || pathname.startsWith('/sets/'))) {
    if (href === '/review') return true;
    if (href === '/sets') return false;
  }
  if (fromExplore && (pathname === '/sets' || pathname.startsWith('/sets/'))) {
    if (href === '/explore') return true;
    if (href === '/sets') return false;
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

function useCurrentIndex(): number {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const from = searchParams?.get('from');
  const fromExplore = from === 'explore';
  const fromReview = from === 'review' || searchParams?.has('due') || searchParams?.has('review');
  return NAV_ITEMS.findIndex(({ href }) => isCurrent(pathname, href, fromExplore, fromReview));
}

/** Điều hướng trên thanh đầu trang, từ 768 px. */
export function AppNav() {
  return <NavLinks current={useCurrentIndex()} />;
}

/** Hiện trong lúc chờ đường dẫn ở các route có tham số, chưa đánh dấu mục nào. */
export function AppNavFallback() {
  return <NavLinks current={-1} />;
}

function NavLinks({ current }: { current: number }) {
  const { t } = useTranslation();
  return (
    <nav aria-label={t('nav.main')}>
      <GlassTabGroup>
        <ul className="flex gap-0.5 lg:gap-1">
          {NAV_ITEMS.map(({ href, label, icon: Icon }, index) => (
            <li key={href}>
              <Link
                href={href}
                aria-current={index === current ? 'page' : undefined}
                className={cn(
                  'glass-button-ghost relative isolate flex min-h-11 items-center justify-center gap-1.5 rounded-full px-2.5 text-small xl:px-3',
                  index === current
                    ? 'font-semibold text-primary'
                    : 'font-medium text-text-muted hover:text-text',
                )}
              >
                {index === current ? <GlassTabIndicator /> : null}
                <Icon aria-hidden className="size-5 shrink-0" />
                <span className="sr-only whitespace-nowrap lg:not-sr-only">
                  {t(`nav.${label}`)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </GlassTabGroup>
    </nav>
  );
}

const SLIDE = 'transition-transform duration-base ease-standard motion-reduce:transition-none';

/**
 * Điều hướng điện thoại: thanh dính liền đáy, hết bề ngang. Mục đang mở nhô lên thành nút tròn
 * nổi, đổi mục thì nút trượt sang. Chỉ dùng `transform` nên máy yếu vẫn mượt.
 */
export function BottomNav() {
  const { t } = useTranslation();
  const current = useCurrentIndex();
  return (
    <nav
      aria-label={t('nav.main')}
      className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-bg pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="relative mx-auto grid max-w-lg grid-cols-5">
        {current >= 0 ? (
          <li
            aria-hidden
            className={cn('pointer-events-none absolute -top-5 left-0 w-1/5', SLIDE)}
            style={{ transform: `translateX(${current * 100}%)` }}
          >
            <span className="mx-auto block size-14 rounded-full border-4 border-bg bg-primary shadow-lg" />
          </li>
        ) : null}
        {NAV_ITEMS.map(({ href, label, icon: Icon }, index) => (
          <li key={href} className="relative">
            <Link
              href={href}
              aria-current={index === current ? 'page' : undefined}
              className={cn(
                'flex min-h-16 flex-col items-center justify-end gap-1 pb-2 text-tiny',
                index === current ? 'font-semibold text-primary' : 'font-medium text-text-muted',
              )}
            >
              <Icon
                aria-hidden
                className={cn(
                  'size-6 shrink-0',
                  SLIDE,
                  index === current && '-translate-y-5 text-primary-fg',
                )}
              />
              <span className="max-w-full truncate px-0.5">{t(`nav.${label}`)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
