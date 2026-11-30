'use client';

import type { Route } from 'next';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import type { ReactNode } from 'react';
import type { PublicSetSummary } from '@vocab/shared';
import { ChevronLeft } from 'lucide-react';
import { EmptyState } from '@/components/common/empty-state';
import { ErrorState } from '@/components/common/error-state';
import { Pagination } from '@/components/common/pagination';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import { usePublicSets } from '../hooks/use-public-sets';
import { ExploreCardActionsDropdown, ExploreContextMenuContent } from './explore-card-menu';
import { ExploreFilters } from './explore-filters';
import {
  CLEARED,
  exploreHref,
  isFiltered,
  readExploreParams,
  SERIES_SORT,
  SORT_OPTIONS,
  type ExploreParams,
} from './explore-params';
import { BooksSection, ForYouSection, type ExploreGrade } from './explore-sections';
import { SetCardGrid, SetCardsLoading } from './set-cards';
import { SetSearchForm } from './set-search-form';
import { useTranslation } from 'react-i18next';

export const EXPLORE_PAGE_SIZE = 20;

type ExploreAudience = 'member' | 'guest';

const AUDIENCE_PATHS: Record<ExploreAudience, { list: string; set: (id: string) => Route }> = {
  member: { list: '/explore', set: (id) => `/sets/${id}?from=explore` as Route },
  guest: { list: '/public/explore', set: (id) => `/public/sets/${id}` as Route },
};

export interface ExploreSetsProps {
  audience?: ExploreAudience;
  renderActions?: (set: PublicSetSummary) => ReactNode;
  renderContextMenu?: (set: PublicSetSummary) => ReactNode;
  /** Lớp của học sinh để hiện mục "Dành cho lớp của bạn". Khách không có. */
  grade?: ExploreGrade;
}

export function ExploreSets({
  audience = 'member',
  renderActions,
  renderContextMenu,
  grade,
}: ExploreSetsProps) {
  const { t } = useTranslation('sets');
  const paths = AUDIENCE_PATHS[audience];
  const router = useRouter();
  const params = readExploreParams(useSearchParams());
  const filtered = isFiltered(params);

  const renderSets = (sets: PublicSetSummary[]) => (
    <SetCardGrid
      sets={sets}
      variant="community"
      hrefFor={paths.set}
      renderActions={
        renderActions ??
        ((set) => (
          <ExploreCardActionsDropdown set={set} href={paths.set(set.id)} audience={audience} />
        ))
      }
      renderContextMenu={
        renderContextMenu ??
        ((set) => (
          <ExploreContextMenuContent set={set} href={paths.set(set.id)} audience={audience} />
        ))
      }
    />
  );

  if (params.series) {
    return <BookView params={params} list={paths.list} renderSets={renderSets} />;
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
          <div className="min-w-0 flex-1">
            <SetSearchForm
              id="explore-search"
              value={params.q}
              onSearch={(q) => router.push(exploreHref(paths.list, params, { q }))}
            />
          </div>
          <div className="w-full shrink-0 sm:w-52">
            <Select
              aria-label={t('explore.sort')}
              value={params.sort}
              onChange={(event) =>
                router.push(exploreHref(paths.list, params, { sort: event.target.value }))
              }
            >
              {SORT_OPTIONS.map(({ value, label }) => (
                <option key={value} value={value}>
                  {t(label)}
                </option>
              ))}
            </Select>
          </div>
        </div>
        <ExploreFilters list={paths.list} params={params} />
      </div>

      {!filtered && params.page === 1 ? (
        <>
          {grade ? (
            <ForYouSection
              grade={grade}
              list={paths.list}
              params={params}
              renderSets={renderSets}
            />
          ) : null}
          <BooksSection list={paths.list} params={params} />
        </>
      ) : null}

      <section aria-labelledby="explore-results" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="explore-results" className="text-h3">
            {filtered ? t('exploreFilters.results') : t('exploreFilters.allSets')}
          </h2>
          {filtered ? (
            <Button asChild variant="ghost">
              <Link href={exploreHref(paths.list, params, CLEARED)}>
                {t('exploreFilters.clear')}
              </Link>
            </Button>
          ) : null}
        </div>
        <ExploreResults params={params} list={paths.list} renderSets={renderSets} />
      </section>
    </div>
  );
}

/** Một sách: các bài xếp theo số bài. */
function BookView({
  params,
  list,
  renderSets,
}: {
  params: ExploreParams;
  list: string;
  renderSets: (sets: PublicSetSummary[]) => ReactNode;
}) {
  const { t } = useTranslation('sets');
  const bookParams = { ...params, sort: SERIES_SORT };
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col items-start gap-1">
        <Button asChild variant="ghost" className="-ml-3">
          <Link href={exploreHref(list, params, CLEARED)}>
            <ChevronLeft aria-hidden className="size-4" />
            {t('exploreFilters.backToAll')}
          </Link>
        </Button>
        <h2 className="text-h2 wrap-anywhere">{params.series}</h2>
        <p className="text-small text-text-muted">{t('exploreFilters.bookLessons')}</p>
      </div>
      <ExploreResults params={bookParams} list={list} renderSets={renderSets} />
    </div>
  );
}

function ExploreResults({
  params,
  list,
  renderSets,
}: {
  params: ExploreParams;
  list: string;
  renderSets: (sets: PublicSetSummary[]) => ReactNode;
}) {
  const { t } = useTranslation('sets');
  const { q, sort, page, grade, topic, category, series, owner } = params;
  const sets = usePublicSets({
    page,
    limit: EXPLORE_PAGE_SIZE,
    q,
    sort,
    grade,
    topic,
    category,
    series,
    ownerId: owner,
  });

  if (sets.isPending) {
    return <SetCardsLoading count={6} />;
  }
  if (sets.isError) {
    return (
      <ErrorState
        title={t('loadFailed')}
        description={t('checkNetwork')}
        onRetry={() => void sets.refetch()}
      />
    );
  }

  const { data, meta } = sets.data;
  if (meta.total === 0) {
    if (q) {
      return (
        <EmptyState
          title={t('noMatch')}
          description={t('explore.noMatch', { q })}
          action={
            <Button asChild variant="secondary">
              <Link href={exploreHref(list, params, CLEARED)}>{t('seeAll')}</Link>
            </Button>
          }
        />
      );
    }
    if (isFiltered(params)) {
      return (
        <EmptyState
          title={t('noMatch')}
          description={t('exploreFilters.noFilterMatch')}
          action={
            <Button asChild variant="secondary">
              <Link href={exploreHref(list, params, CLEARED)}>{t('exploreFilters.clear')}</Link>
            </Button>
          }
        />
      );
    }
    return <EmptyState title={t('explore.empty')} description={t('explore.emptyHint')} />;
  }
  if (data.length === 0) {
    return (
      <EmptyState
        title={t('pageEmpty')}
        description={t('explore.pageEmptyHint')}
        action={
          <Button asChild variant="secondary">
            <Link href={exploreHref(list, params, {})}>{t('firstPage')}</Link>
          </Button>
        }
      />
    );
  }

  return (
    <>
      {renderSets(data)}
      <Pagination
        page={meta.page}
        pageCount={Math.ceil(meta.total / meta.limit)}
        hrefFor={(target) => exploreHref(list, params, { page: target })}
      />
    </>
  );
}
