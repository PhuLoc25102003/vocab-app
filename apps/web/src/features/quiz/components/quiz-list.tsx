'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { paginationSchema, quizMark, type QuizRoom } from '@vocab/shared';
import { ChevronRight, Plus } from 'lucide-react';
import type { Route } from 'next';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BackLink } from '@/components/common/back-link';
import { EmptyState } from '@/components/common/empty-state';
import { ErrorState } from '@/components/common/error-state';
import { ListPager, ListPanel } from '@/components/common/list-panel';
import { LoadingState } from '@/components/common/loading-state';
import { PageHeader } from '@/components/common/page-header';
import { RowLines } from '@/components/common/row-lines';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDateTime } from '@/lib/format-date';
import type { Locale } from '@/lib/i18n/config';
import { listQuizRooms, QUIZ_PAGE_SIZE, quizKeys } from '../api';
import { CreateQuizDialog } from './create-quiz-dialog';

const pageHref = (page: number) =>
  (page > 1 ? `/classes/quizzes?page=${page}` : '/classes/quizzes') as Route;

export function QuizzesLoading() {
  const { t } = useTranslation('quiz');
  return (
    <LoadingState label={t('list.loading')}>
      {Array.from({ length: 3 }, (_, index) => (
        <Skeleton key={index} className="h-16 w-full" />
      ))}
    </LoadingState>
  );
}

function RoomRow({ room }: { room: QuizRoom }) {
  const { t, i18n } = useTranslation('quiz');
  const submitted = [
    t('list.submitted', { done: room.submittedCount, count: room.entryCount }),
    room.averageScore === null
      ? null
      : t('list.average', {
          mark: new Intl.NumberFormat(i18n.language).format(quizMark(room.averageScore, 100)),
        }),
  ].filter(Boolean);
  return (
    <li className="border-b border-border last:border-b-0">
      <Link
        href={`/classes/quizzes/${room.id}` as Route}
        className="flex min-h-16 items-center gap-3 py-2 hover:bg-primary-soft/50"
      >
        <RowLines
          title={<span className="font-semibold">{room.title}</span>}
          value={
            <Badge tone={room.open ? 'success' : 'neutral'}>
              {t(room.open ? 'status.open' : 'status.closed')}
            </Badge>
          }
          meta={formatDateTime(room.createdAt, i18n.language as Locale)}
          metaEnd={submitted.join(' · ')}
        />
        <span className="hidden font-mono text-primary sm:inline">{room.code}</span>
        <ChevronRight aria-hidden className="hidden size-4 shrink-0 text-text-muted sm:block" />
      </Link>
    </li>
  );
}

/** Các phòng kiểm tra giáo viên đã tạo. */
export function QuizList() {
  const { t } = useTranslation('quiz');
  const page = paginationSchema.shape.page
    .catch(1)
    .parse(useSearchParams().get('page') ?? undefined);
  const [creating, setCreating] = useState(false);
  const rooms = useQuery({
    queryKey: quizKeys.list(page),
    queryFn: () => listQuizRooms(page),
    placeholderData: keepPreviousData,
  });

  let body;
  if (rooms.isPending) body = <QuizzesLoading />;
  else if (rooms.isError) {
    body = (
      <ErrorState
        title={t('list.failed')}
        description={t('checkNetwork')}
        onRetry={() => void rooms.refetch()}
      />
    );
  } else if (rooms.data.data.length === 0) {
    body = <EmptyState title={t('list.empty')} description={t('list.emptyHint')} />;
  } else {
    body = (
      <ul aria-label={t('list.title')} className="flex flex-col">
        {rooms.data.data.map((room) => (
          <RoomRow key={room.id} room={room} />
        ))}
      </ul>
    );
  }

  return (
    <>
      <BackLink href="/classes" label={t('list.back')} />
      <PageHeader
        title={t('list.title')}
        description={t('list.description')}
        actions={
          <Button onClick={() => setCreating(true)}>
            <Plus aria-hidden className="size-4" />
            {t('create.submit')}
          </Button>
        }
      />
      {creating ? <CreateQuizDialog open onOpenChange={setCreating} /> : null}
      <ListPanel
        title={t('list.rooms')}
        count={rooms.data?.meta.total}
        busy={rooms.isPlaceholderData}
        footer={
          rooms.data && rooms.data.meta.total > 0 ? (
            <ListPager
              page={page}
              pageSize={QUIZ_PAGE_SIZE}
              total={rooms.data.meta.total}
              hrefFor={pageHref}
            />
          ) : null
        }
      >
        {body}
      </ListPanel>
    </>
  );
}
