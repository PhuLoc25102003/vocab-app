'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createQuizRoomSchema,
  QUIZ_DEFAULT_QUESTIONS,
  QUIZ_MAX_QUESTIONS,
  QUIZ_OPEN_HOURS,
  QUIZ_QUESTION_COUNTS,
  QUIZ_SKILLS,
  QUIZ_TIME_LIMITS,
  type QuizSkill,
} from '@vocab/shared';
import { ClipboardCheck, Headphones, ListChecks, PenLine, TextCursorInput } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { Route } from 'next';
import { useRouter } from 'next/navigation';
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Combobox } from '@/components/common/combobox';
import { FormDialog } from '@/components/common/form-dialog';
import { FormField, SelectField } from '@/components/common/form-field';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { formErrorMessage } from '@/lib/form-errors';
import { translateValidation } from '@/lib/validation-message';
import { createQuizRoom, listMySetsForQuiz, quizKeys } from '../api';

const SKILL_ICONS: Record<QuizSkill, LucideIcon> = {
  MCQ: ListChecks,
  WRITE: PenLine,
  DICTATION: Headphones,
  CLOZE: TextCursorInput,
};
const DEFAULT_MINUTES = '10';

export interface QuizSetChoice {
  id: string;
  title: string;
  cardCount: number;
  /** Có thẻ nào có câu ví dụ để hỏi Điền từ không. */
  canCloze: boolean;
}

/**
 * Tạo phòng kiểm tra: mặc định kết hợp mọi kỹ năng, bỏ bớt là thành kiểm tra lẻ. Mở từ trang bộ từ
 * thì có sẵn `set`, mở từ danh sách phòng thì chọn trong bộ từ của giáo viên.
 */
