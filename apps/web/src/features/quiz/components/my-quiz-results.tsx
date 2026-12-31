'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { paginationSchema, quizMark, type MyQuizResult } from '@vocab/shared';
import type { Route } from 'next';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import { BackLink } from '@/components/common/back-link';
import { EmptyState } from '@/components/common/empty-state';
import { ErrorState } from '@/components/common/error-state';
import { ListPager, ListPanel } from '@/components/common/list-panel';
import { LoadingState } from '@/components/common/loading-state';
import { PageHeader } from '@/components/common/page-header';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { HttpError } from '@/lib/http';
import { getMyQuizResult, listMyQuizResults, QUIZ_PAGE_SIZE, quizKeys } from '../api';
import { QuizResultCard } from './quiz-result-card';

const RECENT = 3;
const pageHref = (page: number) =>
  (page > 1 ? `/classes/quiz-results?page=${page}` : '/classes/quiz-results') as Route;

export function MyQuizResultsLoading() {
  const { t } = useTranslation('quiz');
  return (
    <LoadingState label={t('mine.loading')}>
      {Array.from({ length: 3 }, (_, index) => (
        <Skeleton key={index} className="h-16 w-full" />
      ))}
    </LoadingState>
  );
}

function ResultRows({ results }: { results: MyQuizResult[] }) {
  const { t, i18n } = useTranslation('quiz');
  const date = new Intl.DateTimeFormat(i18n.language, { dateStyle: 'short', timeStyle: 'short' });
  const number = new Intl.NumberFormat(i18n.language);
  return (
    <ul aria-label={t('mine.title')} className="flex flex-col">
      {results.map(({ id, title, teacherName, correct, total, submittedAt }) => (
        <li
          key={id}
          className="relative flex items-center gap-3 border-b border-border py-3 last:border-b-0 hover:bg-primary-soft/50"
        >
          <div className="flex min-w-0 flex-1 flex-col">
            <Link
              href={`/classes/quiz-results/${id}` as Route}
              className="flex min-h-11 items-center font-semibold wrap-anywhere hover:text-primary hover:underline after:absolute after:inset-0"
            >
              {title}
            </Link>
            <p className="text-small text-text-muted tabular-nums">
              {[
                teacherName,
                date.format(new Date(submittedAt)),
                t('result.score', { correct, total }),
              ].join(' · ')}
            </p>
          </div>
          <p className="text-h3 font-bold text-primary tabular-nums">
            <span className="sr-only">{t('entries.mark')} </span>
            {number.format(quizMark(correct, total))}
          </p>
        </li>
      ))}
    </ul>
  );
}

/** Vài bài gần nhất ở trang Lớp học. Chưa làm bài nào thì không chiếm chỗ. */
export function RecentQuizResults() {
  const { t } = useTranslation('quiz');
  const results = useQuery({
    queryKey: quizKeys.myResults(1, RECENT),
    queryFn: () => listMyQuizResults(1, RECENT),
  });
  if (results.isPending || (results.isSuccess && results.data.data.length === 0)) return null;
  return (
    <ListPanel
      title={t('mine.title')}
      count={results.data?.meta.total}

      actions={
        results.data && results.data.meta.total > RECENT ? (
          <Button asChild variant="ghost">
            <Link href="/classes/quiz-results">{t('mine.all')}</Link>
          </Button>
        ) : null
      }
    >
      {results.isError ? (
        <ErrorState
          title={t('mine.failed')}
          description={t('checkNetwork')}
          onRetry={() => void results.refetch()}
        />
      ) : (
        <ResultRows results={results.data.data} />
      )}
    </ListPanel>
  );
}

/** Mọi bài kiểm tra nhanh đã làm khi đang đăng nhập. */
export function MyQuizResults() {
  const { t } = useTranslation('quiz');
  const page = paginationSchema.shape.page
    .catch(1)
    .parse(useSearchParams().get('page') ?? undefined);
  const results = useQuery({
    queryKey: quizKeys.myResults(page, QUIZ_PAGE_SIZE),
    queryFn: () => listMyQuizResults(page, QUIZ_PAGE_SIZE),
    placeholderData: keepPreviousData,
  });

  let body;
  if (results.isPending) body = <MyQuizResultsLoading />;
  else if (results.isError) {
    body = (
      <ErrorState
        title={t('mine.failed')}
        description={t('checkNetwork')}
        onRetry={() => void results.refetch()}
      />
    );
  } else if (results.data.data.length === 0) {
    body = (
      <EmptyState
        title={t('mine.empty')}
        description={t('mine.emptyHint')}
        action={
          <Button asChild>
            <Link href="/quiz">{t('code.title')}</Link>
          </Button>
        }
      />
    );
  } else body = <ResultRows results={results.data.data} />;

  return (
    <>
      <BackLink href="/classes" label={t('list.back')} />
      <PageHeader title={t('mine.title')} description={t('mine.description')} />
      <ListPanel
        title={t('mine.title')}
        count={results.data?.meta.total}
        busy={results.isPlaceholderData}
        footer={
          results.data && results.data.meta.total > 0 ? (
            <ListPager
              page={page}
              pageSize={QUIZ_PAGE_SIZE}
              total={results.data.meta.total}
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

/** Xem lại một bài đã làm. */
export function MyQuizResultDetail({ id }: { id: string }) {
  const { t } = useTranslation('quiz');
  const result = useQuery({
    queryKey: quizKeys.myResult(id),
    queryFn: () => getMyQuizResult(id),
    // Giáo viên đóng phòng là có đáp án, nên quay lại tab thì hỏi lại.
    refetchOnWindowFocus: true,
    retry: (count, error) => !(error instanceof HttpError) && count < 2,
  });

  let body;
  if (result.isPending) body = <MyQuizResultsLoading />;
  else if (result.isError) {
    const missing = result.error instanceof HttpError && [403, 404].includes(result.error.status);
    body = missing ? (
      <EmptyState title={t('mine.missing')} description={t('mine.missingHint')} />
    ) : (
      <ErrorState
        title={t('mine.failed')}
        description={t('checkNetwork')}
        onRetry={() => void result.refetch()}
      />
    );
  } else {
    const { title, teacherName, name, termLang, defLang } = result.data;
    body = (
      <>
        <PageHeader title={title} description={t('room.teacher', { teacher: teacherName })} />
        <QuizResultCard
          name={name}
          termLang={termLang}
          defLang={defLang}
          result={result.data}
          checking={result.isFetching}
          onCheckAnswers={() => void result.refetch()}
        />
      </>
    );
  }
  return (
    <>
      <BackLink href="/classes/quiz-results" label={t('mine.back')} />
      {body}
    </>
  );
}
