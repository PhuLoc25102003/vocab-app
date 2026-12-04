'use client';

import { CalendarCheck, RotateCcw } from 'lucide-react';
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const WORDS = [
  { key: 'remember', word: 'remember', phonetic: '/rɪˈmem.bər/' },
  { key: 'library', word: 'library', phonetic: '/ˈlaɪ.brər.i/' },
  { key: 'friendship', word: 'friendship', phonetic: '/ˈfrend.ʃɪp/' },
] as const;

type Grade = 'again' | 'good';

const face =
  'absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-3xl p-6 text-center backface-hidden';

/** Thẻ mẫu trên trang giới thiệu: lật xem nghĩa, tự chấm, thấy ngay lịch ôn được hẹn. */
export function HeroCardDemo() {
  const { t } = useTranslation('marketing');
  const hintId = useId();
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [grade, setGrade] = useState<Grade | null>(null);
  const card = WORDS[index % WORDS.length] ?? WORDS[0];

  const nextCard = () => {
    setIndex((value) => (value + 1) % WORDS.length);
    setFlipped(false);
    setGrade(null);
  };

  return (
    <div role="group" aria-label={t('demo.label')} className="relative mx-auto w-full max-w-md">
      <div className="relative aspect-[5/4]">
        <span
          aria-hidden
          className="absolute inset-x-8 -bottom-5 top-5 rounded-3xl border border-border bg-surface"
        />
        <span
          aria-hidden
          className="absolute inset-x-4 -bottom-2.5 top-2.5 rounded-3xl border border-border bg-surface"
        />
        <button
          type="button"
          aria-pressed={flipped}
          aria-describedby={hintId}
          onClick={() => setFlipped((value) => !value)}
          className="group absolute inset-0 rounded-3xl perspective-[1400px]"
        >
          <span
            className={cn(
              'relative block size-full transition-transform duration-flip ease-standard transform-3d',
              flipped && 'rotate-y-180',
            )}
          >
            <span aria-hidden={flipped} className={cn(face, 'bg-bg shadow-raised')}>
              <span className="absolute top-4 left-5 text-tiny text-text-muted tabular-nums">
                {t('demo.counter', { current: index + 1, total: WORDS.length })}
              </span>
              <span className="font-card text-card sm:text-display">{card.word}</span>
              <span className="font-phonetic text-text-muted">{card.phonetic}</span>
            </span>
            <span
              aria-hidden={!flipped}
              className={cn(face, 'rotate-y-180 bg-board text-board-fg shadow-raised')}
            >
              <span className="font-card text-card">{t(`demo.words.${card.key}.meaning`)}</span>
              <span className="max-w-[28ch] text-board-muted">
                {t(`demo.words.${card.key}.example`)}
              </span>
            </span>
          </span>
        </button>
      </div>

      <div className="mt-10 flex min-h-11 flex-wrap items-center gap-2">
        {flipped ? (
          (['again', 'good'] as const).map((value) => (
            <Button
              key={value}
              variant={value === 'good' ? 'primary' : 'secondary'}
              aria-pressed={grade === value}
              onClick={() => setGrade(value)}
            >
              {t(`demo.${value}`)}
            </Button>
          ))
        ) : (
          <p id={hintId} className="text-small text-text-muted">
            {t('demo.hint')}
          </p>
        )}
        <Button variant="ghost" className="ml-auto" onClick={nextCard}>
          <RotateCcw aria-hidden className="size-4" />
          {t('demo.next')}
        </Button>
      </div>
      <p aria-live="polite" className="mt-2 flex min-h-6 items-center gap-2 text-small font-medium">
        {grade && (
          <>
            <CalendarCheck aria-hidden className="size-4 shrink-0 text-primary" />
            {t(`demo.${grade}Result`)}
          </>
        )}
      </p>
    </div>
  );
}
