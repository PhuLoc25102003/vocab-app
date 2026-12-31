'use client';

import { SEARCH_DEBOUNCE_MS } from '@vocab/shared';
import { Search } from 'lucide-react';
import type { Route } from 'next';
import Link from 'next/link';
import { useId, useState, useEffect, type FormEvent, type ReactNode } from 'react';
import { Pagination } from '@/components/common/pagination';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { GlassTabGroup, GlassTabIndicator } from '@/components/ui/glass-tabs';
import { cn } from '@/lib/utils';
import { useTranslation } from 'react-i18next';

const formatNum = (count: number, locale = 'vi') =>
  new Intl.NumberFormat(locale === 'en' ? 'en-US' : 'vi-VN').format(count);

interface ListPanelProps {
  title: string;
  /** Tổng số mục khớp bộ lọc, hiện cạnh tiêu đề. */
  count?: number;
  /** Nút hành động ở đầu khung, ví dụ "Tạo lớp". */
  actions?: ReactNode;
  /** Thường là `ListToolbar`. */
  toolbar?: ReactNode;
  /** Thường là `ListPager`. */
  footer?: ReactNode;
  /** Đang tải bộ lọc hoặc trang mới: dữ liệu cũ ở nguyên chỗ và mờ đi, khung không sập. */
  busy?: boolean;
  children: ReactNode;
}

