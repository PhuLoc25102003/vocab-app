'use client';

import type { PublicSetSummary, SetSummary } from '@vocab/shared';
import { Layers } from 'lucide-react';
import type { Route } from 'next';
import { Fragment, useDeferredValue, type ReactNode } from 'react';
import {
  SetCardList,
  SetCardPlaceholder,
  SetCardShell,
  SetCardsSkeleton,
  type SetCardShellProps,
} from '@/components/common/set-card-shell';
import { UserAvatar } from '@/components/common/user-avatar';
import { getDateTimeFormatter } from '@/lib/intl-cache';
import { useTranslation } from 'react-i18next';

const DATE_PARTS = { day: '2-digit', month: '2-digit', year: 'numeric' } as const;
const formatSetDate = (dateStr: string, locale: string) =>
  getDateTimeFormatter(locale, DATE_PARTS).format(new Date(dateStr));

/** Số thẻ dựng ngay, đủ kín màn hình điện thoại. Phần còn lại React dựng nền, chia nhỏ từng nhịp. */
const FIRST_CARDS = 8;

export type SetCardData = SetSummary & Partial<Pick<PublicSetSummary, 'owner'>>;

export interface SetCardGridProps<T extends SetCardData> {
  sets: T[];
  /** `library`: bộ của mình, hiện phạm vi và ngày cập nhật. `community`: hiện tác giả. */
  variant?: 'library' | 'community';
  hrefFor?: (id: string) => Route;
  /** Thao tác trên từng thẻ, ví dụ menu thư mục. Nằm trên lớp link nên bấm được riêng. */
  renderActions?: (set: T) => ReactNode;
  /** Menu chuột phải trên từng thẻ */
  renderContextMenu?: (set: T) => ReactNode;
  /** Tuỳ biến render thẻ, ví dụ để bọc Draggable */
  renderCard?: (set: T, props: SetCardShellProps) => ReactNode;
  /** Gắn thêm thuộc tính cho từng thẻ, ví dụ để kéo thả. */
  itemProps?: (set: T) => Record<string, unknown>;
}

const memberSetHref = (id: string) => `/sets/${id}` as Route;

/** "Lớp 6", "Lớp 2–4" hoặc mức độ "Vừa" để học sinh biết bộ hợp với mình. Chủ đề đã có trong tên. */
export function useCatalogLabel() {
  const { t } = useTranslation('explore');
  return ({
    grade,
    gradeMax,
    level,
  }: {
    grade?: number | null;
    gradeMax?: number | null;
    level?: SetSummary['level'];
  }) => {
    if (grade && gradeMax && gradeMax > grade) {
      return t('catalog.gradeRange', { from: grade, to: gradeMax });
    }
    if (grade) return t('catalog.grade', { grade });
    return level ? t(`catalog.level.${level}`) : null;
  };
}

function OwnerLine({ name, avatarUrl }: { name: string; avatarUrl?: string | null }) {
  return (
    <span className="flex min-w-0 items-center gap-2">
      <UserAvatar name={name} src={avatarUrl} className="size-7 text-tiny" />
      <span className="truncate" title={name}>
        {name}
      </span>
    </span>
  );
}

/** Lưới thẻ bộ từ cho Bộ từ, Khám phá và Tổng quan, dùng khung chung `SetCardShell`. */
export function SetCardGrid<T extends SetCardData>({
  sets,
  variant = 'library',
  hrefFor = memberSetHref,
  renderActions,
  renderContextMenu,
  renderCard,
  itemProps,
}: SetCardGridProps<T>) {
  const { t, i18n } = useTranslation(['sets', 'common']);
  const catalogLabel = useCatalogLabel();
  // Dữ liệu từ TanStack Query làm React dựng cả danh sách trong một nhịp không ngắt được. Giá trị
  // hoãn cho phép vẽ các thẻ đầu trước; thẻ chưa dựng giữ chỗ đúng chiều cao nên không xô lệch.
  const ready = useDeferredValue(sets.length, Math.min(FIRST_CARDS, sets.length));
  return (
    <SetCardList>
      {sets.map((set, index) => {
        if (index >= FIRST_CARDS && index >= ready) return <SetCardPlaceholder key={set.id} />;
        const { id, title, description, coverImageUrl, cardCount, visibility, updatedAt, owner } =
          set;
        const catalog = variant === 'community' ? catalogLabel(set) : null;
        const cardProps: SetCardShellProps = {
          href: hrefFor(id),
          title,
          description,
          coverUrl: coverImageUrl,
          itemProps: itemProps?.(set),
          badge:
            variant === 'library' ? (
              <span className="rounded-sm bg-primary-soft px-2 text-tiny text-primary">
                {t(`common:visibility.${visibility}`)}
              </span>
            ) : catalog ? (
              <span className="rounded-sm bg-primary px-2 text-tiny font-medium text-primary-fg">
                {catalog}
              </span>
            ) : undefined,
          count: (
            <>
              <Layers aria-hidden className="size-4" />
              {t('cardCount', { count: cardCount })}
            </>
          ),
          footer:
            variant === 'community' && owner ? (
              <OwnerLine name={owner.displayName} avatarUrl={owner.avatarUrl} />
            ) : (
              <span title={t('updated')}>
                <span className="sr-only">{t('updated')} </span>
                <time dateTime={updatedAt}>{formatSetDate(updatedAt, i18n.language)}</time>
              </span>
            ),
          actions: renderActions?.(set),
          contextMenu: renderContextMenu?.(set),
        };

        if (renderCard) {
          return <Fragment key={id}>{renderCard(set, cardProps)}</Fragment>;
        }

        return <SetCardShell key={id} {...cardProps} />;
      })}
    </SetCardList>
  );
}

export function SetCardsLoading({ count }: { count: number }) {
  const { t } = useTranslation(['sets', 'common']);
  return <SetCardsSkeleton count={count} label={t('loading')} />;
}
