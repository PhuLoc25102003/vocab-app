'use client';

import { GRADES, type PublicSeries, type PublicSetSummary } from '@vocab/shared';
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
import { SetCardsLoading, useCatalogLabel } from './set-cards';

const FOR_YOU_LIMIT = 4;
/** Cùng giới hạn với ô chọn Sách trong `explore-filters`. */
const BOOKS_LIMIT = 100;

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
  const { t } = useTranslation(['explore', 'sets']);
  return (
    <ul aria-label={t('filters.pickGrade')} className="grid grid-cols-4 gap-2 sm:flex sm:flex-wrap">
      {GRADES.map((option) => (
        <li key={option}>
          <Button
            variant="secondary"
            className="w-full max-sm:px-2"
            disabled={grade.pending}
            onClick={() =>
              grade.change(option).then(
                () => {
                  toast.success(t('filters.gradeSaved', { grade: option }));
                  onDone?.();
                },
                () => toast.error(t('filters.gradeFailed')),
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
  const { t } = useTranslation(['explore', 'sets']);
  const [changing, setChanging] = useState(false);
  const grade = gradeState.value;

  // Chưa có tài khoản thì bỏ mục gợi ý, phần còn lại của trang vẫn dùng được.
  if (grade === undefined) return null;

  if (!grade || changing) {
    return (
      <Section
        id="explore-pick-grade"
        title={t('filters.pickGrade')}
        hint={t('filters.pickGradeHint')}
      >
        <GradePicker grade={gradeState} onDone={() => setChanging(false)} />
      </Section>
    );
  }

  return (
    <Section
      id="explore-for-you"
      title={t('filters.forYou', { grade })}
      hint={t('filters.forYouHint', { grade })}
      action={
        <div className="flex items-center gap-1">
          <Button variant="ghost" onClick={() => setChanging(true)}>
            {t('filters.changeGrade')}
          </Button>
          <Button asChild variant="ghost">
            <Link href={exploreHref(list, params, { grade })}>
              {t('filters.seeAll')}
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
  const { t } = useTranslation(['explore', 'sets']);
  // Xếp theo số bài để các bài đầu sách của lớp đứng trước bộ chủ đề chung.
  const sets = usePublicSets({ page: 1, limit: FOR_YOU_LIMIT, q: '', sort: SERIES_SORT, grade });
  if (sets.isPending) return <SetCardsLoading count={FOR_YOU_LIMIT} />;
  if (sets.isError) {
    return (
      <ErrorState
        title={t('sets:loadFailed')}
        description={t('sets:checkNetwork')}
        onRetry={() => void sets.refetch()}
      />
    );
  }
  if (sets.data.data.length === 0) {
    return <p className="text-small text-text-muted">{t('filters.noFilterMatch')}</p>;
  }
  return renderSets(sets.data.data);
}

function BookCards({
  books,
  list,
  params,
}: {
  books: PublicSeries[];
  list: string;
  params: ExploreParams;
}) {
  const { t } = useTranslation('explore');
  const catalogLabel = useCatalogLabel();
  return (
    <SetCardList>
      {books.map((book) => {
        const label = catalogLabel(book);
        return (
          <SetCardShell
            key={`${book.ownerId}:${book.name}`}
            href={exploreHref(list, params, { series: book.name, owner: book.ownerId })}
            title={book.name}
            coverUrl={book.coverImageUrl}
            badge={
              label ? (
                <span className="rounded-sm bg-primary px-2 text-tiny font-medium text-primary-fg">
                  {label}
                </span>
              ) : undefined
            }
            count={
              <>
                <BookOpen aria-hidden className="size-4" />
                {t('filters.lessonCount', { count: book.setCount })}
              </>
            }
            footer={<span className="truncate">{book.ownerName}</span>}
          />
        );
      })}
    </SetCardList>
  );
}

/**
 * Các sách, tách giáo trình trung tâm khỏi chương trình ở trường. Bấm vào để xem các bài
 * theo đúng thứ tự. Nhóm chưa có sách nào thì ẩn.
 */
export function BooksSection({ list, params }: { list: string; params: ExploreParams }) {
  const { t } = useTranslation(['explore', 'sets']);
  // Cùng tham số với ô chọn Sách để dùng chung một lần tải.
  const series = usePublicSeries({ page: 1, limit: BOOKS_LIMIT });

  if (series.isPending) return <SetCardsLoading count={3} />;
  if (series.isError) {
    return (
      <ErrorState
        title={t('sets:loadFailed')}
        description={t('sets:checkNetwork')}
        onRetry={() => void series.refetch()}
      />
    );
  }

  const center = series.data.data.filter((book) => book.category === 'CENTER');
  const school = series.data.data.filter((book) => book.category !== 'CENTER');
  return (
    <>
      {center.length ? (
        <Section id="explore-center-books" title={t('filters.centerBooks')}>
          <BookCards books={center} list={list} params={params} />
        </Section>
      ) : null}
      {school.length ? (
        <Section id="explore-school-books" title={t('filters.schoolBooks')}>
          <BookCards books={school} list={list} params={params} />
        </Section>
      ) : null}
    </>
  );
}
