'use client';

import type { ReportRange } from '@vocab/shared';
import { REPORT_RANGES } from '@vocab/shared';
import type { Route } from 'next';
import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { GlassTabGroup, GlassTabIndicator } from '@/components/ui/glass-tabs';
import { cn } from '@/lib/utils';

/** Đọc `?days=` từ URL, chỉ nhận 7 hoặc 30, mặc định 7. */
export function readRange(value: string | null | undefined): ReportRange {
  return value === '30' ? 30 : 7;
}

/** Chọn xem 7 hoặc 30 ngày; giữ trạng thái trên URL để gửi link hoặc tải lại vẫn đúng. */
export function RangeSwitch({
  value,
  hrefFor,
  className,
}: {
  value: ReportRange;
  hrefFor: (days: ReportRange) => Route;
  className?: string;
}) {
  const { t } = useTranslation('classes');
  return (
    <nav
      aria-label={t('range.label')}
      className={cn(
        'glass-surface inline-flex shrink-0 gap-1 rounded-full border border-border p-1',
        className,
      )}
    >
      <GlassTabGroup>
        {REPORT_RANGES.map((days) => (
          <Link
            key={days}
            href={hrefFor(days)}
            scroll={false}
            aria-current={days === value ? 'true' : undefined}
            className="glass-button-ghost relative isolate flex min-h-11 min-w-20 flex-1 items-center justify-center rounded-full px-4 text-small font-medium whitespace-nowrap text-text-muted hover:text-text aria-[current=true]:text-primary"
          >
            {days === value ? <GlassTabIndicator /> : null}
            {t('range.days', { count: days })}
          </Link>
        ))}
      </GlassTabGroup>
    </nav>
  );
}
