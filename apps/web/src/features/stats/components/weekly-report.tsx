'use client';

import { useQuery } from '@tanstack/react-query';
import { toStudyDay, WEEKLY_REPORT_MAX_WEEKS_AGO, type WeeklyReport } from '@vocab/shared';
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Equal,
  NotebookPen,
  Target,
} from 'lucide-react';
import type { Route } from 'next';
import Link from 'next/link';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ErrorState } from '@/components/common/error-state';
import { LoadingState } from '@/components/common/loading-state';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { getWeeklyReport, weeklyReportKey } from '../api';
import { ActivityChart } from './overview-charts';

/** `2026-11-23` thành `23/11`. */
export const shortDate = (day: string) => `${day.slice(8, 10)}/${day.slice(5, 7)}`;

/** Chênh lệch so với tuần trước: mũi tên và chữ, không chỉ dựa vào màu. */
export function Delta({ diff, unit }: { diff: number; unit: string }) {
  const { t } = useTranslation('study');
  const Icon = diff > 0 ? ArrowUp : diff < 0 ? ArrowDown : Equal;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-small font-semibold tabular-nums',
        diff > 0 && 'bg-success-soft text-success',
        diff < 0 && 'bg-danger-soft text-danger',
        diff === 0 && 'bg-surface text-text-muted',
      )}
    >
      <Icon aria-hidden className="size-3.5" />
      {diff === 0
        ? t('weekly.same')
        : t(diff > 0 ? 'weekly.more' : 'weekly.less', { count: Math.abs(diff), unit })}
    </span>
  );
}

function WeekSwitcher({
  weeksAgo,
  report,
  onChange,
}: {
  weeksAgo: number;
  report: WeeklyReport | undefined;
  onChange: (weeksAgo: number) => void;
}) {
  const { t } = useTranslation('study');
  const label =
    weeksAgo === 0 ? t('weekly.thisWeek') : weeksAgo === 1 ? t('weekly.lastWeek') : null;
  return (
    <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-surface p-1.5">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={t('weekly.older')}
        disabled={weeksAgo >= WEEKLY_REPORT_MAX_WEEKS_AGO}
        onClick={() => onChange(weeksAgo + 1)}
      >
        <ChevronLeft aria-hidden className="size-5" />
      </Button>
      <p aria-live="polite" className="flex flex-col items-center text-center">
        <span className="font-semibold text-text">{label ?? t('weekly.weekOf')}</span>
        <span className="text-small text-text-muted tabular-nums">
          {report ? `${shortDate(report.weekStart)} – ${shortDate(report.weekEnd)}` : ' '}
        </span>
      </p>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={t('weekly.newer')}
        disabled={weeksAgo === 0}
        onClick={() => onChange(weeksAgo - 1)}
      >
        <ChevronRight aria-hidden className="size-5" />
      </Button>
    </div>
  );
}

function Hero({ report }: { report: WeeklyReport }) {
  const { t } = useTranslation('study');
  const { totals, previous } = report;
  return (
    <section
      aria-labelledby="weekly-hero"
      className="flex flex-col gap-3 rounded-2xl border border-board-muted/20 bg-board p-5 text-board-fg shadow-raised sm:p-6"
    >
      <h2 id="weekly-hero" className="text-small font-bold tracking-wider text-board-fg uppercase">
        {report.current ? t('weekly.heroCurrent') : t('weekly.heroPast')}
      </h2>
      <p className="flex items-baseline gap-2.5">
        <span className="text-5xl font-black tracking-tight text-board-fg tabular-nums sm:text-6xl">
          {totals.words}
        </span>
        <span className="text-xl font-bold text-board-fg/90 sm:text-2xl">{t('weekly.words')}</span>
      </p>
      <div className="flex flex-wrap items-center gap-2">
        {previous.answers > 0 ? (
          <Delta diff={totals.words - previous.words} unit={t('weekly.wordUnit')} />
        ) : null}
        <span className="text-body text-board-fg/85">{t(encouragement(report))}</span>
      </div>
    </section>
  );
}

/** Một câu khích lệ theo số ngày học và độ chính xác, ưu tiên điều người học nên làm tiếp. */
function encouragement({ totals, current }: WeeklyReport) {
  const accuracy = totals.answers ? totals.correct / totals.answers : 0;
  if (totals.studyDays >= 5) return 'weekly.cheer.steady' as const;
  if (totals.answers > 0 && accuracy < 0.6) return 'weekly.cheer.accuracy' as const;
  if (totals.studyDays <= 2)
    return current ? ('weekly.cheer.moreDaysNow' as const) : ('weekly.cheer.moreDays' as const);
  return 'weekly.cheer.good' as const;
}

