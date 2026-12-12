'use client';

import { useQuery } from '@tanstack/react-query';
import {
  paginationSchema,
  PROGRESS_STATUSES,
  progressStatusSchema,
  type Assignment,
  type AssignmentResult,
  type AssignmentSummary,
  type ProgressStatus,
  matchesSearch,
} from '@vocab/shared';
import {
  AlertCircle,
  Award,
  CalendarClock,
  CheckCircle2,
  Clock,
  Send,
  TriangleAlert,
} from 'lucide-react';
import type { Route } from 'next';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { BackLink } from '@/components/common/back-link';
import { EmptyState } from '@/components/common/empty-state';
import { ErrorState } from '@/components/common/error-state';
import { LoadingState } from '@/components/common/loading-state';
import { ListNoMatch, ListPager, ListPanel, ListToolbar } from '@/components/common/list-panel';
import {
  DataTableContainer,
  DataTableHeader,
  DataTableRow,
  DataTableCell,
} from '@/components/common/data-table';
import { PageHeader } from '@/components/common/page-header';
import { Skeleton } from '@/components/ui/skeleton';
import { HttpError } from '@/lib/http';
import {
  classKeys,
  getAssignmentSummary,
  listAssignmentResults,
  listAssignments,
  RESULTS_PAGE_SIZE,
} from '../api';
import { cn } from '@/lib/utils';
import { StatTile } from './stat-tile';
import { percent, PROGRESS_STATUS } from './status-label';
import { formatDateTime } from '../format';
import { AssignmentSentences } from './assignment-sentences';
import { useTranslation } from 'react-i18next';

