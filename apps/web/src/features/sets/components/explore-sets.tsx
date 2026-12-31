'use client';

import type { Route } from 'next';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import type { ReactNode } from 'react';
import type { PublicSetSummary } from '@vocab/shared';
import { BackLink } from '@/components/common/back-link';
import { EmptyState } from '@/components/common/empty-state';
import { ErrorState } from '@/components/common/error-state';
import { Pagination } from '@/components/common/pagination';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { usePublicSets } from '../hooks/use-public-sets';
import { SetCardMenu } from './set-menu';
import { ExploreFilters } from './explore-filters';
import {
  CLEARED,
  exploreHref,
  isFiltered,
  readExploreParams,
  SERIES_SORT,
  type ExploreParams,
} from './explore-params';
import { BooksSection, ForYouSection, type ExploreGrade } from './explore-sections';
import { SetCardGrid, SetCardsLoading } from './set-cards';
import { SetSearchForm } from './set-search-form';
import { TrySetBanner } from './try-set-banner';
import { useTranslation } from 'react-i18next';

export const EXPLORE_PAGE_SIZE = 20;

type ExploreAudience = 'member' | 'guest';

const AUDIENCE_PATHS: Record<ExploreAudience, { list: string; set: (id: string) => Route }> = {
  member: { list: '/explore', set: (id) => `/sets/${id}?from=explore` as Route },
  guest: { list: '/public/explore', set: (id) => `/public/sets/${id}` as Route },
};

const publicSetParams = ({ owner, ...params }: ExploreParams) => ({
  ...params,
  limit: EXPLORE_PAGE_SIZE,
  ownerId: owner,
});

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
  const { t } = useTranslation(['sets', 'explore']);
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
          <SetCardMenu
            variant="dropdown"
            set={set}
            owner={false}
            href={paths.set(set.id)}
            audience={audience}
          />
        ))
      }
      renderContextMenu={
        renderContextMenu ??
        ((set) => (
          <SetCardMenu
            variant="context"
            set={set}
            owner={false}
            href={paths.set(set.id)}
            audience={audience}
          />
        ))
      }
    />
  );

  if (params.series) {
    return <BookView params={params} list={paths.list} renderSets={renderSets} />;
  }

  return (
    <div className="flex flex-col gap-6">
      {audience === 'guest' && !filtered && params.page === 1 ? <GuestTry params={params} /> : null}
      <div className="flex flex-col gap-3">
        <SetSearchForm
          id="explore-search"
          value={params.q}
          onSearch={(q) => router.push(exploreHref(paths.list, params, { q }))}
        />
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
            {filtered ? t('explore:filters.results') : t('explore:filters.allSets')}
          </h2>
          {filtered ? (
            <Button asChild variant="ghost">
              <Link href={exploreHref(paths.list, params, CLEARED)}>
                {t('explore:filters.clear')}
              </Link>
            </Button>
          ) : null}
        </div>
        <ExploreResults params={params} list={paths.list} renderSets={renderSets} />
      </section>
    </div>
  );
}

/** Dùng lại đúng danh sách đang hiện bên dưới nên không gọi thêm API. */
function GuestTry({ params }: { params: ExploreParams }) {
  const sets = usePublicSets(publicSetParams(params));
  return sets.isPending ? (
    <Skeleton className="h-32 w-full rounded-xl sm:h-24" />
  ) : (
    <TrySetBanner sets={sets.data?.data ?? []} />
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
  const { t } = useTranslation(['sets', 'explore', 'common']);
  const bookParams = { ...params, sort: SERIES_SORT };
  return (
    <div className="flex flex-col gap-4">
      {/* Cùng kiểu nút quay lại với trang chi tiết bộ từ. */}
      <BackLink href={exploreHref(list, params, CLEARED)} label={t('common:pages.backToExplore')} />
      <div className="flex flex-col items-start gap-1">
        <h2 className="text-h2 wrap-anywhere">{params.series}</h2>
        <p className="text-small text-text-muted">{t('explore:filters.bookLessons')}</p>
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
  const { t } = useTranslation(['sets', 'explore']);
  const { q } = params;
  const sets = usePublicSets(publicSetParams(params));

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
          description={t('explore:filters.noFilterMatch')}
          action={
            <Button asChild variant="secondary">
              <Link href={exploreHref(list, params, CLEARED)}>{t('explore:filters.clear')}</Link>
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
