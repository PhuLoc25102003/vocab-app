'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import type { AdminSetItem, AdminSetStatus } from '@vocab/shared';
import type { Route } from 'next';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import {
  DataTableCell,
  DataTableContainer,
  DataTableHeader,
  DataTableRow,
  phoneCell,
  ROW_TITLE_CLASS,
} from '@/components/common/data-table';
import { EmptyState } from '@/components/common/empty-state';
import { ErrorState } from '@/components/common/error-state';
import { ListNoMatch, ListPager, ListPanel, ListToolbar } from '@/components/common/list-panel';
import { LoadingState } from '@/components/common/loading-state';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDate, formatDateTime } from '@/lib/format-date';
import { HttpError } from '@/lib/http';
import type { Locale } from '@/lib/i18n/config';
import { cn } from '@/lib/utils';
import { adminKeys, ADMIN_SETS_PAGE_SIZE, listPublicSets, type AdminSetsView } from '../api';
import { HideSetButton } from './hide-set-button';

const STATUS_TABS = ['all', 'visible', 'hidden'] as const satisfies readonly AdminSetStatus[];

function setsHref(view: AdminSetsView): Route {
  const params = new URLSearchParams();
  if (view.q) params.set('q', view.q);
  if (view.status !== 'all') params.set('status', view.status);
  if (view.page > 1) params.set('page', String(view.page));
  const query = params.toString();
  return (query ? `/admin/hidden-sets?${query}` : '/admin/hidden-sets') as Route;
}

function readView(params: URLSearchParams): AdminSetsView {
  const q = params.get('q') ?? '';
  const statusParam = params.get('status');
  const status: AdminSetStatus =
    statusParam === 'visible' || statusParam === 'hidden' ? statusParam : 'all';
  const pageRaw = Number.parseInt(params.get('page') ?? '1', 10);
  const page = Number.isInteger(pageRaw) && pageRaw > 0 ? pageRaw : 1;
  return { q, status, page };
}

const SET_GRID =
  'minmax(200px, 1.8fr) minmax(180px, 1.4fr) minmax(140px, 1fr) minmax(140px, 1.1fr) minmax(110px, 0.9fr)';

function SetRow({ item }: { item: AdminSetItem }) {
  const { t, i18n } = useTranslation('admin');

  const locale = i18n.language as Locale;
  const hiddenDate = item.hiddenAt ? formatDateTime(item.hiddenAt, locale) : null;
  const createdDate = formatDate(item.createdAt, locale);

  const isHidden = Boolean(item.hiddenAt);

  return (
    <DataTableRow gridTemplateColumns={SET_GRID}>
      {/* Cột 1: Bộ từ */}
      <DataTableCell phone={{ span: 8 }} className="flex flex-col gap-1">
        <Link
          href={`/sets/${item.id}` as Route}
          className="relative block font-semibold text-primary hover:underline after:absolute after:inset-x-0 after:-inset-y-2.5 lg:after:hidden"
          title={item.title}
        >
          <span className={ROW_TITLE_CLASS}>{item.title}</span>
        </Link>
        <span className="rounded-full border border-border bg-bg px-2.5 py-0.5 text-tiny text-text-muted whitespace-nowrap w-fit">
          {t('publicSets.cardsCount', { count: item.cardCount })}
        </span>
      </DataTableCell>

      {/* Cột 2: Tác giả */}
      <DataTableCell className="flex flex-col max-lg:flex-row max-lg:items-baseline max-lg:justify-between max-lg:gap-3">
        <span
          className="font-medium text-text text-small truncate block max-lg:shrink-0 max-lg:max-w-[60%]"
          title={item.owner.displayName}
        >
          {item.owner.displayName}
        </span>
        <span className="text-small text-text-muted truncate block" title={item.owner.email}>
          {item.owner.email}
        </span>
      </DataTableCell>

      {/* Cột 3: Thời gian. Điện thoại: ngày ở mép phải, ngang hàng với trạng thái. */}
      <DataTableCell
        phone={{ span: 7, end: true, last: true }}
        className="flex flex-col text-small text-text-muted"
      >
        <span className="tabular-nums whitespace-nowrap">
          {isHidden ? hiddenDate : createdDate}
        </span>
        {isHidden && item.hiddenBy ? (
          <span
            className="text-tiny text-text-muted truncate block"
            title={item.hiddenBy.displayName}
          >
            {t('publicSets.by')}: {item.hiddenBy.displayName}
          </span>
        ) : null}
      </DataTableCell>

      {/* Cột 4: Trạng thái. Điện thoại: lý do ẩn dài nên có hàng riêng ở cuối. */}
      <DataTableCell className="flex flex-col gap-0.5 max-lg:contents">
        <span
          className={cn(
            'rounded-sm px-2 py-0.5 text-tiny font-medium w-fit whitespace-nowrap',
            phoneCell({ span: 5 }),
            isHidden ? 'bg-danger-soft text-danger' : 'bg-success-soft text-success',
          )}
        >
          {isHidden ? t('publicSets.statusHidden') : t('publicSets.statusVisible')}
        </span>
        {isHidden && item.hiddenReason ? (
          <span
            className={cn(
              'block truncate text-tiny text-danger max-lg:order-2 max-lg:whitespace-normal',
              phoneCell(),
            )}
            title={item.hiddenReason}
          >
            {item.hiddenReason}
          </span>
        ) : null}
      </DataTableCell>

      {/* Cột 5: Thao tác (căn phải) */}
      <DataTableCell align="right" phone={{ span: 4, end: true, top: true }}>
        <HideSetButton setId={item.id} hidden={isHidden} />
      </DataTableCell>
    </DataTableRow>
  );
}

