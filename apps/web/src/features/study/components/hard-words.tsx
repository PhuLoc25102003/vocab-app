'use client';

import { useQuery } from '@tanstack/react-query';
import type { HardWordSetList } from '@vocab/shared';
import { CircleAlert, RotateCcw, Target } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import { ErrorState } from '@/components/common/error-state';
import { LoadingState } from '@/components/common/loading-state';
import { SetCardList, SetCardShell, SetCardsSkeleton } from '@/components/common/set-card-shell';
import { Button } from '@/components/ui/button';
import { listHardWords } from '../api';
import { studyKeys } from '../query-keys';
import { chainHref, clearReviewChain, HARD_WORD_MODE, saveReviewCards } from '../review-chain';

/** Số bộ hiện một lần; học sinh hiếm khi có nhiều bộ hay sai hơn. */
export const HARD_WORDS_PAGE_SIZE = 12;

type HardWordSet = HardWordSetList['data'][number];

/** Lưu thẻ cần ôn trước khi mở phiên, phiên `review=1` đọc lại danh sách này. */
function prepare({ setId, cardIds }: HardWordSet) {
  saveReviewCards(setId, cardIds);
  clearReviewChain(setId);
}

function SectionHeader({ hardCards, setCount }: { hardCards?: number; setCount?: number }) {
  const { t } = useTranslation('study');
  return (
    <div className="flex flex-col gap-1">
      <h2 id="hard-words" className="flex items-center gap-2 text-h3 font-semibold text-text">
        <Target aria-hidden className="size-5 shrink-0 text-danger-mark" />
        {t('review.hard.title')}
        {hardCards ? (
          <span className="rounded-sm bg-danger-soft px-2 text-small font-semibold tabular-nums text-danger">
            {hardCards}
          </span>
        ) : null}
      </h2>
      <p className="max-w-[65ch] text-small text-text-muted">
        {hardCards && setCount
          ? t('review.hard.summary', { count: hardCards, sets: setCount })
          : t('review.hard.description')}
      </p>
    </div>
  );
}

/**
 * Từ hay sai ở mọi bộ, gom theo bộ, bộ nhiều từ hay sai nhất trước. Mỗi bộ ôn lại tối đa
 * `HARD_WORD_RULES.sessionMax` từ bằng Luyện viết: tự nhớ ra từ giúp nhớ chắc và được nhiều XP
 * nhất. Không có ô chọn chế độ riêng để khỏi lẫn với ô "Ôn bằng chế độ" của thẻ đến hạn.
 */
export function HardWords() {
  const { t } = useTranslation(['study', 'common']);
  const router = useRouter();
  const hard = useQuery({
    queryKey: studyKeys.hard(1),
    queryFn: () => listHardWords({ page: 1, limit: HARD_WORDS_PAGE_SIZE }),
    staleTime: 0,
  });

  let body;
  if (hard.isPending) {
    body = (
      <LoadingState label={t('review.hard.loading')}>
        <SetCardsSkeleton count={2} label={t('review.hard.loading')} />
      </LoadingState>
    );
  } else if (hard.isError) {
    body = (
      <ErrorState
        title={t('review.hard.loadFailed')}
        description={t('shell.checkNetwork')}
        onRetry={() => void hard.refetch()}
      />
    );
  } else if (hard.data.summary.hardCards === 0) {
    body = (
      <p className="glass-surface flex items-start gap-3 rounded-xl border border-border p-4 text-small text-text-muted">
        <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0 text-success-mark" />
        {t('review.hard.empty')}
      </p>
    );
  } else {
    const { data, meta } = hard.data;
    body = (
      <>
        <SetCardList>
          {data.map((set) => {
            const href = chainHref(set.setId, [HARD_WORD_MODE]);
            return (
              <SetCardShell
                key={set.setId}
                href={href}
                title={set.title}
                onClickCapture={() => prepare(set)}
                description={set.preview.map(({ term }) => term).join(' · ')}
                badge={
                  <span className="flex items-center gap-1 rounded-sm bg-danger-soft px-2 text-tiny text-danger">
                    <Target aria-hidden className="size-3.5" />
                    {t('review.hard.badge')}
                  </span>
                }
                count={
                  <span className="font-medium text-text">
                    {t('review.hard.count', { count: set.hardCount })}
                  </span>
                }
                actions={
                  <Button
                    type="button"
                    aria-label={t('review.hard.reviewSet', { title: set.title })}
                    onClick={() => {
                      prepare(set);
                      router.push(href);
                    }}
                  >
                    <RotateCcw aria-hidden className="size-4" />
                    {t('review.hard.review')}
                  </Button>
                }
              />
            );
          })}
        </SetCardList>
        {meta.total > data.length ? (
          <p className="text-small text-text-muted">
            {t('review.hard.more', { shown: data.length, total: meta.total })}
          </p>
        ) : null}
      </>
    );
  }

  const summary = hard.data?.summary.hardCards ? hard.data : undefined;
  return (
    <section aria-labelledby="hard-words" className="flex flex-col gap-4">
      <SectionHeader hardCards={summary?.summary.hardCards} setCount={summary?.meta.total} />
      {body}
    </section>
  );
}
