'use client';

import { useQuery } from '@tanstack/react-query';
import { summarizeClassReport, type ClassReport } from '@vocab/shared';
import {
  AlertTriangle,
  BookCheck,
  CalendarDays,
  CircleCheck,
  ClipboardCheck,
  FileSpreadsheet,
  Printer,
  FileDown,
} from 'lucide-react';
import type { Route } from 'next';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useRef, useState, type ReactNode, type RefObject } from 'react';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import { BackLink } from '@/components/common/back-link';
import { EmptyState } from '@/components/common/empty-state';
import { ErrorState } from '@/components/common/error-state';
import { LoadingState } from '@/components/common/loading-state';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { HttpError } from '@/lib/http';
import { trackUsage } from '@/lib/usage';
import { cn } from '@/lib/utils';
import { classKeys, getClassReport } from '../api';
import { formatDate } from '@/lib/format-date';
import { attentionText } from '../report-text';
import { downloadReportPdf } from '../report-pdf';
import { downloadClassReport, slugify } from '../report-xlsx';
import { RangeSwitch, readRange } from './range-switch';
import { DayLegend, DayStrip, Meter, usePrintLight } from './report-parts';
import { StatTile } from './stat-tile';

const vnDay = (day: string) => `${day.slice(8, 10)}/${day.slice(5, 7)}/${day.slice(0, 4)}`;

/** Đầu báo cáo: tên lớp, giáo viên, khoảng ngày. Dùng chung cho báo cáo lớp và từng em. */
export function ReportHeading({
  eyebrow,
  title,
  meta,
}: {
  eyebrow: string;
  title: string;
  meta: string[];
}) {
  return (
    <header className="flex flex-col gap-1 border-b border-border pb-4">
      <p className="text-small font-semibold tracking-wide text-primary uppercase print:text-text">
        {eyebrow}
      </p>
      <h1 className="text-h1 leading-tight wrap-anywhere">{title}</h1>
      <p className="flex flex-wrap gap-x-3 gap-y-1 text-small text-text-muted">
        {meta.map((item) => (
          <span key={item}>{item}</span>
        ))}
      </p>
    </header>
  );
}

/** Thanh công cụ trên màn hình (không in): chọn khoảng ngày, xuất Excel, in. */
export function ReportToolbar({
  range,
  onExcel,
  exporting,
  pdf,
}: {
  range: ReactNode;
  onExcel?: () => void;
  exporting?: boolean;
  /** Phần báo cáo cần chụp và tên file; chưa có dữ liệu thì ẩn nút. */
  pdf?: { target: RefObject<HTMLElement | null>; fileName: string; width?: number } | null;
}) {
  const { t } = useTranslation('classes');
  const [saving, setSaving] = useState(false);
  const savePdf = async () => {
    const element = pdf?.target.current;
    if (!element || !pdf) return;
    setSaving(true);
    trackUsage('PRINT_REPORT');
    try {
      await downloadReportPdf(element, pdf.fileName, pdf.width);
    } catch {
      toast.error(t('report.pdfFailed'));
    } finally {
      setSaving(false);
    }
  };
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between print:hidden">
      {range}
      {/* Điện thoại: các nút chia đều một hàng; màn rộng: nằm bên phải. */}
      <div className="flex gap-2 [&>button]:min-w-0 [&>button]:flex-1 [&>button]:px-3 sm:[&>button]:flex-none sm:[&>button]:px-4">
        {onExcel ? (
          <Button variant="secondary" onClick={onExcel} loading={exporting}>
            <FileSpreadsheet aria-hidden className="size-4" />
            {t('report.excel')}
          </Button>
        ) : null}
        <Button
          variant="secondary"
          onClick={() => {
            trackUsage('PRINT_REPORT');
            window.print();
          }}
        >
          <Printer aria-hidden className="size-4" />
          {t('report.print')}
        </Button>
        {pdf ? (
          <Button onClick={() => void savePdf()} loading={saving}>
            <FileDown aria-hidden className="size-4" />
            {t('report.pdf')}
          </Button>
        ) : null}
      </div>
    </div>
  );
}

export function ReportFooter() {
  const { t } = useTranslation('classes');
  return (
    <p className="hidden border-t border-border pt-3 text-tiny text-text-muted print:block">
      {t('report.printedOn', { date: formatDate(new Date().toISOString()) })}
    </p>
  );
}

