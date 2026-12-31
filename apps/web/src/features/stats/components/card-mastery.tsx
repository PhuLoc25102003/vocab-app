'use client';

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import type { CardProgressItem } from '@vocab/shared';
import { getDateTimeFormatter } from '@/lib/intl-cache';
import { cn } from '@/lib/utils';
import { getCardProgress } from '../api';
import { useTranslation } from 'react-i18next';

const LEVEL_LABELS = {
  new: 'stats.new',
  learning: 'stats.learning',
  mastered: 'stats.mastered',
} as const satisfies Record<CardProgressItem['level'], string>;

const DUE_DAY_OPTIONS: Intl.DateTimeFormatOptions = { day: '2-digit', month: '2-digit' };

const formatDueDay = (date: Date, locale: string) =>
  getDateTimeFormatter(locale, DUE_DAY_OPTIONS).format(date);

const progressMapCache = new WeakMap<CardProgressItem[], Map<string, CardProgressItem>>();

function getProgressMap(items: CardProgressItem[]): Map<string, CardProgressItem> {
  let map = progressMapCache.get(items);
  if (!map) {
    map = new Map(items.map((item) => [item.cardId, item]));
    progressMapCache.set(items, map);
  }
  return map;
}

export function cardProgressQuery(setId: string) {
  return {
    queryKey: ['stats', 'set', setId, 'cards'] as const,
    queryFn: () => getCardProgress(setId),
  };
}

/** Mức nhớ và ngày ôn tiếp theo của một thẻ. Mọi thẻ dùng chung một lần tải và tra cứu O(1). */
export function CardMasteryBadge({ setId, cardId }: { setId: string; cardId: string }) {
  const { t, i18n } = useTranslation('study');
  const progress = useQuery({
    ...cardProgressQuery(setId),
    staleTime: 30_000,
    select: (data) => getProgressMap(data).get(cardId),
  });
  // Mốc so sánh lấy một lần khi hiện, đủ chính xác cho nhãn đến hạn.
  const [now] = useState(() => Date.now());
  const item = progress.data;
  if (!item) {
    return null;
  }
  const due = item.dueAt && item.dueAt.getTime() <= now;

  return (
    <p className="mt-1 flex flex-wrap items-center gap-2 text-small">
      <span
        className={cn(
          'rounded-full border px-2.5 py-0.5 text-tiny font-medium',
          item.level === 'mastered' && 'border-success text-success',
          item.level === 'learning' && 'border-primary text-primary',
          item.level === 'new' && 'border-border-strong text-text-muted',
        )}
      >
        {t(LEVEL_LABELS[item.level])}
      </span>
      {item.dueAt ? (
        <span className="text-text-muted">
          {due
            ? t('stats.dueNow')
            : t('stats.reviewOn', { date: formatDueDay(item.dueAt, i18n.language) })}
        </span>
      ) : null}
    </p>
  );
}
