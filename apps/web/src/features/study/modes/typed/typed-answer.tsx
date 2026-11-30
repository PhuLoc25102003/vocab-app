'use client';

import { getMode, type GradeResult } from '@vocab/shared';
import { Check, X } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { StudyModeProps } from '../views';
import { diffAnswer } from './answer-diff';
import { playCorrectSound } from '@/lib/sound';
import { revealAboveKeyboard } from '@/lib/use-typing-focus';
import { useTranslation } from 'react-i18next';

const MAX_ANSWER_LENGTH = 500;

interface TypedAnswerProps extends StudyModeProps {
  prompt: ReactNode | ((result: GradeResult | null) => ReactNode);
  inputLabel: string;
}

function WrongAnswer({ value, expected }: { value: string; expected: string }) {
  const { before, wrong, after } = diffAnswer(value, expected);
  return (
    <p className="font-card text-h3 break-words">
      {before}
      <del className="text-danger decoration-danger-mark decoration-2">{wrong}</del>
      {after}
    </p>
  );
}

function PhoneticHint({ text }: { text?: string }) {
  return text ? (
    <p className="font-phonetic text-small break-words text-text-muted">{text}</p>
  ) : null;
}

/** Khung chung của các chế độ gõ đáp án: gửi để chấm, xem kết quả, rồi sang câu sau. */
export function TypedAnswer({
  question,
  languages,
  onAnswer,
  onChecked,
  prompt,
  inputLabel,
}: TypedAnswerProps) {
  const { t } = useTranslation('study');
  const [value, setValue] = useState('');
  const [result, setResult] = useState<GradeResult | null>(null);
  const shownAt = useRef(0);
  const timeMs = useRef(0);
  const answered = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    shownAt.current = Date.now();
    // Tránh tự focus trên thiết bị cảm ứng để bàn phím ảo không che mất câu hỏi trước khi người học kịp đọc.
    if (typeof window === 'undefined' || !window.matchMedia?.('(pointer: coarse)').matches) {
      inputRef.current?.focus();
    }
  }, []);

  useEffect(() => {
    if (result) {
      nextRef.current?.focus();
    }
  }, [result]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!result) {
      if (value.trim()) {
        timeMs.current = Date.now() - shownAt.current;
        const answer = { questionId: question.id, value, timeMs: timeMs.current };
        const graded = getMode(question.mode).grade(question, answer);
        if (graded.isCorrect) playCorrectSound();
        setResult(graded);
        onChecked?.(answer);
      }
      return;
    }
    if (!answered.current) {
      answered.current = true;
      onAnswer({ questionId: question.id, value, timeMs: timeMs.current });
    }
  };

  return (
    <form
      onSubmit={submit}
      className="flex flex-1 flex-col gap-6 group-data-[typing=true]/study:gap-3"
    >
      <div
        ref={cardRef}
        className="glass-surface flex scroll-mt-2 flex-col gap-6 rounded-2xl border border-border p-6 shadow-sm group-data-[typing=true]/study:gap-3 group-data-[typing=true]/study:p-4 sm:p-8"
      >
        {typeof prompt === 'function' ? prompt(result) : prompt}

        <div className="flex flex-col gap-2">
          <label htmlFor="study-answer" className="text-small font-medium text-text-muted">
            {inputLabel}
          </label>
          <Input
            ref={inputRef}
            id="study-answer"
            lang={languages.term}
            value={value}
            maxLength={MAX_ANSWER_LENGTH}
            readOnly={result !== null}
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            onChange={(event) => setValue(event.target.value)}
            onFocus={() => revealAboveKeyboard(cardRef.current)}
            className="h-12 text-body"
          />
        </div>

        <div role="status">
          {result?.isCorrect ? (
            <div className="feedback-correct flex flex-col gap-1 rounded-lg bg-success-soft p-4">
              <p className="flex items-center gap-2 font-medium text-success">
                <Check aria-hidden className="size-5 shrink-0" />
                {t('correct')}
              </p>
              <PhoneticHint text={question.phonetic} />
            </div>
          ) : null}
          {result && !result.isCorrect ? (
            <div className="feedback-wrong flex flex-col gap-2 rounded-lg bg-danger-soft p-4">
              <p className="flex items-center gap-2 font-medium text-danger">
                <X aria-hidden className="size-5 shrink-0" />
                {t('wrong')}
              </p>
              <WrongAnswer value={value} expected={result.expected} />
              <p className="text-small text-text-muted">{t('expected')}</p>
              <p lang={languages.term} className="font-card text-h3 break-words text-success">
                {result.expected}
              </p>
              <PhoneticHint text={question.phonetic} />
            </div>
          ) : null}
        </div>
      </div>

      <div className="mt-auto flex flex-col">
        {result ? (
          <Button ref={nextRef} type="submit" className="h-11 font-medium">
            {t('nextQuestion')}
          </Button>
        ) : (
          <Button type="submit" disabled={!value.trim()} className="h-11 font-medium">
            {t('check')}
          </Button>
        )}
      </div>
    </form>
  );
}
