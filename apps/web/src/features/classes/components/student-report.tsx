'use client';

import { useQuery } from '@tanstack/react-query';
import { summarizeClassReport, type ClassReport, type MemberInsights } from '@vocab/shared';
import type { Route } from 'next';
import { useSearchParams } from 'next/navigation';
import { useRef, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { BackLink } from '@/components/common/back-link';
import { EmptyState } from '@/components/common/empty-state';
import { ErrorState } from '@/components/common/error-state';
import { LoadingState } from '@/components/common/loading-state';
import { Skeleton } from '@/components/ui/skeleton';
import { HttpError } from '@/lib/http';
import { cn } from '@/lib/utils';
import { classKeys, getClassReport, getMemberInsights } from '../api';
import { formatDate } from '@/lib/format-date';
import { studentConclusion } from '../report-text';
import { slugify } from '../report-xlsx';
import { ReportFooter, ReportHeading, ReportToolbar } from './class-report';
import { RangeSwitch, readRange } from './range-switch';
import { dayAt, DayLegend, usePrintLight } from './report-parts';
import { ProgressLabel } from './status-label';

const vnDay = (day: string) => `${day.slice(8, 10)}/${day.slice(5, 7)}/${day.slice(0, 4)}`;

/** Hai thanh Em và Lớp (trung vị) cạnh nhau cho một chỉ số. */
function Compare({
  label,
  mine,
  median,
  max,
  unit,
}: {
  label: string;
  mine: number;
  median: number;
  max: number;
  unit: string;
}) {
  const { t } = useTranslation('classes');
  const top = Math.max(1, max, mine, median);
  const bar = (value: number, tone: string, who: string) => (
    <div className="grid grid-cols-[6.5rem_1fr_3.5rem] items-center gap-2 text-small">
      <span className="whitespace-nowrap text-text-muted">{who}</span>
      <span aria-hidden className="block h-3 overflow-hidden rounded-sm border border-border">
        <span
          className={cn('block h-full', tone)}
          style={{ width: `${Math.round((value * 100) / top)}%` }}
        />
      </span>
      <span className="text-right font-semibold tabular-nums">{value}</span>
    </div>
  );
  return (
    <div className="flex flex-col gap-1.5 print:break-inside-avoid">
      <p className="text-small font-medium">
        {label} <span className="font-normal text-text-muted">({unit})</span>
      </p>
      <span className="sr-only">{t('studentReport.compareSr', { mine, median })}</span>
      <div aria-hidden className="flex flex-col gap-1">
        {bar(mine, 'bg-primary print:bg-text', t('studentReport.me'))}
        {bar(median, 'bg-border-strong', t('studentReport.classMedian'))}
      </div>
    </div>
  );
}

/** Lịch ngày học: tuần bắt đầu thứ Hai, ô đặc là ngày có học, kèm số câu. */
function DayCalendar({ activity, from }: { activity: (number | null)[]; from: string }) {
  const { t } = useTranslation(['classes', 'common']);
  const weekdays = t('common:calendar.weekdays').split(',');
  const offset = (new Date(`${from}T00:00:00Z`).getUTCDay() + 6) % 7;
  return (
    <div className="flex flex-col gap-2">
      <div
        aria-hidden
        className="grid max-w-md grid-cols-7 gap-1 text-center text-tiny text-text-muted"
      >
        {weekdays.map((day) => (
          <span key={day}>{day}</span>
        ))}
      </div>
      <ol className="grid max-w-md grid-cols-7 gap-1" aria-label={t('studentReport.calendar')}>
        {Array.from({ length: offset }, (_, index) => (
          <li key={`pad-${index}`} aria-hidden />
        ))}
        {activity.map((answers, index) => {
          const day = dayAt(from, index);
          const label = `${day.slice(8, 10)}/${day.slice(5, 7)}`;
          return (
            <li
              key={day}
              className={cn(
                'flex aspect-square min-h-9 flex-col items-center justify-center rounded-sm text-tiny tabular-nums',
                answers === null && 'bg-border text-text-muted opacity-50',
                answers === 0 && 'border border-border-strong text-text-muted',
                answers !== null &&
                  answers > 0 &&
                  'bg-primary text-primary-fg print:bg-text print:text-surface',
              )}
            >
              <span className="font-semibold">{label.slice(0, 2)}</span>
              <span className="sr-only">
                {answers === null
                  ? t('report.dayBeforeJoin', { day: label })
                  : t('report.dayAnswers', { day: label, count: answers })}
              </span>
              {answers ? (
                <span aria-hidden className="leading-none">
                  {answers}
                </span>
              ) : null}
            </li>
          );
        })}
      </ol>
      <DayLegend />
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4 sm:p-5 print:break-inside-avoid print:p-3">
      <h2 className="text-h3">{title}</h2>
      {children}
    </section>
  );
}

function StudentReportBody({
  report,
  userId,
  insights,
}: {
  report: ClassReport;
  userId: string;
  insights: MemberInsights | undefined;
}) {
  const { t } = useTranslation('classes');
  const summary = summarizeClassReport(report);
  const row = summary.students.find(({ student }) => student.userId === userId);
  if (!row) {
    return (
      <EmptyState
        title={t('memberResults.notFound')}
        description={t('memberResults.notFoundHint')}
      />
    );
  }
  const { student } = row;
  const flagged = row.attention.length > 0;
  const work = report.assignments.flatMap((assignment, index) => {
    const cell = student.cells[index];
    return cell?.status ? [{ assignment, cell: { ...cell, status: cell.status } }] : [];
  });

  return (
    <article className="flex flex-col gap-5 print:gap-3">
      <ReportHeading
        eyebrow={t('studentReport.eyebrow')}
        title={student.displayName}
        meta={[
          t('studentReport.class', { name: report.className }),
          t('report.teacher', { name: report.teacherName }),
          t('report.range', { from: vnDay(report.from), to: vnDay(report.to), count: report.days }),
          t('studentReport.joined', { date: formatDate(student.joinedAt) }),
        ]}
      />

      <p
        className={cn(
          'rounded-xl border p-4 text-body leading-relaxed print:border-text print:bg-surface',
          flagged ? 'border-danger bg-danger-soft' : 'border-border bg-primary-soft',
        )}
      >
        <span className="font-semibold">{t('studentReport.summary')}: </span>
        {studentConclusion(t, row, summary, report.days)}
      </p>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 print:grid-cols-2">
        <Section title={t('studentReport.compareTitle')}>
          <Compare
            label={t('studentReport.metric.days')}
            mine={row.activeDays}
            median={summary.medianActiveDays}
            max={report.days}
            unit={t('studentReport.unit.days', { count: report.days })}
          />
          <Compare
            label={t('studentReport.metric.answers')}
            mine={row.answers}
            median={summary.medianAnswers}
            max={0}
            unit={t('studentReport.unit.answers')}
          />
          <Compare
            label={t('studentReport.metric.mastered')}
            mine={student.masteredWords}
            median={summary.medianMastered}
            max={report.wordTotal}
            unit={t('studentReport.unit.words', { count: report.wordTotal })}
          />
          <p className="text-tiny text-text-muted">{t('studentReport.medianHint')}</p>
        </Section>
        <Section title={t('studentReport.calendarTitle')}>
          <DayCalendar activity={student.activity} from={report.from} />
          <p className="text-small text-text-muted">
            {t('studentReport.time', { minutes: student.minutes, answers: row.answers })}
          </p>
        </Section>
      </div>

      <Section title={t('studentReport.workTitle', { done: row.submitted, due: row.due })}>
        {work.length === 0 ? (
          <p className="text-text-muted">{t('report.noAssignments')}</p>
        ) : (
          <table className="w-full border-collapse text-small">
            <thead>
              <tr className="border-b border-border-strong text-left text-text-muted">
                <th scope="col" className="py-2 pr-3 font-medium">
                  {t('studentReport.col.set')}
                </th>
                <th scope="col" className="py-2 pr-3 font-medium">
                  {t('studentReport.col.due')}
                </th>
                <th scope="col" className="py-2 pr-3 font-medium">
                  {t('studentReport.col.result')}
                </th>
                <th scope="col" className="py-2 text-right font-medium">
                  {t('studentReport.col.score')}
                </th>
              </tr>
            </thead>
            <tbody>
              {work.map(({ assignment, cell }) => (
                <tr key={assignment.id} className="border-b border-border last:border-b-0">
                  <th scope="row" className="py-2 pr-3 text-left font-medium wrap-anywhere">
                    {assignment.setTitle}
                  </th>
                  <td className="py-2 pr-3 whitespace-nowrap text-text-muted tabular-nums">
                    {assignment.dueAt ? formatDate(assignment.dueAt) : t('due.none')}
                  </td>
                  <td className="py-2 pr-3">
                    <ProgressLabel status={cell.status} />
                  </td>
                  <td className="py-2 text-right tabular-nums">
                    {cell.score === null ? '—' : `${cell.score}%`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Section>

      {insights && insights.hardWords.length > 0 ? (
        <Section title={t('studentReport.hardTitle')}>
          <ul className="grid grid-cols-1 gap-x-6 sm:grid-cols-2 print:grid-cols-2">
            {insights.hardWords.map((word) => (
              <li
                key={word.cardId}
                className="flex items-baseline justify-between gap-3 border-b border-border py-1.5"
              >
                <span className="min-w-0">
                  <span className="font-semibold">{word.term}</span>
                  <span className="text-text-muted"> · {word.definition}</span>
                </span>
                <span className="shrink-0 text-tiny text-text-muted tabular-nums">
                  {t('studentReport.lapses', { count: word.lapses })}
                </span>
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      <div className="hidden grid-cols-2 gap-8 pt-6 text-small print:grid">
        <p className="border-t border-text pt-2">{t('studentReport.signTeacher')}</p>
        <p className="border-t border-text pt-2">{t('studentReport.signParent')}</p>
      </div>
      <ReportFooter />
    </article>
  );
}

/** Báo cáo từng em cỡ A4 để gửi phụ huynh (issue #501). */
export function StudentReportView({ classId, userId }: { classId: string; userId: string }) {
  const { t } = useTranslation('classes');
  const searchParams = useSearchParams();
  const days = readRange(searchParams?.get('days'));
  usePrintLight();
  const report = useQuery({
    queryKey: classKeys.report(classId, days),
    queryFn: () => getClassReport(classId, days),
  });
  const insights = useQuery({
    queryKey: classKeys.memberInsights(classId, userId, days),
    queryFn: () => getMemberInsights(classId, userId, days),
  });
  const base = `/classes/${classId}/members/${userId}`;
  const pdfTarget = useRef<HTMLDivElement>(null);
  const student = report.data?.students.find((item) => item.userId === userId);

  let body;
  if (report.isPending) {
    body = (
      <LoadingState label={t('report.loading')}>
        <Skeleton className="h-20 w-2/3" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-64 w-full" />
      </LoadingState>
    );
  } else if (report.isError) {
    body =
      report.error instanceof HttpError && [403, 404].includes(report.error.status) ? (
        <EmptyState title={t('report.notFound')} description={t('report.notFoundHint')} />
      ) : (
        <ErrorState
          title={t('report.failed')}
          description={t('checkNetwork')}
          onRetry={() => void report.refetch()}
        />
      );
  } else {
    body = (
      <div ref={pdfTarget}>
        <StudentReportBody report={report.data} userId={userId} insights={insights.data} />
      </div>
    );
  }

  // Rộng bằng các trang khác; file PDF vẫn chụp ở bề rộng A4 cố định (`width: 800`).
  return (
    <div className="flex w-full flex-col gap-4">
      <div className="print:hidden">
        <BackLink href={base} label={t('studentReport.back')} />
      </div>
      <ReportToolbar
        range={
          <RangeSwitch
            className="w-full sm:w-auto"
            value={days}
            hrefFor={(next) => `${base}/report${next === 30 ? '?days=30' : ''}` as Route}
          />
        }
        pdf={
          student && insights.isSuccess && report.data
            ? {
                target: pdfTarget,
                fileName: `bao-cao-${slugify(student.displayName)}-${report.data.to}`,
                width: 800,
              }
            : null
        }
      />
      {body}
    </div>
  );
}
