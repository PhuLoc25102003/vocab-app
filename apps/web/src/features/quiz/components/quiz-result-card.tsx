'use client';

import { quizMark, type QuizResult } from '@vocab/shared';
import { Check, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';

/** Điểm và đáp án của một bài, dùng ngay sau khi nộp và khi xem lại trong tài khoản. */
export function QuizResultCard({
  name,
  termLang,
  defLang,
  result: { correct, total, review },
  note,
  checking,
  onCheckAnswers,
}: {
  name: string;
  termLang: string;
  defLang: string;
  result: QuizResult;
  note?: string;
  /** Đang hỏi lại xem phòng đã đóng để mở đáp án chưa. */
  checking: boolean;
  onCheckAnswers: () => void;
}) {
  const { t, i18n } = useTranslation('quiz');
  const mark = new Intl.NumberFormat(i18n.language).format(quizMark(correct, total));
  // Câu sai lên trước vì là phần cần ôn lại.
  const ordered = review
    ? [...review].sort((a, b) => Number(a.isCorrect) - Number(b.isCorrect))
    : null;
  return (
    <div className="mx-auto flex w-full max-w-[800px] flex-col gap-6">
      <section
        aria-labelledby="quiz-result"
        className="glass-surface flex flex-col items-center gap-3 rounded-xl border border-border p-6 text-center sm:p-8"
      >
        <h1 id="quiz-result" className="text-h2 wrap-anywhere">
          {t('result.title', { name })}
        </h1>
        <p className="font-card text-hero text-primary tabular-nums">{mark}</p>
        <p role="status">{t('result.score', { correct, total })}</p>
        {note ? <p className="text-small text-text-muted">{note}</p> : null}
      </section>
      {ordered ? (
        <section aria-labelledby="quiz-review" className="flex flex-col gap-3">
          <h2 id="quiz-review" className="text-h3">
            {t('result.review')}
          </h2>
          <ul className="glass-surface flex flex-col divide-y divide-border rounded-xl border border-border px-4">
            {ordered.map(({ questionId, isCorrect, term, expected, value }) => (
              <li key={questionId} className="flex items-start gap-3 py-3">
                {isCorrect ? (
                  <Check
                    aria-label={t('result.right')}
                    className="mt-0.5 size-5 shrink-0 text-success"
                  />
                ) : (
                  <X
                    aria-label={t('result.wrong')}
                    className="mt-0.5 size-5 shrink-0 text-danger"
                  />
                )}
                <div className="flex min-w-0 flex-col gap-0.5 wrap-anywhere">
                  <p>
                    <span lang={termLang} className="font-semibold">
                      {term}
                    </span>
                    {expected === term ? null : <span lang={defLang}> · {expected}</span>}
                  </p>
                  {isCorrect ? null : (
                    <p className="text-small text-text-muted">
                      {value ? t('result.yours', { value }) : t('result.blank')}
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <div className="flex flex-col items-center gap-3 text-center">
          <p className="text-text-muted">{t('result.hidden')}</p>
          <Button variant="secondary" loading={checking} onClick={onCheckAnswers}>
            {t('result.check')}
          </Button>
        </div>
      )}
    </div>
  );
}
