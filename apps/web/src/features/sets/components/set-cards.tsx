'use client';

import { SET_TOPICS, type PublicSetSummary, type SetSummary, type SetTopic } from '@vocab/shared';
import { Layers } from 'lucide-react';
import type { Route } from 'next';
import { Fragment, type ReactNode } from 'react';
import {
  SetCardList,
  SetCardShell,
  SetCardsSkeleton,
  type SetCardShellProps,
} from '@/components/common/set-card-shell';
import { useTranslation } from 'react-i18next';

const formatSetDate = (dateStr: string, locale: string) =>
  new Intl.DateTimeFormat(locale === 'en' ? 'en-US' : 'vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date(dateStr));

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

/** "Lớp 6 · Trường học" hoặc "Vừa · Động vật" để học sinh biết bộ hợp với mình. */
export function useCatalogLabel() {
  const { t } = useTranslation('sets');
  return ({ grade, level, topic }: Pick<SetSummary, 'grade' | 'level' | 'topic'>) => {
    const known = (SET_TOPICS as readonly string[]).includes(topic ?? '');
    const parts = [
      grade ? t('catalog.grade', { grade }) : level ? t(`catalog.level.${level}`) : null,
      known ? t(`catalog.topic.${topic as SetTopic}`) : null,
    ].filter(Boolean);
    return parts.length ? parts.join(' · ') : null;
  };
}

function OwnerLine({ name }: { name: string }) {
  const initial = name.trim().charAt(0).toLocaleUpperCase('vi') || '?';
  return (
    <span className="flex min-w-0 items-center gap-2">
      <span
        aria-hidden
        className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-tiny font-semibold text-primary-fg"
      >
        {initial}
      </span>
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
  return (
    <SetCardList>
      {sets.map((set) => {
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
              <span className="rounded-sm bg-primary-soft px-2 text-tiny text-primary">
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
              <OwnerLine name={owner.displayName} />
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