export function ListPanel({
  title,
  count,
  actions,
  toolbar,
  footer,
  busy = false,
  children,
}: ListPanelProps) {
  const { i18n } = useTranslation();
  const titleId = useId();
  return (
    <section
      data-panel=""
      aria-labelledby={titleId}
      className="glass-surface flex min-w-0 flex-col rounded-xl border border-border"
    >
      <div className="flex flex-col gap-3 border-b border-border p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id={titleId} className="text-h3">
            {title}
            {count !== undefined ? (
              <span className="ml-2 text-body font-normal text-text-muted tabular-nums">
                {formatNum(count, i18n.language)}
              </span>
            ) : null}
          </h2>
          {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
        </div>
        {toolbar}
      </div>
      {/* Không đặt chiều cao hay vùng cuộn riêng: con trỏ nằm trên bảng thì trang vẫn cuộn. */}
      <div
        aria-busy={busy}
        className={cn(
          'flex min-w-0 flex-col px-4 pb-2 transition-opacity duration-fast ease-standard',
          busy && 'opacity-60',
        )}
      >
        {children}
      </div>
      {footer ? <div className="border-t border-border px-4 py-3">{footer}</div> : null}
    </section>
  );
}

export interface ListTab {
  key?: string;
  label: string;
  /** Bộ lọc nằm trong URL. Danh sách lọc tại chỗ thì dùng `onSelect`. */
  href?: Route;
  onSelect?: () => void;
  current: boolean;
  count?: number;
}

interface ListToolbarProps {
  /** Tab trạng thái. */
  tabs?: ListTab[];
  search?: {
    label: string;
    value: string;
    onSearch: (value: string) => void;
  };
  /** Ô lọc và sắp xếp; mỗi ô nên bọc trong `ListFilter` để có bề rộng cố định. */
  filters?: ReactNode;
}

const TAB_CLASS =
  'glass-button-ghost relative isolate inline-flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-small font-medium text-text-muted hover:text-text aria-pressed:text-primary aria-[current=page]:text-primary';

export function ListToolbar({ tabs, search, filters }: ListToolbarProps) {
  const { t, i18n } = useTranslation();
  const [prevSearchValue, setPrevSearchValue] = useState(search?.value ?? '');
  const [draft, setDraft] = useState(search?.value ?? '');

  if ((search?.value ?? '') !== prevSearchValue) {
    setPrevSearchValue(search?.value ?? '');
    // Kết quả tìm của chính chữ đang gõ thì giữ nguyên ô (cả dấu cách cuối vừa gõ),
    // chỉ ghi đè khi giá trị đổi từ nơi khác như đổi tab hay xoá bộ lọc.
    if (draft.trim() !== (search?.value ?? '')) setDraft(search?.value ?? '');
  }

  useEffect(() => {
    if (!search) return;
    const trimmed = draft.trim();
    if (trimmed === (search.value ?? '')) return;
    const timer = setTimeout(() => {
      search.onSearch(trimmed);
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [draft, search]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    search?.onSearch(draft.trim());
  };
  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:flex-wrap lg:items-center">
      {tabs ? (
        <nav
          aria-label={t('list.statusFilter')}
          className="flex max-w-full items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5 sm:flex-wrap"
        >
          <GlassTabGroup>
            {tabs.map((tab) => {
              const key = tab.key ?? tab.label;
              const content = (
                <>
                  {tab.current ? <GlassTabIndicator /> : null}
                  {tab.label}
                  {tab.count !== undefined ? ' ' : null}
                  {tab.count !== undefined ? (
                    <span className="tabular-nums">({formatNum(tab.count, i18n.language)})</span>
                  ) : null}
                </>
              );
              return tab.href ? (
                <Link
                  key={key}
                  href={tab.href}
                  scroll={false}
                  aria-current={tab.current ? 'page' : undefined}
                  className={TAB_CLASS}
                >
                  {content}
                </Link>
              ) : (
                <button
                  key={key}
                  type="button"
                  aria-pressed={tab.current}
                  onClick={tab.onSelect}
                  className={TAB_CLASS}
                >
                  {content}
                </button>
              );
            })}
          </GlassTabGroup>
        </nav>
      ) : null}
      {search || filters ? (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center lg:min-w-80 lg:flex-1">
          {search ? (
            <form role="search" onSubmit={submit} className="relative min-w-0 flex-1">
              <Search
                aria-hidden
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-muted"
              />
              <Input
                type="search"
                aria-label={search.label}
                placeholder={search.label}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                className="pl-9 w-full"
              />
            </form>
          ) : null}
          {filters ? (
            <div className="flex flex-wrap gap-2 sm:flex-nowrap shrink-0">{filters}</div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

/** Bề rộng cố định cho một ô lọc hoặc sắp xếp trong `ListToolbar`. */
export function ListFilter({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  return (
    <div
      className={cn(
        'min-w-0 flex-1 sm:flex-none',
        // Điện thoại: hai ô chọn chung một hàng, bớt phần đệm để chữ không chạm mũi tên.
        'max-sm:[&_select]:pr-7 max-sm:[&_select]:pl-3 max-sm:[&_svg]:right-2',
        wide ? 'sm:w-56' : 'sm:w-48',
      )}
    >
      {children}
    </div>
  );
}

/** Chân khung: "1–20 trên 128" và phân trang. */
export function ListPager({
  page,
  pageSize,
  total,
  hrefFor,
  onPageChange,
}: {
  page: number;
  pageSize: number;
  total: number;
  hrefFor?: (page: number) => Route;
  onPageChange?: (page: number) => void;
}) {
  const { t, i18n } = useTranslation();
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  const pageCount = Math.ceil(total / pageSize);
  return (
    <div className="flex flex-col items-center gap-2 sm:grid sm:grid-cols-[1fr_auto_1fr]">
      <p className="text-small text-text-muted tabular-nums sm:justify-self-start">
        {t('list.range', { from, to, total: formatNum(total, i18n.language) })}
      </p>
      {pageCount > 1 ? (
        hrefFor ? (
          <Pagination page={page} pageCount={pageCount} hrefFor={hrefFor} />
        ) : onPageChange ? (
          <Pagination page={page} pageCount={pageCount} onPageChange={onPageChange} />
        ) : null
      ) : null}
    </div>
  );
}

/** Đang lọc mà không có kết quả: nói rõ và cho xoá bộ lọc. */
export function ListNoMatch({
  text,
  clearHref,
  onClear,
}: {
  text: string;
  clearHref?: Route;
  onClear?: () => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col items-start gap-3 py-8">
      <p className="text-text-muted">{text}</p>
      {onClear ? (
        <Button variant="secondary" onClick={onClear}>
          {t('actions.clearFilters')}
        </Button>
      ) : clearHref ? (
        <Button asChild variant="secondary">
          <Link href={clearHref}>{t('actions.clearFilters')}</Link>
        </Button>
      ) : null}
    </div>
  );
}
