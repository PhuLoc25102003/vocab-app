'use client';

import type { ReportRange } from '@vocab/shared';
import { REPORT_RANGES } from '@vocab/shared';
import type { Route } from 'next';
import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';

/** Đọc `?days=` từ URL, chỉ nhận 7 hoặc 30, mặc định 7. */
export function readRange(value: string | null | undefined): ReportRange {
  return value === '30' ? 30 : 7;
}

/** Chọn xem 7 hoặc 30 ngày; giữ trạng thái trên URL để gửi link hoặc tải lại vẫn đúng. */
export function RangeSwitch({
  value,
  hrefFor,
}: {
  value: ReportRange;
  hrefFor: (days: ReportRange) => Route;
}) {
  const { t } = useTranslation('classes');
  return (
    <nav
      aria-label={t('range.label')}
      className="inline-flex shrink-0 rounded-lg border border-border-strong bg-surface p-0.5"
    >
      {REPORT_RANGES.map((days) => (
        <Link
          key={days}
          href={hrefFor(days)}
          scroll={false}
          aria-current={days === value ? 'true' : undefined}
          className={cn(
            'flex min-h-11 min-w-20 items-center justify-center rounded-md px-3 text-small font-medium transition-colors duration-fast ease-standard',
            days === value ? 'bg-primary text-primary-fg' : 'text-text-muted hover:bg-primary-soft',
          )}
        >
          {t('range.days', { count: days })}
        </Link>
      ))}
    </nav>
  );
}
