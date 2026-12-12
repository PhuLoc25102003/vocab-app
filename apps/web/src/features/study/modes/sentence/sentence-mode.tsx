'use client';

import {
  checkSentence,
  SENTENCE_RULES,
  sentenceKey,
  type GradeSentencesResult,
  type Question,
  type SentenceProblem,
  type UserAnswer,
} from '@vocab/shared';
import { CheckCircle2, CircleAlert, CircleX, Sparkles } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AudioButton } from '@/components/common/audio-button';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { revealAboveKeyboard } from '@/lib/use-typing-focus';
import { cn } from '@/lib/utils';
import { gradeSentences } from '../../api';
import type { StudyModeProps } from '../views';

type Result = GradeSentencesResult['results'][number];
type Tone = 'good' | 'fix' | 'bad';

const WORDS = /[\p{L}\p{N}']+/gu;
const wordCount = (text: string) => text.match(WORDS)?.length ?? 0;

/** Câu học sinh viết được chấm theo một trong ba mức, kèm icon để không chỉ dựa vào màu. */
type VerdictKey = 'filtered' | 'ungraded' | '0' | '1' | '2';

function verdict(result: Result): { tone: Tone; key: VerdictKey } {
  if (result.problem) return { tone: 'bad', key: 'filtered' };
  if (!result.feedback?.aiGraded) return { tone: 'fix', key: 'ungraded' };
  const score = result.feedback.score;
  return { tone: score === 2 ? 'good' : score === 1 ? 'fix' : 'bad', key: `${score}` };
}

const TONE_CLASS: Record<Tone, string> = {
  good: 'bg-success-soft text-success',
  fix: 'bg-warning-soft text-warning',
  bad: 'bg-danger-soft text-danger',
};
const TONE_ICON = { good: CheckCircle2, fix: CircleAlert, bad: CircleX } as const;

/**
 * Đặt câu (issue #501): mỗi vòng tối đa 5 từ, học sinh viết hết rồi nộp một lần để AI chấm
 * chung một lượt. Lỗi thiếu từ, câu quá ngắn được báo ngay ở trình duyệt, không tốn lượt AI.
 */
export function SentenceModeView({
  question,
  round,
  languages,
  onAnswer,
  sessionId,
}: StudyModeProps) {
  const { t } = useTranslation('study');
  const [items] = useState<Question[]>(() => (round?.length ? round : [question]));
  const [values, setValues] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [sent, setSent] = useState<UserAnswer[] | null>(null);
  const [graded, setGraded] = useState<GradeSentencesResult | null>(null);
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const shownAt = useRef(0);
  useEffect(() => {
    shownAt.current = Date.now();
  }, []);
  const guest = !sessionId || sessionId.startsWith('guest-');

  /** Lọc ở trình duyệt như ở API, kể cả câu trùng câu đứng trước trong vòng. */
  const problemOf = (item: Question): SentenceProblem | null => {
    const value = values[item.id] ?? '';
    const problem = checkSentence(item.expected, value);
    if (problem) return problem;
    const key = sentenceKey(value);
    const index = items.indexOf(item);
    return items.slice(0, index).some((other) => sentenceKey(values[other.id] ?? '') === key)
      ? 'duplicate'
      : null;
  };
  const problemText = (item: Question, problem: SentenceProblem) =>
    t(`sentence.problem.${problem}`, {
      term: item.expected,
      min: SENTENCE_RULES.minWords,
      max: SENTENCE_RULES.maxLength,
    });

  const submit = async () => {
    setTouched(Object.fromEntries(items.map(({ id }) => [id, true])));
    if (items.some((item) => problemOf(item) !== null)) return;
    const timeMs = Math.round((Date.now() - shownAt.current) / items.length);
    const answers = items.map((item) => ({
      questionId: item.id,
      value: (values[item.id] ?? '').trim(),
      timeMs,
    }));
    if (guest) {
      // Khách: không có AI, câu qua bước lọc được tính đúng như ở API.
      setSent(answers);
      setGraded({
        results: answers.map(({ questionId }) => ({
          questionId,
          isCorrect: true,
          expected: '',
          problem: null,
          feedback: null,
        })),
        xpEarned: 0,
        remainingToday: null,
      });
      return;
    }
    setPending(true);
    setFailed(false);
    try {
      setGraded(await gradeSentences(sessionId, answers));
      setSent(answers);
    } catch {
      setFailed(true);
    } finally {
      setPending(false);
    }
  };

  /** Ghi đáp án vào phiên với đúng thời gian đã gửi, API nhận ra lô trùng và không tính lại. */
  const next = () => sent?.forEach((answer) => onAnswer(answer));

  const results = new Map(graded?.results.map((result) => [result.questionId, result]));
  const passed = graded?.results.filter(({ isCorrect }) => isCorrect).length ?? 0;

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1 border-b border-border/50 pb-4">
        <h2 className="flex items-center gap-2 text-h2 font-bold">
          <Sparkles aria-hidden className="size-5 text-primary" />
          {t('sentence.title')}
        </h2>
        <p className="max-w-[65ch] text-small text-text-muted">
          {t('sentence.intro', { min: SENTENCE_RULES.minWords })}
        </p>
        {guest ? <p className="text-small text-text-muted">{t('sentence.guestNote')}</p> : null}
      </header>

      <ol className="flex flex-col divide-y divide-border/60">
        {items.map((item, index) => {
          const value = values[item.id] ?? '';
          const problem = touched[item.id] && !graded ? problemOf(item) : null;
          const result = results.get(item.id);
          const inputId = `sentence-${item.id}`;
          const errorId = `${inputId}-error`;
          return (
            <li key={item.id} className="flex flex-col gap-3 py-4 first:pt-0">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-baseline gap-x-2">
                    <span className="text-tiny text-text-muted">{index + 1}.</span>
                    <span lang={languages.term} className="font-card text-h3 font-bold break-words">
                      {item.prompt}
                    </span>
                    {item.phonetic ? (
                      <span className="font-phonetic text-small text-text-muted">
                        {item.phonetic}
                      </span>
                    ) : null}
                  </p>
                  {item.hint ? (
                    <p lang={languages.definition} className="text-small text-text-muted">
                      {item.hint}
                    </p>
                  ) : null}
                </div>
                <AudioButton text={item.prompt} lang={languages.term} label={t('listenTerm')} />
              </div>

              <label htmlFor={inputId} className="sr-only">
                {t('sentence.label', { term: item.prompt })}
              </label>
              <Textarea
                id={inputId}
                lang={languages.term}
                rows={2}
                value={value}
                maxLength={SENTENCE_RULES.maxLength + 20}
                disabled={pending || graded !== null}
                placeholder={index === 0 ? t('sentence.placeholder') : undefined}
                aria-invalid={problem ? true : undefined}
                aria-describedby={problem ? errorId : undefined}
                onChange={(event) =>
                  setValues((all) => ({ ...all, [item.id]: event.target.value }))
                }
                onFocus={(event) => revealAboveKeyboard(event.currentTarget.closest('li'))}
                onBlur={() => value && setTouched((all) => ({ ...all, [item.id]: true }))}
                className="text-body"
              />
              {!graded ? (
                <p className="flex justify-between gap-3 text-tiny">
                  <span id={errorId} className="text-danger" role={problem ? 'alert' : undefined}>
                    {problem ? problemText(item, problem) : ''}
                  </span>
                  <span className="shrink-0 text-text-muted">
                    {t('sentence.words', { count: wordCount(value) })}
                  </span>
                </p>
              ) : null}

              {result ? <ResultRow item={item} result={result} problemText={problemText} /> : null}
            </li>
          );
        })}
      </ol>

      <footer className="flex flex-col gap-3 border-t border-border/50 pt-4">
        {failed ? (
          <p role="alert" className="text-small text-danger">
            {t('sentence.error')}
          </p>
        ) : null}
        {graded ? (
          <>
            <p className="text-h3 font-bold" aria-live="polite">
              {t('sentence.summary', { passed, total: items.length })}
            </p>
            {!guest && graded.remainingToday !== null ? (
              <p className="text-small text-text-muted">
                {graded.remainingToday > 0
                  ? t('sentence.remaining', {
                      count: graded.remainingToday,
                      size: SENTENCE_RULES.roundSize,
                    })
                  : t('sentence.remainingNone')}
              </p>
            ) : null}
            <Button className="min-h-11 w-full sm:w-auto sm:self-start" onClick={next} autoFocus>
              {t('sentence.continue')}
            </Button>
          </>
        ) : (
          <Button
            className="min-h-11 w-full sm:w-auto sm:self-start"
            loading={pending}
            onClick={() => void submit()}
            disabled={items.some((item) => !(values[item.id] ?? '').trim())}
          >
            {pending ? t('sentence.submitting') : t('sentence.submit')}
          </Button>
        )}
      </footer>
    </div>
  );
}

function ResultRow({
  item,
  result,
  problemText,
}: {
  item: Question;
  result: Result;
  problemText: (item: Question, problem: SentenceProblem) => string;
}) {
  const { t } = useTranslation('study');
  const { tone, key } = verdict(result);
  const Icon = TONE_ICON[tone];
  const feedback = result.feedback;
  return (
    <div className="flex flex-col gap-2">
      <p
        className={cn(
          'inline-flex items-center gap-1.5 self-start rounded-full px-3 py-1 text-tiny font-semibold',
          TONE_CLASS[tone],
        )}
      >
        <Icon aria-hidden className="size-4" />
        {t(`sentence.score.${key}`)}
      </p>
      {result.problem ? (
        <p className="text-small text-danger">{problemText(item, result.problem)}</p>
      ) : null}
      {feedback?.corrected ? (
        <p className="border-l-2 border-success pl-3 text-small">
          <span className="text-text-muted">{t('sentence.corrected')}: </span>
          <span className="font-medium">{feedback.corrected}</span>
        </p>
      ) : null}
      {feedback?.comment ? <p className="text-small text-text-muted">{feedback.comment}</p> : null}
    </div>
  );
}
