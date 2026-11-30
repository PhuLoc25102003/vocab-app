'use client';

import { GRADES, type PublicSetSummary } from '@vocab/shared';
import { BookOpen, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { ErrorState } from '@/components/common/error-state';
import { SetCardList, SetCardShell } from '@/components/common/set-card-shell';
import { Button } from '@/components/ui/button';
import { usePublicSeries, usePublicSets } from '../hooks/use-public-sets';
import { exploreHref, SERIES_SORT, type ExploreParams } from './explore-params';
import { SetCardsLoading } from './set-cards';

const FOR_YOU_LIMIT = 4;
const BOOKS_LIMIT = 12;

function Section({
  id,
  title,
  hint,
  action,
  children,
}: {
  id: string;
  title: string;
  hint?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
        <div className="flex min-w-0 flex-col">
          <h2 id={id} className="text-h3">
            {title}
          </h2>
          {hint ? <p className="text-small text-text-muted">{hint}</p> : null}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

/** Lớp của học sinh, trang ở `app/` đọc từ tài khoản rồi truyền vào. */
export interface ExploreGrade {
  /** `undefined` khi chưa tải xong hoặc không tải được tài khoản. */
  value: number | null | undefined;
  change: (grade: number) => Promise<void>;
  pending: boolean;
}

/** Hỏi lớp một lần, lưu vào tài khoản. */
function GradePicker({ grade, onDone }: { grade: ExploreGrade; onDone?: () => void }) {
  const { t } = useTranslation('sets');
  return (
    <ul aria-label={t('exploreFilters.pickGrade')} className="flex flex-wrap gap-2">
      {GRADES.map((option) => (
        <li key={option}>
          <Button
            variant="secondary"
            disabled={grade.pending}
            onClick={() =>
              grade.change(option).then(
                () => {
                  toast.success(t('exploreFilters.gradeSaved', { grade: option }));
                  onDone?.();
                },
                () => toast.error(t('exploreFilters.gradeFailed')),
              )
            }
          >
            {t('catalog.grade', { grade: option })}
          </Button>
        </li>
      ))}
    </ul>
  );
}

interface ForYouProps {
  grade: ExploreGrade;
  list: string;
  params: ExploreParams;
  renderSets: (sets: PublicSetSummary[]) => ReactNode;
}

/** Bộ hợp với lớp của học sinh. Chưa chọn lớp thì hỏi lớp. */
export function ForYouSection({ grade: gradeState, list, params, renderSets }: ForYouProps) {
  const { t } = useTranslation('sets');
  const [changing, setChanging] = useState(false);
  const grade = gradeState.value;

  // Chưa có tài khoản thì bỏ mục gợi ý, phần còn lại của trang vẫn dùng được.
  if (grade === undefined) return null;

  if (!grade || changing) {
    return (
      <Section
        id="explore-pick-grade"
        title={t('exploreFilters.pickGrade')}
        hint={t('exploreFilters.pickGradeHint')}
      >
        <GradePicker grade={gradeState} onDone={() => setChanging(false)} />
      </Section>
    );
  }

  return (
    <Section
      id="explore-for-you"
      title={t('exploreFilters.forYou', { grade })}
      hint={t('exploreFilters.forYouHint', { grade })}
      action={
        <div className="flex items-center gap-1">
          <Button variant="ghost" onClick={() => setChanging(true)}>
            {t('exploreFilters.changeGrade')}
          </Button>
          <Button asChild variant="ghost">
            <Link href={exploreHref(list, params, { grade })}>
              {t('exploreFilters.seeAll')}
              <ChevronRight aria-hidden className="size-4" />
            </Link>
          </Button>
        </div>
      }
    >
      <ForYouSets grade={grade} renderSets={renderSets} />
    </Section>
  );
}

function ForYouSets({
  grade,
  renderSets,
}: {
  grade: number;
  renderSets: ForYouProps['renderSets'];
}) {
  const { t } = useTranslation('sets');
  // Xếp theo số bài để các bài đầu sách của lớp đứng trước bộ chủ đề chung.
  const sets = usePublicSets({ page: 1, limit: FOR_YOU_LIMIT, q: '', sort: SERIES_SORT, grade });
  if (sets.isPending) return <SetCardsLoading count={FOR_YOU_LIMIT} />;
  if (sets.isError) {
    return (
      <ErrorState
        title={t('loadFailed')}
        description={t('checkNetwork')}
        onRetry={() => void sets.refetch()}
      />
    );
  }
  if (sets.data.data.length === 0) {
    return <p className="text-small text-text-muted">{t('exploreFilters.noFilterMatch')}</p>;
  }
  return renderSets(sets.data.data);
}

/** Các sách: bấm vào để xem các bài theo đúng thứ tự. Chưa có sách nào thì ẩn mục. */
export function BooksSection({ list, params }: { list: string; params: ExploreParams }) {
  const { t } = useTranslation('sets');
  const series = usePublicSeries({ page: 1, limit: BOOKS_LIMIT });

  if (series.isPending) {
    return (
      <Section id="explore-books" title={t('exploreFilters.books')}>
        <SetCardsLoading count={3} />
      </Section>
    );
  }
  if (series.isError) {
    return (
      <Section id="explore-books" title={t('exploreFilters.books')}>
        <ErrorState
          title={t('loadFailed')}
          description={t('checkNetwork')}
          onRetry={() => void series.refetch()}
        />
      </Section>
    );
  }
  if (series.data.data.length === 0) return null;

  return (
    <Section id="explore-books" title={t('exploreFilters.books')}>
      <SetCardList>
        {series.data.data.map((book) => (
          <SetCardShell
            key={`${book.ownerId}:${book.name}`}
            href={exploreHref(list, params, { series: book.name, owner: book.ownerId })}
            title={book.name}
            coverUrl={book.coverImageUrl}
            badge={
              book.grade ? (
                <span className="rounded-sm bg-primary px-2 text-tiny font-medium text-primary-fg">
                  {t('catalog.grade', { grade: book.grade })}
                </span>
              ) : undefined
            }
            count={
              <>
                <BookOpen aria-hidden className="size-4" />
                {t('exploreFilters.lessonCount', { count: book.setCount })}
              </>
            }
            footer={<span className="truncate">{book.ownerName}</span>}
          />
        ))}
      </SetCardList>
    </Section>
  );
}