export function AdminHiddenSetsLoading() {
  const { t } = useTranslation('admin');
  return (
    <LoadingState label={t('publicSets.loading')}>
      {Array.from({ length: 4 }, (_, index) => (
        <Skeleton key={index} className="h-16 w-full" />
      ))}
    </LoadingState>
  );
}

export function AdminHiddenSets() {
  const { t } = useTranslation('admin');
  const router = useRouter();
  const searchParams = useSearchParams();
  const view = readView(new URLSearchParams(searchParams.toString()));
  const go = (patch: Partial<AdminSetsView>) =>
    router.push(setsHref({ ...view, page: 1, ...patch }), { scroll: false });

  const sets = useQuery({
    queryKey: adminKeys.setList(view),
    queryFn: () => listPublicSets(view),
    placeholderData: keepPreviousData,
  });

  if (sets.isError && sets.error instanceof HttpError && sets.error.status === 403) {
    return <EmptyState title={t('users.forbidden')} description={t('users.forbiddenHint')} />;
  }

  const filtered = Boolean(view.q || view.status !== 'all');
  let body;
  if (sets.isPending) {
    body = <AdminHiddenSetsLoading />;
  } else if (sets.isError) {
    body = (
      <ErrorState
        title={t('publicSets.failed')}
        description={t('checkNetwork')}
        onRetry={() => void sets.refetch()}
      />
    );
  } else if (sets.data.data.length === 0) {
    body = filtered ? (
      <ListNoMatch
        text={view.q ? t('publicSets.noMatch', { q: view.q }) : t('publicSets.noFilterMatch')}
        clearHref={setsHref({ q: '', status: 'all', page: 1 })}
      />
    ) : (
      <EmptyState
        title={t('publicSets.emptyTitle')}
        description={t('publicSets.emptyDescription')}
      />
    );
  } else {
    body = (
      <DataTableContainer minWidth={870}>
        <DataTableHeader
          gridTemplateColumns={SET_GRID}
          columns={[
            { label: t('publicSets.thSet') },
            { label: t('publicSets.thOwner') },
            { label: t('publicSets.thDate') },
            { label: t('publicSets.thStatus') },
            { label: t('publicSets.thAction'), align: 'right' },
          ]}
        />
        <ul aria-label={t('publicSets.list')} className="flex flex-col">
          {sets.data.data.map((item) => (
            <SetRow key={item.id} item={item} />
          ))}
        </ul>
      </DataTableContainer>
    );
  }

  return (
    <ListPanel
      title={t('publicSets.title')}
      count={sets.data?.meta.total}
      busy={sets.isPlaceholderData}
      toolbar={
        <ListToolbar
          tabs={STATUS_TABS.map((status) => ({
            label: t(`publicSets.status.${status}`),
            href: setsHref({ ...view, status, page: 1 }),
            current: view.status === status,
          }))}
          search={{
            label: t('publicSets.search'),
            value: view.q,
            onSearch: (q) => go({ q }),
          }}
        />
      }
      footer={
        sets.data && sets.data.meta.total > 0 ? (
          <ListPager
            page={sets.data.meta.page}
            pageSize={ADMIN_SETS_PAGE_SIZE}
            total={sets.data.meta.total}
            hrefFor={(page) => setsHref({ ...view, page })}
          />
        ) : null
      }
    >
      {body}
    </ListPanel>
  );
}

export const AdminPublicSets = AdminHiddenSets;
export const AdminPublicSetsLoading = AdminHiddenSetsLoading;
