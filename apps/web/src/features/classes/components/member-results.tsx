'use client';

import { matchesSearch } from '@vocab/shared';
import { useQuery } from '@tanstack/react-query';
import type { MemberResult } from '@vocab/shared';
import type { Route } from 'next';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { BackLink } from '@/components/common/back-link';
import { EmptyState } from '@/components/common/empty-state';
import { ErrorState } from '@/components/common/error-state';
import { LoadingState } from '@/components/common/loading-state';
import { ListNoMatch, ListPager, ListPanel, ListToolbar } from '@/components/common/list-panel';
import { PageHeader } from '@/components/common/page-header';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { FileText } from 'lucide-react';
import { HttpError } from '@/lib/http';
import { classKeys, getMember, getMemberInsights, listMemberResults } from '../api';
import { formatDate, formatDateTime } from '@/lib/format-date';
import { MemberInsights } from './member-insights';
import { RangeSwitch, readRange } from './range-switch';
import { ProgressLabel } from './status-label';
import { useTranslation } from 'react-i18next';

export const MEMBER_RESULTS_PAGE_SIZE = 10;

type Group = 'todo' | 'done' | 'missed';

const GROUP_OF: Record<MemberResult['progressStatus'], Group> = {
  todo: 'todo',
  in_progress: 'todo',
  submitted: 'done',
  late: 'done',
  missed: 'missed',
};

const isGroup = (value: string | null | undefined): value is Group =>
  value === 'todo' || value === 'done' || value === 'missed';

/** Một dòng bài: ở điện thoại xếp hai tầng, từ `sm` thành bốn cột thẳng hàng. */
function ResultRow({ classId, row }: { classId: string; row: MemberResult }) {
  const { t } = useTranslation(['classes', 'common']);
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 border-b border-border py-3 last:border-b-0 sm:grid-cols-[minmax(0,1fr)_150px_150px_80px] sm:px-3">
      <span className="col-span-2 flex min-w-0 flex-col sm:col-span-1">
        <Link
          href={`/classes/${classId}/assignments/${row.id}` as Route}
          className="inline-flex min-h-11 items-center font-semibold text-primary hover:underline"
          title={row.setTitle}
        >
          <span className="truncate">{row.setTitle}</span>
        </Link>
        <span className="text-small text-text-muted">
          {t(`common:modes.${row.mode}`)}
          {row.dueAt ? t('memberResults.dueSuffix', { date: formatDateTime(row.dueAt) }) : ''}
        </span>
      </span>
      <ProgressLabel status={row.progressStatus} />
      <span className="hidden text-small text-text-muted sm:block">
        {row.submission ? formatDateTime(row.submission.submittedAt) : '—'}
      </span>
      <span className="text-right font-semibold tabular-nums">
        {row.submission?.score != null ? `${row.submission.score}%` : '—'}
      </span>
    </li>
  );
}