function ReportBody({ classId, report }: { classId: string; report: ClassReport }) {
  const { t } = useTranslation('classes');
  const summary = summarizeClassReport(report);
  const flagged = summary.students.filter(({ attention }) => attention.length > 0);
  const memberHref = (userId: string) =>
    `/classes/${classId}/members/${userId}/report${report.days === 30 ? '?days=30' : ''}` as Route;
  const totalDue = summary.students.reduce((sum, row) => sum + row.due, 0);
  const totalIn = summary.students.reduce((sum, row) => sum + row.submitted, 0);

  return (
    <article className="flex flex-col gap-6 print:gap-4">
      <ReportHeading
        eyebrow={t('report.eyebrow')}
        title={report.className}
        meta={[
          t('report.teacher', { name: report.teacherName }),
          t('report.range', { from: vnDay(report.from), to: vnDay(report.to), count: report.days }),
          t('report.students', { count: report.students.length }),
        ]}
      />

      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label={t('report.kpi.handIn')}
          value={summary.handInRate === null ? '—' : `${summary.handInRate}%`}
          note={
            totalDue
              ? t('report.kpi.handInNote', { done: totalIn, due: totalDue })
              : t('report.kpi.noDue')
          }
          icon={ClipboardCheck}
          iconBg="bg-primary-soft"
          tone="text-primary"
        />
        <StatTile
          label={t('report.kpi.medianDays')}
          value={`${summary.medianActiveDays}/${report.days}`}
          note={t('report.kpi.medianNote')}
          icon={CalendarDays}
          iconBg="bg-primary-soft"
          tone="text-primary"
        />
        <StatTile
          label={t('report.kpi.medianMastered')}
          value={`${summary.medianMastered}/${report.wordTotal}`}
          note={t('report.kpi.masteredNote')}
          icon={BookCheck}
          iconBg="bg-success-soft"
          tone="text-success"
        />
        <StatTile
          label={t('report.kpi.attention')}
          value={t('report.kpi.attentionValue', { count: summary.attentionCount })}
          note={t('report.kpi.attentionNote')}
          icon={AlertTriangle}
          iconBg={summary.attentionCount ? 'bg-danger-soft' : 'bg-success-soft'}
          tone={summary.attentionCount ? 'text-danger' : 'text-success'}
        />
      </dl>

      <section
        aria-labelledby="report-attention"
        className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4 sm:p-5 print:break-inside-avoid"
      >
        <h2 id="report-attention" className="flex items-center gap-2 text-h3">
          {t('report.attentionTitle')}
          <span className="text-body font-normal text-text-muted tabular-nums">
            ({flagged.length})
          </span>
        </h2>
        {flagged.length === 0 ? (
          <p className="flex items-center gap-2 text-success">
            <CircleCheck aria-hidden className="size-5" />
            {t('report.noAttention')}
          </p>
        ) : (
          <>
            <p className="text-small text-text-muted">{t('report.attentionHint')}</p>
            <ul className="flex flex-col">
              {flagged.map((row) => (
                <li
                  key={row.student.userId}
                  className="flex flex-col gap-1 border-b border-border py-2.5 last:border-b-0 sm:flex-row sm:items-start sm:gap-4"
                >
                  <Link
                    href={memberHref(row.student.userId)}
                    className="flex min-h-11 shrink-0 items-center font-semibold text-text underline-offset-4 hover:underline sm:w-48"
                  >
                    {row.student.displayName}
                  </Link>
                  <ul className="flex flex-col gap-1 sm:py-2.5">
                    {row.attention.map((reason) => (
                      <li key={reason.kind} className="flex items-start gap-2 text-small text-text">
                        <AlertTriangle
                          aria-hidden
                          className="mt-0.5 size-4 shrink-0 text-danger print:text-text"
                        />
                        {attentionText(t, reason, report.days)}
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      <section
        aria-labelledby="report-students"
        className="flex min-w-0 flex-col gap-3 rounded-xl border border-border bg-surface p-4 sm:p-5"
      >
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h2 id="report-students" className="text-h3">
            {t('report.studentsTitle')}
          </h2>
          <DayLegend />
        </div>
        <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0 print:overflow-visible">
          <table className="w-full min-w-[720px] border-collapse text-small print:min-w-0">
            <thead>
              <tr className="border-b border-border-strong text-left text-text-muted">
                <th scope="col" className="sticky left-0 bg-surface py-2 pr-3 font-medium">
                  {t('report.col.student')}
                </th>
                <th scope="col" className="w-[34%] py-2 pr-3 font-medium">
                  {t('report.col.activeDays')}
                </th>
                <th scope="col" className="w-[18%] py-2 pr-3 font-medium">
                  {t('report.col.handedIn')}
                </th>
                <th scope="col" className="py-2 pr-3 text-right font-medium">
                  {t('report.col.mastered')}
                </th>
                <th scope="col" className="py-2 pr-3 text-right font-medium">
                  {t('report.col.average')}
                </th>
                <th scope="col" className="py-2 text-right font-medium">
                  {t('report.col.lastStudied')}
                </th>
              </tr>
            </thead>
            <tbody>
              {summary.students.map((row) => {
                const flaggedRow = row.attention.length > 0;
                return (
                  <tr
                    key={row.student.userId}
                    className="border-b border-border align-middle last:border-b-0 print:break-inside-avoid"
                  >
                    <th
                      scope="row"
                      className="sticky left-0 bg-surface py-2 pr-3 text-left font-medium"
                    >
                      <Link
                        href={memberHref(row.student.userId)}
                        className="flex min-h-11 items-center gap-1.5 underline-offset-4 hover:underline"
                      >
                        {flaggedRow ? (
                          <>
                            <AlertTriangle
                              aria-hidden
                              className="size-4 shrink-0 text-danger print:text-text"
                            />
                            <span className="sr-only">{t('report.flagged')}</span>
                          </>
                        ) : null}
                        <span className="max-w-40 truncate" title={row.student.displayName}>
                          {row.student.displayName}
                        </span>
                      </Link>
                    </th>
                    <td className="py-2 pr-3">
                      <div className="flex items-center gap-2">
                        <DayStrip
                          className="flex-1"
                          activity={row.student.activity}
                          from={report.from}
                          summary={t('report.daysSummary', {
                            active: row.activeDays,
                            eligible: row.eligibleDays,
                          })}
                        />
                        <span
                          aria-hidden
                          className={cn(
                            'w-11 shrink-0 text-right font-semibold tabular-nums',
                            row.activeDays === 0 && 'text-danger print:text-text',
                          )}
                        >
                          {row.activeDays}/{row.eligibleDays}
                        </span>
                      </div>
                    </td>
                    <td className="py-2 pr-3">
                      {row.due === 0 ? (
                        <span className="text-text-muted">{t('report.noDueShort')}</span>
                      ) : (
                        <div className="flex flex-col gap-1">
                          <span className="flex items-baseline justify-between gap-2 tabular-nums">
                            <span className="font-semibold">
                              {row.submitted}/{row.due}
                            </span>
                            {row.missed ? (
                              <span className="text-tiny font-medium text-danger print:text-text">
                                {t('report.missedShort', { count: row.missed })}
                              </span>
                            ) : null}
                          </span>
                          <Meter
                            value={row.submitted}
                            max={row.due}
                            tone={row.missed ? 'bg-danger' : 'bg-success'}
                          />
                        </div>
                      )}
                    </td>
                    <td className="py-2 pr-3 text-right tabular-nums">
                      {row.student.masteredWords}
                      <span className="text-text-muted">/{report.wordTotal}</span>
                    </td>
                    <td className="py-2 pr-3 text-right tabular-nums">
                      {row.averageScore === null ? '—' : `${row.averageScore}%`}
                    </td>
                    <td className="py-2 text-right text-text-muted tabular-nums">
                      {row.student.lastStudiedAt
                        ? formatDate(row.student.lastStudiedAt)
                        : t('report.never')}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
      <ReportFooter />
    </article>
  );
}

/** Báo cáo lớp (issue #501): bằng chứng em nào học, em nào không, so với cả lớp. */
export function ClassReportView({ classId }: { classId: string }) {
  const { t } = useTranslation('classes');
  const searchParams = useSearchParams();
  const days = readRange(searchParams?.get('days'));
  const [exporting, setExporting] = useState(false);
  usePrintLight();
  const pdfTarget = useRef<HTMLDivElement>(null);
  const report = useQuery({
    queryKey: classKeys.report(classId, days),
    queryFn: () => getClassReport(classId, days),
  });

  const back = (
    <div className="print:hidden">
      <BackLink href={`/classes/${classId}?tab=progress`} label={t('backToClass')} />
    </div>
  );
  const toolbar = (
    <ReportToolbar
      range={
        <RangeSwitch
          className="w-full sm:w-auto"
          value={days}
          hrefFor={(next) => `/classes/${classId}/report${next === 30 ? '?days=30' : ''}` as Route}
        />
      }
      exporting={exporting}
      pdf={
        report.isSuccess && report.data.students.length > 0
          ? {
              target: pdfTarget,
              fileName: `bao-cao-${slugify(report.data.className)}-${report.data.to}`,
            }
          : null
      }
      onExcel={
        report.isSuccess
          ? () => {
              setExporting(true);
              trackUsage('EXPORT_XLSX');
              void downloadClassReport(report.data, t).finally(() => setExporting(false));
            }
          : undefined
      }
    />
  );

  let body;
  if (report.isPending) {
    body = (
      <LoadingState label={t('report.loading')}>
        <Skeleton className="h-20 w-2/3" />
        <Skeleton className="h-28 w-full" />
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
  } else if (report.data.students.length === 0) {
    body = (
      <EmptyState title={t('classProgress.noStudents')} description={t('report.noStudentsHint')} />
    );
  } else {
    body = (
      <div ref={pdfTarget}>
        <ReportBody classId={classId} report={report.data} />
      </div>
    );
  }

  return (
    <>
      {back}
      {toolbar}
      {body}
    </>
  );
}