function Tiles({ report }: { report: WeeklyReport }) {
  const { t } = useTranslation('study');
  const { totals, previous } = report;
  const accuracy = totals.answers ? Math.round((totals.correct / totals.answers) * 100) : 0;
  const tiles = [
    { label: t('weekly.tiles.newWords'), value: totals.newWords },
    { label: t('weekly.tiles.accuracy'), value: `${accuracy}%` },
    {
      label: t('weekly.tiles.xp'),
      value: totals.xp,
      diff: previous.answers > 0 ? totals.xp - previous.xp : null,
      unit: 'XP',
    },
    { label: t('weekly.tiles.studyDays'), value: `${totals.studyDays}/7` },
    {
      label: t('weekly.tiles.goalDays', { goal: report.dailyGoalXp }),
      value: `${report.goalDays}/7`,
    },
    { label: t('weekly.tiles.minutes'), value: totals.minutes },
  ];
  return (
    <dl className="grid grid-cols-2 gap-3 lg:grid-cols-3">
      {tiles.map(({ label, value, diff, unit }) => (
        <div
          key={label}
          className="glass-surface flex flex-col gap-1.5 rounded-xl border border-border p-4 sm:p-5"
        >
          <dt className="order-2 font-medium text-text">{label}</dt>
          <dd className="order-1 text-h2 font-bold text-text tabular-nums">{value}</dd>
          {diff !== undefined && diff !== null ? (
            <dd className="order-3">
              <Delta diff={diff} unit={unit ?? ''} />
            </dd>
          ) : null}
        </div>
      ))}
    </dl>
  );
}

function HardWordsCard({ report }: { report: WeeklyReport }) {
  const { t } = useTranslation('study');
  return (
    <section
      aria-labelledby="weekly-hard"
      className="glass-surface flex flex-col gap-3 rounded-xl border border-border p-4 sm:p-5"
    >
      <h2 id="weekly-hard" className="flex items-center gap-2 text-h3 font-semibold text-text">
        <Target aria-hidden className="size-5 text-danger-mark" />
        {t('weekly.hardTitle')}
      </h2>
      {report.hardWordCount === 0 ? (
        <p className="text-small text-text-muted">{t('weekly.hardNone')}</p>
      ) : (
        <>
          <ul className="divide-y divide-border-strong/50 border-t border-border-strong/50">
            {report.hardWords.map(({ term, setTitle, lapses }) => (
              <li
                key={`${setTitle}-${term}`}
                className="flex flex-wrap items-baseline justify-between gap-x-4 py-2.5"
              >
                <span className="min-w-0 font-card wrap-anywhere">{term}</span>
                <span className="min-w-0 flex-1 text-small break-words text-text-muted">
                  {setTitle}
                </span>
                {lapses > 0 ? (
                  <span className="text-small text-danger tabular-nums">
                    {t('weekly.lapses', { count: lapses })}
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
          <Button asChild className="self-start">
            <Link href={'/review' as Route}>
              {t('weekly.practise', { count: report.hardWordCount })}
            </Link>
          </Button>
        </>
      )}
    </section>
  );
}

export function WeeklyReportLoading() {
  const { t } = useTranslation('study');
  return (
    <LoadingState label={t('weekly.loading')}>
      <div className="flex flex-col gap-4">
        <Skeleton className="h-40 w-full" />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, index) => (
            <Skeleton key={index} className="h-24 w-full" />
          ))}
        </div>
      </div>
    </LoadingState>
  );
}

/** Trang Báo cáo tuần: số từ đã học so với tuần trước, các chỉ số, biểu đồ 7 ngày và từ cần ôn. */
export function WeeklyReportScreen() {
  const { t } = useTranslation('study');
  const [weeksAgo, setWeeksAgo] = useState(0);
  const report = useQuery({
    queryKey: weeklyReportKey(weeksAgo),
    queryFn: () => getWeeklyReport(weeksAgo),
  });

  let body;
  if (report.isPending) {
    body = <WeeklyReportLoading />;
  } else if (report.isError) {
    body = (
      <ErrorState
        title={t('weekly.loadFailed')}
        description={t('shell.checkNetwork')}
        onRetry={() => void report.refetch()}
      />
    );
  } else if (report.data.totals.answers === 0) {
    body = (
      <>
        <div className="glass-surface flex flex-col items-start gap-3 rounded-2xl border border-border p-6 sm:p-8">
          <NotebookPen aria-hidden className="size-8 text-primary" />
          <h2 className="text-h2">
            {report.data.current ? t('weekly.emptyCurrent') : t('weekly.emptyPast')}
          </h2>
          <p className="text-text-muted">{t('weekly.emptyHint')}</p>
          <Button asChild>
            <Link href={'/review' as Route}>{t('weekly.startNow')}</Link>
          </Button>
        </div>
        <HardWordsCard report={report.data} />
      </>
    );
  } else {
    body = (
      <>
        <Hero report={report.data} />
        <Tiles report={report.data} />
        <div className="grid gap-6 lg:grid-cols-2">
          <ActivityChart
            activity={report.data.days}
            caption={t('weekly.chart')}
            today={report.data.current ? toStudyDay(new Date()) : null}
          />
          <HardWordsCard report={report.data} />
        </div>
      </>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <WeekSwitcher weeksAgo={weeksAgo} report={report.data} onChange={setWeeksAgo} />
      {body}
    </div>
  );
}