/** Khung tiến độ nộp bài của cả lớp, cùng kiểu khung tiến độ ở trang làm bài của học sinh. */
function HandInPanel({
  summary,
  assignment,
}: {
  summary: AssignmentSummary;
  assignment: Assignment;
}) {
  const { t } = useTranslation(['classes', 'common']);
  const { memberCount, submittedCount, lateCount } = summary;
  const handedIn = submittedCount + lateCount;
  const modes = assignment.modes?.length ? assignment.modes : [assignment.mode];
  // Giờ mở trang, đủ để tô đỏ hạn đã qua; không cần cập nhật theo từng giây.
  const [now] = useState(() => Date.now());
  const overdue = assignment.dueAt !== null && Date.parse(assignment.dueAt) < now;
  return (
    <section
      aria-labelledby="hand-in-title"
      className="glass-surface flex flex-col gap-4 rounded-xl border border-border p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="hand-in-title" className="flex items-center gap-1.5 font-semibold">
          <Send aria-hidden className="size-5 shrink-0 text-primary" />
          {t('results.handedIn')}
        </h2>
        <span className="text-h3 font-bold tabular-nums">{`${handedIn}/${memberCount}`}</span>
      </div>
      <div
        role="progressbar"
        aria-labelledby="hand-in-title"
        aria-valuemin={0}
        aria-valuemax={memberCount}
        aria-valuenow={handedIn}
        className="h-2 w-full overflow-hidden rounded-full bg-border"
      >
        <div
          className="h-full w-full origin-left bg-primary transition-transform duration-base ease-standard"
          style={{ transform: `scaleX(${memberCount ? handedIn / memberCount : 0})` }}
        />
      </div>
      <p className="text-small text-text-muted">
        {memberCount
          ? t('results.percentStudents', { percent: percent(handedIn, memberCount) })
          : t('results.noStudents')}
      </p>
      <div className="flex flex-col gap-3 border-t border-border pt-3 text-small">
        <p className={cn('flex items-center gap-1.5', overdue ? 'text-danger' : 'text-text-muted')}>
          <CalendarClock aria-hidden className="size-4 shrink-0" />
          {t('dueLabel')}{' '}
          <span className="tabular-nums">
            {assignment.dueAt ? formatDateTime(assignment.dueAt) : t('results.noDueLower')}
          </span>
        </p>
        <ul aria-label={t('results.modeScores')} className="flex flex-wrap gap-1.5">
          {modes.map((mode) => (
            <li
              key={mode}
              className="rounded-full bg-primary-soft px-2.5 py-0.5 text-tiny font-medium text-primary"
            >
              {t(`common:modes.${mode}`)}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function SummaryStats({ summary }: { summary: AssignmentSummary }) {
  const { t } = useTranslation('classes');
  const { submittedCount, lateCount, missedCount, averageScore } = summary;
  return (
    <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <StatTile
        label={t('members.onTime')}
        value={String(submittedCount)}
        tone="text-success"
        icon={CheckCircle2}
        iconBg="bg-success-soft"
      />
      <StatTile
        label={t('results.late')}
        value={String(lateCount)}
        tone="text-warning"
        icon={Clock}
        iconBg="bg-warning-soft"
      />
      <StatTile
        label={t('results.missed')}
        value={String(missedCount)}
        tone="text-danger"
        icon={AlertCircle}
        iconBg="bg-danger-soft"
      />
      <StatTile
        label={t('results.average')}
        value={averageScore === null ? t('results.none') : `${averageScore}%`}
        note={t('results.averageNote')}
        tone="text-primary"
        icon={Award}
        iconBg="bg-primary-soft"
      />
    </dl>
  );
}

function HardWords({ summary }: { summary: AssignmentSummary }) {
  const { t } = useTranslation('classes');
  const { hardCards } = summary;
  return (
    <section
      aria-labelledby="hard-cards-title"
      className="glass-surface flex flex-col gap-4 rounded-xl border border-border p-4 sm:p-5"
    >
      <div className="flex items-center gap-3">
        <span
          aria-hidden
          className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-danger-soft text-danger"
        >
          <TriangleAlert className="size-5" />
        </span>
        <h2 id="hard-cards-title" className="text-h3">
          {t('results.hardWords')}
        </h2>
      </div>
      {hardCards.length === 0 ? (
        <p className="text-text-muted">{t('results.noWrong')}</p>
      ) : (
        <ol className="flex flex-col gap-2">
          {hardCards.map((card) => (
            <li
              key={card.cardId}
              className="flex flex-col gap-1 rounded-lg border border-border bg-surface px-3 py-2"
            >
              <span className="min-w-0 wrap-anywhere">
                <span className="font-semibold text-text">{card.term}</span>
                <span className="text-text-muted"> · {card.definition}</span>
              </span>
              <span className="text-small font-semibold text-danger tabular-nums">
                {t('results.wrongRatio', { wrong: card.wrongCount, attempts: card.attemptCount })}
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

const RESULT_GRID = 'minmax(180px, 1.2fr) 140px minmax(300px, 2fr) 180px';

function ResultRow({ classId, row }: { classId: string; row: AssignmentResult }) {
  const { t } = useTranslation(['classes', 'common']);
  const { label, icon: Icon, className } = PROGRESS_STATUS[row.progressStatus];
  return (
    <DataTableRow
      as="li"
      gridTemplateColumns={RESULT_GRID}
      className="items-center gap-4 py-3 hover:bg-primary-soft sm:px-3"
    >
      <DataTableCell className="flex min-w-0 flex-col">
        <Link
          href={`/classes/${classId}/members/${row.userId}` as Route}
          className="truncate font-semibold text-primary hover:underline"
          title={row.displayName}
        >
          {row.displayName}
        </Link>
      </DataTableCell>

      <DataTableCell className="flex items-center">
        <span className={cn('flex items-center gap-1.5 text-small font-medium', className)}>
          <Icon aria-hidden className="size-4 shrink-0" />
          <span>{t(label)}</span>
        </span>
      </DataTableCell>

      <DataTableCell className="flex items-center min-w-0 overflow-hidden">
        <div className="overflow-x-auto max-w-full py-1 scrollbar-thin">
          <ul
            aria-label={t('results.modeScores')}
            className="flex items-center gap-1.5 whitespace-nowrap"
          >
            {row.modeScores.map(({ mode, done, score }) => (
              <li
                key={mode}
                className={cn(
                  'shrink-0 rounded-md px-2 py-0.5 text-tiny font-medium transition-colors',
                  done
                    ? 'bg-primary-soft text-primary font-semibold'
                    : 'border border-border/70 bg-surface/50 text-text-muted',
                )}
              >
                {t(`common:modes.${mode}`)}
                {done ? (score === null ? ' ✓' : ` ${score}%`) : ' –'}
              </li>
            ))}
          </ul>
        </div>
      </DataTableCell>

      <DataTableCell align="right" className="text-small tabular-nums text-text-muted">
        {row.submission ? (
          <span className="font-medium text-text">
            {row.submission.score === null ? t('results.handedIn') : `${row.submission.score}%`} ·{' '}
            <span className="text-small font-normal text-text-muted">
              {formatDateTime(row.submission.submittedAt)}
            </span>
          </span>
        ) : (
          <span>{t('results.notSubmitted')}</span>
        )}
      </DataTableCell>
    </DataTableRow>
  );
}

const STATUS_FILTERS: (ProgressStatus | undefined)[] = [undefined, ...PROGRESS_STATUSES];

function ResultsList({ classId, assignmentId }: { classId: string; assignmentId: string }) {
  const { t } = useTranslation(['classes', 'common']);
  const searchParams = useSearchParams();
  const [studentQuery, setStudentQuery] = useState('');
  const page = paginationSchema.shape.page.catch(1).parse(searchParams?.get('page') ?? undefined);
  const parsedStatus = progressStatusSchema.safeParse(searchParams?.get('status'));
  const status = parsedStatus.success ? parsedStatus.data : undefined;
  const base = `/classes/${classId}/assignments/${assignmentId}`;
  const href = (next: { page?: number; status?: ProgressStatus }) => {
    const params = new URLSearchParams();
    if (next.status) params.set('status', next.status);
    if ((next.page ?? 1) > 1) params.set('page', String(next.page));
    const query = params.toString();
    return `${base}${query ? `?${query}` : ''}` as Route;
  };
  const results = useQuery({
    queryKey: classKeys.results(classId, assignmentId, page, status),
    queryFn: () => listAssignmentResults(classId, assignmentId, page, status),
  });

  if (results.isPending) {
    return (
      <LoadingState label={t('results.loadingStudents')}>
        <Skeleton className="h-40 w-full" />
      </LoadingState>
    );
  }
  if (results.isError) {
    return (
      <ErrorState
        title={t('results.studentsFailed')}
        description={t('checkNetwork')}
        onRetry={() => void results.refetch()}
      />
    );
  }

  const { data, meta } = results.data;
  const filteredData = studentQuery
    ? data.filter((row) => matchesSearch(row.displayName, studentQuery))
    : data;

  let body;
  if (data.length === 0) {
    body = status ? (
      <EmptyState
        title={t('results.noneInStatus')}
        description={t('results.noneInStatusHint', { status: t(PROGRESS_STATUS[status].label) })}
      />
    ) : (
      <EmptyState title={t('results.noStudents')} description={t('results.sendCode')} />
    );
  } else if (filteredData.length === 0) {
    body = (
      <ListNoMatch
        text={t('results.noMatch', { q: studentQuery })}
        clearHref={href({ status, page: 1 })}
      />
    );
  } else {
    body = (
      <DataTableContainer minWidth="min-w-[880px]">
        <DataTableHeader
          gridTemplateColumns={RESULT_GRID}
          columns={[
            { label: t('results.colStudent') },
            { label: t('results.colStatus') },
            { label: t('results.colModeScores') },
            { label: t('results.colSubmission'), align: 'right' },
          ]}
        />
        <ul aria-label={t('results.perStudentList')} className="flex flex-col">
          {filteredData.map((row) => (
            <ResultRow key={row.userId} classId={classId} row={row} />
          ))}
        </ul>
      </DataTableContainer>
    );
  }

  return (
    <ListPanel
      title={t('results.perStudent')}
      count={meta.total}
      toolbar={
        <ListToolbar
          tabs={STATUS_FILTERS.map((value) => ({
            label: value ? t(PROGRESS_STATUS[value].label) : t('results.all'),
            href: href({ status: value, page: 1 }),
            current: value === status,
          }))}
          search={{
            label: t('results.searchStudent'),
            value: studentQuery,
            onSearch: (q) => setStudentQuery(q),
          }}
        />
      }
      footer={
        meta.total > 0 ? (
          <ListPager
            page={meta.page}
            pageSize={RESULTS_PAGE_SIZE}
            total={meta.total}
            hrefFor={(next) => href({ page: next, status })}
          />
        ) : null
      }
    >
      {body}
    </ListPanel>
  );
}

export function AssignmentResults({
  classId,
  assignmentId,
}: {
  classId: string;
  assignmentId: string;
}) {
  const { t } = useTranslation(['classes', 'common']);
  const backHref = `/classes/${classId}` as Route;
  const assignments = useQuery({
    queryKey: classKeys.assignments(classId),
    queryFn: () => listAssignments(classId),
  });
  const summary = useQuery({
    queryKey: classKeys.summary(classId, assignmentId),
    queryFn: () => getAssignmentSummary(classId, assignmentId),
  });

  if (assignments.isPending || summary.isPending) {
    return (
      <LoadingState label={t('results.loading')}>
        <Skeleton className="h-10 w-2/3" />
        <Skeleton className="h-28 w-full" />
      </LoadingState>
    );
  }
  const assignment = assignments.data?.data.find((item) => item.id === assignmentId);
  const missing =
    (assignments.isSuccess && !assignment) ||
    (summary.error instanceof HttpError && [403, 404].includes(summary.error.status));
  if (missing) {
    return (
      <>
        <BackLink href={backHref} label={t('backToClass')} />
        <EmptyState title={t('results.notFound')} description={t('results.notFoundHint')} />
      </>
    );
  }
  if (assignments.isError || summary.isError || !assignment) {
    return (
      <>
        <BackLink href={backHref} label={t('backToClass')} />
        <ErrorState
          title={t('results.failed')}
          description={t('checkNetwork')}
          onRetry={() => {
            void assignments.refetch();
            void summary.refetch();
          }}
        />
      </>
    );
  }

  const modes = assignment.modes?.length ? assignment.modes : [assignment.mode];
  const modesText = modes.map((mode) => t(`common:modes.${mode}`)).join(', ');
  const dueText = assignment.dueAt
    ? t('results.dueLower', { date: formatDateTime(assignment.dueAt) })
    : t('results.noDueLower');

  return (
    <>
      <BackLink href={backHref} label={t('backToClass')} />
      <PageHeader title={assignment.setTitle} description={`${modesText} · ${dueText}`} />
      {/* Màn rộng: số liệu và bảng học sinh bên trái, tiến độ nộp và từ hay sai bên phải.
          Điện thoại: hai cột tan ra (`contents`), xếp tiến độ nộp, số liệu, bảng, từ hay sai. */}
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex flex-col gap-6 max-xl:contents xl:sticky xl:top-24 xl:order-2">
          <div className="max-xl:order-1">
            <HandInPanel summary={summary.data} assignment={assignment} />
          </div>
          <div className="max-xl:order-4">
            <HardWords summary={summary.data} />
          </div>
        </div>
        <div className="flex min-w-0 flex-col gap-6 max-xl:contents xl:order-1">
          <div className="max-xl:order-2">
            <SummaryStats summary={summary.data} />
          </div>
          <div className="min-w-0 max-xl:order-3">
            <ResultsList classId={classId} assignmentId={assignmentId} />
          </div>
          {modes.includes('SENTENCE') ? (
            <div className="min-w-0 max-xl:order-5">
              <AssignmentSentences classId={classId} assignmentId={assignmentId} />
            </div>
          ) : null}
        </div>
      </div>
    </>
  );
}
