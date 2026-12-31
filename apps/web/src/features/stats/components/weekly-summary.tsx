'use client';

import { useQuery } from '@tanstack/react-query';
import { ChartNoAxesColumn, ChevronRight } from 'lucide-react';
import type { Route } from 'next';
import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { Skeleton } from '@/components/ui/skeleton';
import { getWeeklyReport, weeklyReportKey } from '../api';

/** Thẻ ở Tổng quan: số liệu tuần này và đường vào trang Báo cáo tuần. */
export function WeeklySummary() {
  const { t } = useTranslation('study');
  const report = useQuery({ queryKey: weeklyReportKey(0), queryFn: () => getWeeklyReport(0) });

  if (report.isPending) {
    return <Skeleton className="h-20 w-full rounded-xl" aria-label={t('weekly.loading')} />;
  }
  const totals = report.data?.totals;
  const line = report.isError
    ? t('weekly.summaryFailed')
    : totals && totals.answers > 0
      ? t('weekly.summary', { words: totals.words, xp: totals.xp, days: totals.studyDays })
      : t('weekly.summaryEmpty');

  return (
    <Link
      href={'/report' as Route}
      className="glass-surface group flex min-h-16 items-center gap-3 rounded-xl border border-border p-4 transition-colors duration-fast ease-standard hover:border-primary/60 hover:bg-primary-soft motion-reduce:transition-none sm:p-5"
    >
      <span
        aria-hidden
        className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary"
      >
        <ChartNoAxesColumn className="size-5" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="font-semibold text-text">{t('weekly.title')}</span>
        <span className="text-small text-text-muted">{line}</span>
      </span>
      <ChevronRight
        aria-hidden
        className="size-5 shrink-0 text-text-muted transition-transform duration-fast group-hover:translate-x-0.5 motion-reduce:transition-none"
      />
    </Link>
  );
}
