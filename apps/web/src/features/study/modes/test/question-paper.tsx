'use client';

import type { QuizSkill, StudyMode } from '@vocab/shared';
import { Check, ChevronUp, ClipboardCheck, Headphones, ListChecks, PenLine } from 'lucide-react';
import { useId, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from 'react';
import { AudioButton } from '@/components/common/audio-button';
import { CardImage } from '@/components/common/card-image';
import { FormError } from '@/components/common/form-message';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { revealAboveKeyboard } from '@/lib/use-typing-focus';
import { useTranslation } from 'react-i18next';

const MAX_ANSWER_LENGTH = 500;

/** Câu trong đề. Có `choices` là trắc nghiệm, không có là gõ từ. */
export interface PaperQuestion {
  id: string;
  mode: StudyMode | QuizSkill;
  prompt: string;
  choices?: string[];
  hint?: string;
  imageUrl?: string;
}

interface QuestionPaperProps {
  items: PaperQuestion[];
  languages: { term: string; definition: string };
  values: Record<string, string>;
  onChange: (id: string, value: string) => void;
  /** Gọi khi học sinh nộp bài và đã đồng ý với các câu bỏ trống. */
  onSubmit: () => void;
  pending?: boolean;
  /** Đồng hồ của phòng kiểm tra, nằm đầu hàng nộp bài. */
  timer?: ReactNode;
  /** Lỗi nộp bài, nằm ngay trên hàng nộp bài. */
  error?: ReactNode;
}

/**
 * Đề hiện mọi câu cùng lúc, không chấm từng câu. Dùng cho chế độ Kiểm tra và phòng kiểm tra nhanh
 * của giáo viên. Nghe viết chỉ có nút nghe vì hiện chữ là lộ đáp án.
 */
export function QuestionPaper({
  items,
  languages,
  values,
  onChange,
  onSubmit,
  pending = false,
  timer,
  error,
}: QuestionPaperProps) {
  const { t } = useTranslation('study');
  const [confirmBlank, setConfirmBlank] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const paletteId = useId();
  const formRef = useRef<HTMLFormElement>(null);

  const blankCount = items.filter(({ id }) => !values[id]?.trim()).length;
  const answeredCount = items.length - blankCount;

  const setValue = (id: string, value: string) => {
    onChange(id, value);
    setConfirmBlank(false);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (blankCount > 0 && !confirmBlank) {
      setConfirmBlank(true);
      return;
    }
    onSubmit();
  };

  // Enter trong ô gõ chuyển sang câu sau, không nộp cả bài.
  const focusNext = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== 'Enter') {
      return;
    }
    event.preventDefault();
    const fields = [...(formRef.current?.querySelectorAll<HTMLElement>('[data-answer]') ?? [])];
    fields[fields.indexOf(event.currentTarget) + 1]?.focus();
  };

  const scrollToQuestion = (index: number) => {
    const el = document.getElementById(`test-q-${index}`);
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
  };

  return (
    <form ref={formRef} onSubmit={submit} noValidate className="flex flex-1 flex-col gap-6">
      {/* Danh sách câu hỏi */}
      <ol className="flex flex-col gap-6">
        {items.map((item, index) => {
          const number = index + 1;
          const dictation = item.mode === 'DICTATION';
          const cloze = item.mode === 'CLOZE';
          const promptLang =
            item.choices || dictation || cloze ? languages.term : languages.definition;
          const answerLang = item.choices ? languages.definition : languages.term;
          const isAnswered = Boolean(values[item.id]?.trim());

          return (
            <li
              key={item.id}
              id={`test-q-${index}`}
              className={cn(
                'glass-surface group relative flex scroll-mt-2 flex-col gap-5 rounded-2xl border p-4 transition-colors duration-fast sm:p-6',
                isAnswered ? 'border-border-strong/80' : 'border-border hover:border-border-strong',
              )}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-small font-bold text-primary tabular-nums">
                    {t('test.question', { number })}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-2.5 py-0.5 text-tiny font-medium text-primary">
                    {item.choices ? (
                      <>
                        <ListChecks aria-hidden className="size-3" />
                        {t('test.badgeChoice')}
                      </>
                    ) : dictation ? (
                      <>
                        <Headphones aria-hidden className="size-3" />
                        {t('test.badgeDictation')}
                      </>
                    ) : cloze ? (
                      <>
                        <PenLine aria-hidden className="size-3" />
                        {t('test.badgeCloze')}
                      </>
                    ) : (
                      <>
                        <PenLine aria-hidden className="size-3" />
                        {t('test.badgeWrite')}
                      </>
                    )}
                  </span>
                  {isAnswered ? (
                    <span
                      aria-hidden
                      className="inline-flex items-center gap-1 text-tiny text-success font-medium"
                    >
                      <Check className="size-3.5" />
                    </span>
                  ) : null}
                </div>
              </div>

              <div className="flex flex-col gap-4">
                {/* Ảnh minh hoạ câu hỏi nếu có - căn giữa, cùng kích thước cân đối như các chế độ khác */}
                {item.imageUrl ? (
                  <div className="flex justify-center">
                    <div className="w-full max-w-[480px] overflow-hidden rounded-xl border border-border/60 bg-bg">
                      <CardImage
                        src={item.imageUrl}
                        alt={t('test.imageAlt')}
                        className="h-52 sm:h-64 w-full object-cover"
                      />
                    </div>
                  </div>
                ) : null}

                {/* Prompt câu hỏi & Audio */}
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border/50 pb-4">
                  <div className="flex min-w-0 flex-col gap-1">
                    {dictation ? (
                      <p className="text-h3">{t('test.dictationPrompt')}</p>
                    ) : (
                      <p
                        lang={promptLang}
                        className="min-w-0 font-card text-h2 font-bold break-words text-text"
                      >
                        {item.prompt}
                      </p>
                    )}
                    {item.hint ? (
                      <p lang={languages.definition} className="break-words text-text-muted">
                        {t('test.hint', { hint: item.hint })}
                      </p>
                    ) : null}
                  </div>
                  {cloze ? null : (
                    <AudioButton
                      text={item.prompt}
                      lang={promptLang}
                      label={
                        dictation
                          ? t('test.listenQuestion', { number })
                          : t(item.choices ? 'listenTerm' : 'listenDefinition')
                      }
                      withSlow
                    />
                  )}
                </div>
              </div>

              {/* Phần câu trả lời */}
              {item.choices ? (
                <fieldset className="grid gap-2.5 sm:grid-cols-2">
                  <legend className="sr-only">{t('test.chooseFor', { number })}</legend>
                  {item.choices.map((choice, choiceIndex) => {
                    const isSelected = values[item.id] === choice;
                    const letter = String.fromCharCode(65 + choiceIndex);
                    return (
                      <label
                        key={choice}
                        className={cn(
                          'group/opt relative flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border p-3.5 transition-colors duration-fast ease-standard',
                          isSelected
                            ? 'border-primary bg-primary-soft ring-1 ring-primary'
                            : 'border-border-strong bg-surface hover:border-primary/50 hover:bg-primary-soft/40',
                        )}
                      >
                        <span
                          aria-hidden="true"
                          className={cn(
                            'flex size-6 shrink-0 items-center justify-center rounded-md text-tiny font-bold transition-colors',
                            isSelected
                              ? 'bg-primary text-primary-fg'
                              : 'border border-border bg-bg text-text-muted group-hover/opt:bg-primary-soft group-hover/opt:text-primary',
                          )}
                        >
                          {letter}
                        </span>
                        <input
                          type="radio"
                          name={item.id}
                          value={choice}
                          checked={isSelected}
                          onChange={() => setValue(item.id, choice)}
                          data-answer={choiceIndex === 0 ? '' : undefined}
                          className="sr-only"
                        />
                        <span lang={answerLang} className="min-w-0 flex-1 font-medium break-words">
                          {choice}
                        </span>
                      </label>
                    );
                  })}
                </fieldset>
              ) : (
                <div className="flex flex-col gap-1.5">
                  <Input
                    aria-label={t('test.typeFor', { number })}
                    lang={answerLang}
                    value={values[item.id] ?? ''}
                    placeholder={t('test.inputPlaceholder')}
                    maxLength={MAX_ANSWER_LENGTH}
                    autoComplete="off"
                    autoCapitalize="off"
                    autoCorrect="off"
                    spellCheck={false}
                    data-answer=""
                    onChange={(event) => setValue(item.id, event.target.value)}
                    onKeyDown={focusNext}
                    onFocus={(event) => revealAboveKeyboard(event.currentTarget.closest('li'))}
                    className="h-12 rounded-lg border-border-strong px-4 text-body focus-visible:ring-primary"
                  />
                </div>
              )}
            </li>
          );
        })}
      </ol>

      {/* Thanh nộp bài dính dưới: bấm số câu đã làm để mở bảng nhảy tới từng câu, ở đâu cũng dùng được. */}
      <div className="glass-sticky-bar sticky bottom-4 z-20 mt-4 flex flex-col gap-3 rounded-sheet px-4 py-3 group-data-[typing=true]/study:hidden">
        <div
          id={paletteId}
          className={cn(
            'grid transition-[grid-template-rows] duration-base ease-standard motion-reduce:transition-none',
            paletteOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]',
          )}
        >
          <div inert={!paletteOpen} className="min-h-0 overflow-hidden">
            <div
              role="group"
              aria-label={t('test.jumpTo')}
              className="flex max-h-48 flex-wrap gap-1.5 overflow-y-auto overscroll-contain pb-1"
            >
              {items.map((item, index) => {
                const isDone = Boolean(values[item.id]?.trim());
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setPaletteOpen(false);
                      scrollToQuestion(index);
                    }}
                    aria-label={t('test.question', { number: index + 1 })}
                    className={cn(
                      'flex size-11 items-center justify-center rounded-full text-tiny font-semibold',
                      isDone ? 'glass-button-tint' : 'glass-button text-text-muted hover:text-text',
                    )}
                  >
                    {index + 1}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
        <span aria-hidden className="h-1 overflow-hidden rounded-full bg-border">
          <span
            className="block h-full w-full origin-left bg-primary transition-transform duration-base ease-standard"
            style={{ transform: `scaleX(${answeredCount / (items.length || 1)})` }}
          />
        </span>
        {error}
        {confirmBlank ? <FormError>{t('test.blank', { count: blankCount })}</FormError> : null}
        {/* Một hàng trên điện thoại để không che câu hỏi: thời gian, số câu đã làm, nộp bài. */}
        <div className="flex items-center gap-2 sm:gap-4">
          {timer}
          <button
            type="button"
            aria-expanded={paletteOpen}
            aria-controls={paletteId}
            onClick={() => setPaletteOpen((open) => !open)}
            className="flex min-h-11 min-w-11 shrink-0 items-center gap-1.5 rounded-md px-2 text-left text-small font-semibold hover:bg-primary-soft sm:gap-2"
          >
            <ClipboardCheck aria-hidden className="size-5 shrink-0 text-primary max-sm:hidden" />
            <span className="max-sm:sr-only">
              {t('test.answeredCount', { answered: answeredCount, total: items.length })}
            </span>
            <span aria-hidden className="tabular-nums sm:hidden">
              {answeredCount}/{items.length}
            </span>
            {blankCount === 0 ? (
              <Check aria-label={t('test.allAnswered')} className="size-4 shrink-0 text-success" />
            ) : null}
            <ChevronUp
              aria-hidden
              className={cn(
                'size-4 shrink-0 text-text-muted transition-transform duration-fast motion-reduce:transition-none',
                paletteOpen ? 'rotate-180' : '',
              )}
            />
          </button>
          <p className="text-tiny text-text-muted max-sm:sr-only">{t('test.intro')}</p>
          <Button
            type="submit"
            loading={pending}
            className="ml-auto h-11 shrink-0 px-5 font-semibold sm:px-8"
          >
            {t(confirmBlank ? 'test.submitAnyway' : 'test.submit')}
          </Button>
        </div>
      </div>
    </form>
  );
}