export function MemberResults({ classId, userId }: { classId: string; userId: string }) {
  const { t } = useTranslation(['classes', 'common']);
  const router = useRouter();
  const searchParams = useSearchParams();
  const backHref = `/classes/${classId}` as Route;

  const member = useQuery({
    queryKey: classKeys.member(classId, userId),
    queryFn: () => getMember(classId, userId),
  });
  const results = useQuery({
    queryKey: classKeys.memberResults(classId, userId),
    queryFn: () => listMemberResults(classId, userId),
  });
  const days = readRange(searchParams?.get('days'));
  const insights = useQuery({
    queryKey: classKeys.memberInsights(classId, userId, days),
    queryFn: () => getMemberInsights(classId, userId, days),
  });

  const base = `/classes/${classId}/members/${userId}`;
  const pageParam = Number.parseInt(searchParams?.get('page') ?? '1', 10);
  const page = Number.isInteger(pageParam) && pageParam > 0 ? pageParam : 1;
  const rawStatus = searchParams?.get('status');
  const status = isGroup(rawStatus) ? rawStatus : undefined;
  const q = searchParams?.get('q')?.trim() ?? '';

  const hrefFor = (next: { status?: Group; q?: string; page?: number }): Route => {
    const params = new URLSearchParams();
    const nextStatus = 'status' in next ? next.status : status;
    const nextQ = 'q' in next ? next.q : q;
    const nextPage = next.page ?? 1;
    if (nextStatus) params.set('status', nextStatus);
    if (nextQ) params.set('q', nextQ);
    if (nextPage > 1) params.set('page', String(nextPage));
    if (days !== 7) params.set('days', String(days));
    const query = params.toString();
    return `${base}${query ? `?${query}` : ''}` as Route;
  };

  const go = (patch: { status?: Group; q?: string; page?: number }) => {
    router.push(hrefFor({ page: 1, ...patch }), { scroll: false });
  };

  if (member.isPending || results.isPending) {
    return (
      <LoadingState label={t('results.loadingStudents')}>
        <Skeleton className="h-10 w-1/2" />
        <Skeleton className="h-40 w-full" />
      </LoadingState>
    );
  }
  const missing = [member.error, results.error].some(
    (error) => error instanceof HttpError && [403, 404].includes(error.status),
  );
  if (missing) {
    return (
      <>
        <BackLink href={backHref} label={t('backToClass')} />
        <EmptyState
          title={t('memberResults.notFound')}
          description={t('memberResults.notFoundHint')}
        />
      </>
    );
  }
  if (member.isError || results.isError) {
    return (
      <>
        <BackLink href={backHref} label={t('backToClass')} />
        <ErrorState
          title={t('results.studentsFailed')}
          description={t('checkNetwork')}
          onRetry={() => {
            void member.refetch();
            void results.refetch();
          }}
        />
      </>
    );
  }

  const rows = results.data.data;
  const countOf = (group: Group) =>
    rows.filter(({ progressStatus }) => GROUP_OF[progressStatus] === group).length;

  const filtered = rows.filter((item) => {
    if (status && GROUP_OF[item.progressStatus] !== status) return false;
    if (q && !matchesSearch(item.setTitle, q)) return false;
    return true;
  });

  const total = filtered.length;
  const paged = filtered.slice(
    (page - 1) * MEMBER_RESULTS_PAGE_SIZE,
    page * MEMBER_RESULTS_PAGE_SIZE,
  );

  let listContent;
  if (filtered.length === 0) {
    listContent = (
      <ListNoMatch
        text={t('memberResults.noMatch', { q })}
        clearHref={hrefFor({ status: undefined, q: '', page: 1 })}
      />
    );
  } else {
    listContent = (
      <ul aria-label={t('memberResults.list')} className="flex flex-col">
        {paged.map((row) => (
          <ResultRow key={row.id} classId={classId} row={row} />
        ))}
      </ul>
    );
  }

  const lastStudiedAt = insights.data?.activity.lastStudiedAt;
  const joined = t('memberResults.joined', { date: formatDate(member.data.joinedAt) });
  let insightContent;
  if (insights.isPending) {
    insightContent = (
      <LoadingState label={t('profile.loading')}>
        <Skeleton className="h-24 w-full" />
      </LoadingState>
    );
  } else if (insights.isError) {
    insightContent = (
      <ErrorState
        title={t('profile.failed')}
        description={t('checkNetwork')}
        onRetry={() => void insights.refetch()}
      />
    );
  } else {
    insightContent = (
      <MemberInsights classId={classId} insights={insights.data} stats={member.data.stats} />
    );
  }

  return (
    <>
      <BackLink href={backHref} label={t('backToClass')} />
      <PageHeader
        title={member.data.displayName}
        description={
          insights.isSuccess
            ? `${joined} · ${
                lastStudiedAt
                  ? t('profile.lastStudied', { date: formatDateTime(lastStudiedAt) })
                  : t('profile.neverStudied')
              }`
            : joined
        }
      />
      {/* Bộ lọc ngày và nút báo cáo luôn hiện, kể cả trên điện thoại (không nhét vào menu). */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <RangeSwitch
          value={days}
          className="w-full sm:w-auto"
          hrefFor={(next) => {
            const params = new URLSearchParams(searchParams?.toString() ?? '');
            if (next === 7) params.delete('days');
            else params.set('days', String(next));
            const query = params.toString();
            return `${base}${query ? `?${query}` : ''}` as Route;
          }}
        />
        <Button asChild variant="secondary" className="w-full sm:w-auto">
          <Link href={`${base}/report${days === 30 ? '?days=30' : ''}` as Route}>
            <FileText aria-hidden className="size-4" />
            {t('studentReport.open')}
          </Link>
        </Button>
      </div>
      {insightContent}
      {rows.length === 0 ? (
        <EmptyState title={t('memberResults.empty')} description={t('memberResults.emptyHint')} />
      ) : (
        <div className="flex flex-col gap-4">
          <ListPanel
            title={t('memberResults.title')}
            count={rows.length}
            toolbar={
              <ListToolbar
                tabs={[
                  {
                    label: t('memberResults.all'),
                    href: hrefFor({ status: undefined, page: 1 }),
                    current: !status,
                    count: rows.length,
                  },
                  ...(['todo', 'done', 'missed'] as const).map((group) => ({
                    label: t(`memberResults.group.${group}`),
                    href: hrefFor({ status: group, page: 1 }),
                    current: status === group,
                    count: countOf(group),
                  })),
                ]}
                search={{
                  label: t('memberResults.searchPlaceholder'),
                  value: q,
                  onSearch: (newQ) => go({ q: newQ }),
                }}
              />
            }
            footer={
              total > 0 ? (
                <ListPager
                  page={page}
                  pageSize={MEMBER_RESULTS_PAGE_SIZE}
                  total={total}
                  hrefFor={(p) => hrefFor({ page: p })}
                />
              ) : null
            }
          >
            {listContent}
          </ListPanel>
        </div>
      )}
    </>
  );
}