export function CreateQuizDialog({
  set,
  open,
  onOpenChange,
}: {
  set?: QuizSetChoice;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useTranslation(['quiz', 'common']);
  const router = useRouter();
  const queryClient = useQueryClient();
  const answersId = useId();
  const answersHintId = useId();
  const usable = QUIZ_SKILLS.filter((skill) => skill !== 'CLOZE' || set?.canCloze !== false);
  const sets = useQuery({
    queryKey: quizKeys.mySets,
    queryFn: listMySetsForQuiz,
    enabled: open && !set,
  });
  const [setId, setSetId] = useState(set?.id ?? '');
  const [title, setTitle] = useState(set?.title ?? '');
  const [skills, setSkills] = useState<QuizSkill[]>(usable);
  const [count, setCount] = useState(QUIZ_DEFAULT_QUESTIONS);
  const [minutes, setMinutes] = useState(DEFAULT_MINUTES);
  const [showAnswers, setShowAnswers] = useState(true);
  const [errors, setErrors] = useState<Partial<Record<string, string>>>({});
  const create = useMutation({ mutationFn: createQuizRoom });

  const cardCount = set?.cardCount ?? sets.data?.find(({ id }) => id === setId)?.cardCount;
  const max = Math.min(cardCount ?? QUIZ_MAX_QUESTIONS, QUIZ_MAX_QUESTIONS);
  const counts = [...QUIZ_QUESTION_COUNTS.filter((value) => value < max), max];
  const questionCount = Math.min(count, max);

  const submit = () => {
    const parsed = createQuizRoomSchema.safeParse({
      setId,
      title,
      skills,
      questionCount,
      timeLimitMinutes: minutes === '' ? null : Number(minutes),
      showAnswers,
    });
    if (!parsed.success) {
      const next: Partial<Record<string, string>> = {};
      for (const { path, message } of parsed.error.issues) {
        next[String(path[0])] ??= translateValidation(message);
      }
      setErrors(next);
      return;
    }
    setErrors({});
    create.mutate(parsed.data, {
      onSuccess: (room) => {
        queryClient.setQueryData(quizKeys.detail(room.id), room);
        void queryClient.invalidateQueries({ queryKey: quizKeys.all });
        onOpenChange(false);
        router.push(`/classes/quizzes/${room.id}` as Route);
      },
    });
  };

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={t('create.title')}
      description={t('create.description')}
      submitLabel={t('create.submit')}
      pending={create.isPending}
      error={create.error ? formErrorMessage(create.error) : null}
      footerNote={t('create.openNote', { count: QUIZ_OPEN_HOURS })}
      size="lg"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      {set ? null : sets.isPending ? (
        <Skeleton className="h-11 w-full" />
      ) : sets.isError ? (
        <div role="alert" className="flex flex-wrap items-center gap-2 text-small text-danger">
          {t('create.setsFailed')}
          <Button type="button" variant="secondary" onClick={() => void sets.refetch()}>
            {t('common:actions.retry')}
          </Button>
        </div>
      ) : (
        <Combobox
          label={t('create.set')}
          placeholder={t('create.setPlaceholder')}
          emptyText={t('create.noSetMatch')}
          hint={sets.data.length === 0 ? t('create.noSets') : undefined}
          value={setId}
          onChange={(next) => {
            const previous = sets.data.find(({ id }) => id === setId)?.title ?? '';
            setSetId(next);
            // Tên phòng đi theo bộ từ cho tới khi giáo viên tự sửa.
            if (title === previous) setTitle(sets.data.find(({ id }) => id === next)?.title ?? '');
          }}
          error={errors.setId}
          inline
          options={sets.data
            .filter((option) => option.cardCount > 0)
            .map((option) => ({
              value: option.id,
              label: option.title,
              description: t('create.cards', { count: option.cardCount }),
            }))}
        />
      )}
      <FormField
        label={t('create.name')}
        hint={t('create.nameHint')}
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        error={errors.title}
      />
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-small font-medium">{t('create.skills')}</legend>
        <p className="text-small text-text-muted">
          {skills.length === 1
            ? t('create.single', { skill: t(`skills.${skills[0]!}`) })
            : t('create.mixed')}
        </p>
        <div className="grid gap-2 sm:grid-cols-2">
          {QUIZ_SKILLS.map((skill) => {
            const Icon = SKILL_ICONS[skill];
            const disabled = !usable.includes(skill);
            return (
              <label
                key={skill}
                className="flex min-h-11 cursor-pointer items-start gap-3 rounded-md border border-border-strong bg-surface p-3 transition-colors duration-fast ease-standard has-checked:border-primary has-checked:bg-primary-soft has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus has-disabled:cursor-not-allowed has-disabled:opacity-60"
              >
                <input
                  type="checkbox"
                  className="mt-0.5 size-5 shrink-0 accent-primary"
                  checked={skills.includes(skill)}
                  disabled={disabled}
                  onChange={() =>
                    setSkills((current) =>
                      QUIZ_SKILLS.filter((item) =>
                        item === skill ? !current.includes(item) : current.includes(item),
                      ),
                    )
                  }
                />
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="flex items-center gap-2 font-medium">
                    <Icon aria-hidden className="size-4 shrink-0 text-primary" />
                    {t(`skills.${skill}`)}
                  </span>
                  <span className="text-small text-text-muted">
                    {disabled ? t('create.noExamples') : t(`skillHint.${skill}`)}
                  </span>
                </span>
              </label>
            );
          })}
        </div>
        {errors.skills ? (
          <p role="alert" className="text-small text-danger">
            {errors.skills}
          </p>
        ) : null}
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          label={t('create.count')}
          value={String(questionCount)}
          onChange={(event) => setCount(Number(event.target.value))}
        >
          {counts.map((value) => (
            <option key={value} value={value}>
              {t(value === cardCount ? 'create.allCards' : 'create.questions', { count: value })}
            </option>
          ))}
        </SelectField>
        <SelectField
          label={t('create.time')}
          value={minutes}
          onChange={(event) => setMinutes(event.target.value)}
        >
          <option value="">{t('create.noLimit')}</option>
          {QUIZ_TIME_LIMITS.map((value) => (
            <option key={value} value={value}>
              {t('create.minutes', { count: value })}
            </option>
          ))}
        </SelectField>
      </div>
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <span id={answersId}>{t('create.showAnswers')}</span>
          <span id={answersHintId} className="text-small text-text-muted">
            {t('create.showAnswersHint')}
          </span>
        </div>
        <Switch
          aria-labelledby={answersId}
          aria-describedby={answersHintId}
          checked={showAnswers}
          onCheckedChange={setShowAnswers}
        />
      </div>
    </FormDialog>
  );
}

/** Nút trên trang bộ từ. Hộp thoại chỉ tạo khi mở để mỗi lần mở là form mới. */
export function QuickQuizButton({
  set,
  variant,
}: {
  set: QuizSetChoice;
  /** `secondary` khi cạnh nó đã có nút chính khác. */
  variant?: 'primary' | 'secondary';
}) {
  const { t } = useTranslation('quiz');
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant={variant} onClick={() => setOpen(true)}>
        <ClipboardCheck aria-hidden className="size-4 shrink-0" />
        {t('create.button')}
      </Button>
      {open ? <CreateQuizDialog set={set} open onOpenChange={setOpen} /> : null}
    </>
  );
}
