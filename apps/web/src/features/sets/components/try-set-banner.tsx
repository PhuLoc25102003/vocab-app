'use client';

import type { PublicSetSummary } from '@vocab/shared';
import { Play } from 'lucide-react';
import type { Route } from 'next';
import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';

/** Bộ vừa phải để học thử hết trong vài phút. */
const TRY_MAX_CARDS = 30;

export function pickTrySet<T extends Pick<PublicSetSummary, 'cardCount'>>(sets: T[]) {
  const studyable = sets.filter(({ cardCount }) => cardCount > 0);
  return studyable.find(({ cardCount }) => cardCount <= TRY_MAX_CARDS) ?? studyable[0];
}

/** Đầu trang Khám phá của khách: một nút vào học ngay, và lối riêng cho giáo viên. */
export function TrySetBanner({ sets }: { sets: PublicSetSummary[] }) {
  const { t } = useTranslation('sets');
  const set = pickTrySet(sets);
  if (!set) return null;
  return (
    <section
      aria-labelledby="try-set-title"
      className="flex flex-col gap-4 rounded-xl border border-primary bg-primary-soft p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
    >
      <div className="flex min-w-0 flex-col gap-1">
        <h2 id="try-set-title" className="text-h3 font-semibold">
          {t('try.title')}
        </h2>
        <p className="text-small break-words text-text-muted">
          {t('try.description', { title: set.title, count: set.cardCount })}
        </p>
      </div>
      <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
        <Button asChild>
          <Link href={`/public/sets/${set.id}/study/flashcard` as Route}>
            <Play aria-hidden className="size-4" />
            {t('try.start')}
          </Link>
        </Button>
        <Button asChild variant="secondary">
          <Link href="/teachers">{t('try.teacher')}</Link>
        </Button>
      </div>
    </section>
  );
}
