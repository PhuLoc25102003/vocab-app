'use client';

import type { PublicSetSummary } from '@vocab/shared';
import { Play } from 'lucide-react';
import type { Route } from 'next';
import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { TEACHER_REGISTER_PATH } from '@/lib/teacher-path';

/** Bộ vừa phải để học thử hết trong vài phút và đủ thẻ cho mọi chế độ (kể cả Mưa từ). */
const TRY_MIN_IDEAL_CARDS = 8;
const TRY_MAX_IDEAL_CARDS = 25;
const TRY_MAX_CARDS = 30;

/** Chủ đề lớp học quen thuộc với giáo viên và học sinh khi mở app lần đầu. */
const TEACHER_FAMILIAR_TOPICS = new Set([
  'school',
  'family',
  'food',
  'animals',
  'daily-life',
  'body',
  'clothes',
]);

type TrySetCandidate = Pick<PublicSetSummary, 'cardCount'> &
  Partial<Pick<PublicSetSummary, 'topic' | 'series' | 'coverImageUrl'>>;

function scoreTrySet(set: TrySetCandidate): number {
  let score = 0;
  if (set.cardCount >= TRY_MIN_IDEAL_CARDS && set.cardCount <= TRY_MAX_IDEAL_CARDS) score += 40;
  else if (set.cardCount >= 4 && set.cardCount <= TRY_MAX_CARDS) score += 20;
  else if (set.cardCount < 4) score -= 20;

  if (set.topic && TEACHER_FAMILIAR_TOPICS.has(set.topic)) score += 30;
  if (set.series) score += 25;
  if (set.coverImageUrl) score += 10;
  return score;
}

export function pickTrySet<T extends TrySetCandidate>(sets: T[]) {
  const studyable = sets.filter(({ cardCount }) => cardCount > 0);
  if (studyable.length === 0) return undefined;
  let best = studyable[0]!;
  let bestScore = scoreTrySet(best);
  for (let i = 1; i < studyable.length; i++) {
    const candidate = studyable[i]!;
    const score = scoreTrySet(candidate);
    if (score > bestScore) {
      best = candidate;
      bestScore = score;
    }
  }
  return best;
}

/**
 * Đầu trang Khám phá của khách: một nút vào học ngay, và lối giáo viên đi thẳng tới đăng
 * ký. Không dẫn về `/teachers` vì trang đó có nút quay lại đây, người dùng sẽ đi vòng.
 */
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
          <Link href={`/public/sets/${set.id}` as Route}>
            <Play aria-hidden className="size-4" />
            {t('try.start')}
          </Link>
        </Button>
        <Button asChild variant="secondary">
          <Link href={TEACHER_REGISTER_PATH as Route}>{t('try.teacher')}</Link>
        </Button>
      </div>
    </section>
  );
}
