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
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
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
  const created = new Intl.DateTimeFormat(i18n.language, {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(room.createdAt));
  const summary = [
    created,
    t('list.submitted', { done: room.submittedCount, count: room.entryCount }),
    room.averageScore === null
      ? null
      : t('list.average', {
          mark: new Intl.NumberFormat(i18n.language).format(quizMark(room.averageScore, 100)),
        }),
  ].filter(Boolean);
  return (
    <li className="relative flex items-center gap-3 border-b border-border py-3 last:border-b-0 hover:bg-primary-soft/50">
      <div className="flex min-w-0 flex-1 flex-col">
        <Link
          href={`/classes/quizzes/${room.id}` as Route}
          className="flex min-h-11 items-center font-semibold wrap-anywhere hover:text-primary hover:underline after:absolute after:inset-0"
        >
          {room.title}
        </Link>
        <p className="text-small text-text-muted tabular-nums">{summary.join(' · ')}</p>
      </div>
      <Badge tone={room.open ? 'success' : 'neutral'}>
        {t(room.open ? 'status.open' : 'status.closed')}
      </Badge>
      <span className="hidden font-mono text-primary sm:inline">{room.code}</span>
      <ChevronRight aria-hidden className="size-4 shrink-0 text-text-muted" />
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
        primaryAction={
          <Button onClick={() => setCreating(true)}>
            <Plus aria-hidden className="size-4" />
            {t('create.title')}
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
