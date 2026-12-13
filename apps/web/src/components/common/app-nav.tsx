'use client';

import {
  CalendarCheckIcon,
  CardsIcon,
  GraduationCapIcon,
  CompassIcon,
  SquaresFourIcon,
  type Icon as PhosphorIcon,
} from '@phosphor-icons/react';
import type { Route } from 'next';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { GlassTabGroup, GlassTabIndicator } from '@/components/ui/glass-tabs';
import { cn } from '@/lib/utils';
import { useTranslation } from 'react-i18next';

/** Icon Phosphor vì có cặp nét và đặc: mục đang mở dùng `weight="fill"`. Nơi khác dùng Lucide. */
const NAV_ITEMS = [
  { href: '/dashboard', label: 'dashboard', icon: SquaresFourIcon },
  { href: '/sets', label: 'sets', icon: CardsIcon },
  { href: '/explore', label: 'explore', icon: CompassIcon },
  { href: '/review', label: 'review', icon: CalendarCheckIcon },
  { href: '/classes', label: 'classes', icon: GraduationCapIcon },
] as const satisfies readonly { href: Route; label: string; icon: PhosphorIcon }[];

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
                title={t(`nav.${label}`)}
                aria-current={index === current ? 'page' : undefined}
                className={cn(
                  'glass-button-ghost relative isolate flex min-h-11 items-center justify-center gap-1.5 rounded-full px-2 text-tiny lg:px-2.5 lg:text-small xl:px-3',
                  index === current
                    ? 'font-semibold text-primary'
                    : 'font-medium text-text-muted hover:text-text',
                )}
              >
                {index === current ? <GlassTabIndicator /> : null}
                <Icon
                  aria-hidden
                  weight={index === current ? 'fill' : 'bold'}
                  className="size-4.5 shrink-0 lg:size-5"
                />
                <span className="whitespace-nowrap">{t(`nav.${label}`)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </GlassTabGroup>
    </nav>
  );
}

const SLIDE =
  'transition-transform duration-flip ease-(--ease-liquid) motion-reduce:transition-none';

/**
 * Mép trên của thanh có khe lõm cong ôm nút nổi: cung tròn bán kính 34 px cùng tâm với nút 52 px
 * nên khe hở đều 8 px. Hình rộng 2400 px, khe ở chính giữa.
 */
const NOTCH_EDGE = 'M0 0H1148C1158 0 1167 1 1169 6A34 34 0 0 0 1231 6C1233 1 1242 0 1252 0H2400';

const NOTCH_MASK = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="2400" height="200"><path d="${NOTCH_EDGE}V200H0Z"/></svg>`,
)}")`;

/**
 * Tấm kính giữ đúng bề rộng màn hình, chỉ mặt nạ trượt: trình duyệt bỏ làm mờ nền khi phần tử quá
 * rộng. Phần trăm của `mask-position` tính trên (màn hình - mặt nạ) nên phải bù bằng px.
 */
function notchMask(index: number) {
  const center = 0.1 + index * 0.2;
  const position = `calc(${center * 100}% + ${Math.round((center - 0.5) * 2400)}px) 0`;
  return {
    maskImage: NOTCH_MASK,
    WebkitMaskImage: NOTCH_MASK,
    maskRepeat: 'no-repeat',
    WebkitMaskRepeat: 'no-repeat',
    maskPosition: position,
    WebkitMaskPosition: position,
  };
}

/**
 * Điều hướng điện thoại: thanh kính dính liền đáy, hết bề ngang. Mục đang mở là nút kính tròn nổi
 * tách khỏi thanh, đổi mục thì nút và khe lõm cùng trượt sang. Icon nằm trong nút nên luôn đúng
 * tâm.
 */
export function BottomNav() {
  const { t } = useTranslation();
  const current = useCurrentIndex();
  const ActiveIcon = NAV_ITEMS[current]?.icon;
  const slide = { transform: `translateX(${Math.max(current, 0) * 20}%)` };
  return (
    <nav aria-label={t('nav.main')} className="fixed inset-x-0 bottom-0 z-30">
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="glass-overlay absolute inset-0 transition-[mask-position,-webkit-mask-position] duration-flip ease-(--ease-liquid) motion-reduce:transition-none"
          style={ActiveIcon ? notchMask(current) : undefined}
        />
        {ActiveIcon ? (
          <div className={cn('absolute inset-0', SLIDE)} style={slide}>
            <svg
              className="absolute top-0 left-[10%] -ml-[1200px] h-16 w-[2400px] max-w-none"
              fill="none"
            >
              <path d={NOTCH_EDGE} strokeWidth="2" className="stroke-text/25" />
            </svg>
          </div>
        ) : null}
      </div>
      {ActiveIcon ? (
        <div
          aria-hidden
          className={cn('pointer-events-none absolute inset-x-0 -top-[34px]', SLIDE)}
          style={slide}
        >
          <div className="flex w-1/5 justify-center">
            <span className="glass-button-tint flex size-[52px] items-center justify-center rounded-full text-primary-fg">
              <ActiveIcon weight="fill" className="size-7" />
            </span>
          </div>
        </div>
      ) : null}
      <ul className="relative grid grid-cols-5 pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]">
        {NAV_ITEMS.map(({ href, label, icon: Icon }, index) => (
          <li key={href}>
            <Link
              href={href}
              aria-current={index === current ? 'page' : undefined}
              className={cn(
                'flex min-h-16 flex-col items-center justify-center gap-1 pt-1 text-tiny',
                index === current ? 'font-semibold text-primary' : 'font-medium text-text-muted',
              )}
            >
              <Icon
                aria-hidden
                weight="bold"
                className={cn('size-6 shrink-0', index === current && 'invisible')}
              />
              <span className="max-w-full truncate px-0.5">{t(`nav.${label}`)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
