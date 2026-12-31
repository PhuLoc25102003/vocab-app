'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createAssignmentSchema,
  STUDY_MODE_ORDER,
  WORD_RAIN_MIN_CARDS,
  type SetOption,
  type StudyMode,
} from '@vocab/shared';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Clock,
  Compass,
  GripVertical,
  Plus,
  Sparkles,
} from 'lucide-react';
import type { Route } from 'next';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { DateTimeField } from '@/components/common/date-time-field';
import { FormDialog } from '@/components/common/form-dialog';
import { Combobox } from '@/components/common/combobox';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { formErrorMessage } from '@/lib/form-errors';
import { cn } from '@/lib/utils';
import { classKeys, createAssignment, listClassOptions, listMySetsForAssigning } from '../api';
import { translateValidation } from '@/lib/validation-message';
import { useTranslation } from 'react-i18next';

type FieldErrors = Partial<
  Record<'classId' | 'setId' | 'modes' | 'dueAt' | 'shareToClass', string>
>;

/** Giá trị `YYYY-MM-DDTHH:mm` không có múi giờ, hiểu theo giờ máy của giáo viên rồi đổi sang ISO. */
function toIsoDue(local: string): string | null {
  if (!local) return null;
  const date = new Date(local);
  return Number.isNaN(date.getTime()) ? 'invalid' : date.toISOString();
}

/** Giống lộ trình "Bắt đầu học": nhận mặt từ, chọn nghĩa, ghép nhanh, rồi tự viết lại. */
const DEFAULT_MODES: StudyMode[] = ['FLASHCARD', 'MCQ', 'MATCH', 'WRITE'];

/** Các lộ trình gợi ý 1 chạm cho giáo viên theo mục tiêu buổi học. */
const MODE_PRESETS = [
  { key: 'learn', labelKey: 'assign.presetLearn', modes: DEFAULT_MODES },
  {
    key: 'allSkills',
    labelKey: 'assign.presetAllSkills',
    modes: ['FLASHCARD', 'DICTATION', 'SPEAK', 'CLOZE', 'WRITE'] as StudyMode[],
  },
  { key: 'review', labelKey: 'assign.presetReview', modes: ['MCQ', 'MATCH'] as StudyMode[] },
  {
    key: 'listenSpeak',
    labelKey: 'assign.presetListenSpeak',
    modes: ['DICTATION', 'SPEAK', 'CLOZE'] as StudyMode[],
  },
  { key: 'test', labelKey: 'assign.presetTest', modes: ['TEST'] as StudyMode[] },
  { key: 'fun', labelKey: 'assign.presetFun', modes: ['MATCH', 'WORD_RAIN'] as StudyMode[] },
] as const;

/** Ước lượng số giây trung bình cho mỗi thẻ theo từng chế độ để báo tổng thời gian làm bài. */
const SECONDS_PER_CARD: Record<StudyMode, number> = {
  FLASHCARD: 6,
  MCQ: 8,
  MATCH: 5,
  WRITE: 14,
  LEARN: 16,
  DICTATION: 12,
  CLOZE: 14,
  SPEAK: 12,
  SENTENCE: 20,
  TEST: 12,
  WORD_RAIN: 8,
};

function estimateMinutes(cardCount: number, modes: StudyMode[]): number {
  const totalSeconds = modes.reduce(
    (sum, mode) => sum + cardCount * (SECONDS_PER_CARD[mode] ?? 10),
    0,
  );
  return Math.max(1, Math.round(totalSeconds / 60));
}

function minCardsRequired(mode: StudyMode): number | null {
  if (mode === 'MATCH') return 2;
  if (mode === 'WORD_RAIN') return WORD_RAIN_MIN_CARDS;
  return null;
}

/** Bộ ít thẻ không chơi được vài chế độ. Chưa biết số thẻ thì coi như đủ. */
function fitsCards(mode: StudyMode, cardCount = WORD_RAIN_MIN_CARDS): boolean {
  const required = minCardsRequired(mode);
  return required === null || cardCount >= required;
}

interface AssignDialogProps {
  /** Lớp cố định khi mở từ trang lớp. Không có thì hiện ô chọn trong các lớp đang dạy. */
  classId?: string;
  /** Bộ từ cố định khi mở từ trang bộ từ. Không có thì hiện ô chọn bộ. */
  set?: SetOption;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAssigned?: () => void;
}

/** Giao bộ từ cho lớp: chọn bộ, lộ trình gợi ý 1 chạm hoặc tự kéo-thả sắp xếp, hạn nộp & tóm tắt thời lượng. */
export function AssignDialog({
  classId: fixedClassId,
  set: fixedSet,
  open,
  onOpenChange,
  onAssigned,
}: AssignDialogProps) {
  const { t } = useTranslation(['classes', 'common']);
  const router = useRouter();
  const queryClient = useQueryClient();
  const sets = useQuery({
    queryKey: classKeys.mySets,
    queryFn: listMySetsForAssigning,
    enabled: open && !fixedSet,
  });
  const classes = useQuery({
    queryKey: classKeys.options,
    queryFn: listClassOptions,
    enabled: open && !fixedClassId,
  });
  const [pickedClassId, setPickedClassId] = useState('');
  // Chỉ dạy một lớp thì chọn sẵn, đỡ một lần bấm.
  const onlyClassId = classes.data?.length === 1 ? classes.data[0]?.id : undefined;
  const classId = fixedClassId ?? (pickedClassId || onlyClassId || '');
  const assign = useMutation({
    mutationFn: (dto: Parameters<typeof createAssignment>[1]) => createAssignment(classId, dto),
  });
  const initialModes = DEFAULT_MODES.filter((mode) => fitsCards(mode, fixedSet?.cardCount));
  const [pickedSetId, setPickedSetId] = useState('');
  const setId = fixedSet?.id ?? pickedSetId;
  const [modes, setModes] = useState<StudyMode[]>(initialModes);
  const [due, setDue] = useState('');
  const [share, setShare] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  const selected = fixedSet ?? sets.data?.find((set) => set.id === setId);
  const isPrivate = selected?.visibility === 'PRIVATE';
  const hasNoSets = !fixedSet && sets.data?.length === 0;
  const hasNoClasses = !fixedClassId && classes.data?.length === 0;
  const dirty = pickedSetId !== '' || due !== '' || modes.join() !== initialModes.join();

  const close = (next: boolean) => {
    if (!next) {
      setPickedClassId('');
      setPickedSetId('');
      setModes(initialModes);
      setDue('');
      setShare(false);
      setErrors({});
      setDragIndex(null);
      assign.reset();
    }
    onOpenChange(next);
  };

  const toggle = (mode: StudyMode) =>
    setModes((current) =>
      current.includes(mode) ? current.filter((item) => item !== mode) : [...current, mode],
    );

  const move = (from: number, to: number) =>
    setModes((current) => {
      if (from === to || from < 0 || to < 0 || from >= current.length || to >= current.length) {
        return current;
      }
      const next = [...current];
      const [item] = next.splice(from, 1);
      if (item) next.splice(to, 0, item);
      return next;
    });

  const tooFewCards = (mode: StudyMode) => !fitsCards(mode, selected?.cardCount);

  const applyPreset = (presetModes: StudyMode[]) => {
    const valid = presetModes.filter((mode) => !tooFewCards(mode));
    setModes(valid);
  };

  const submit = () => {
    const parsed = createAssignmentSchema.safeParse({
      setId,
      modes,
      dueAt: toIsoDue(due),
      shareToClass: isPrivate ? share : undefined,
    });
    const next: FieldErrors = {};
    if (!classId) next.classId = t('assign.chooseClass');
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (key === 'setId' || key === 'modes' || key === 'dueAt')
          next[key] ??= translateValidation(issue.message);
      }
    }
    if (isPrivate && !share) next.shareToClass = t('assign.agreeShare');
    setErrors(next);
    if (!parsed.success || Object.keys(next).length) return;
    assign.mutate(parsed.data, {
      onSuccess: async (created) => {
        await queryClient.invalidateQueries({ queryKey: classKeys.all });
        if (isPrivate) await queryClient.invalidateQueries({ queryKey: classKeys.mySets });
        toast.success(
          t('assign.done', { title: created.setTitle }),
          // Ở trang lớp bài mới hiện ngay trong danh sách, nơi khác thì cho mở thẳng.
          fixedClassId
            ? undefined
            : {
                action: {
                  label: t('assign.viewResults'),
                  onClick: () =>
                    router.push(`/classes/${classId}/assignments/${created.id}` as Route),
                },
              },
        );
        onAssigned?.();
        close(false);
      },
    });
  };

  const setHint = (set: SetOption) =>
    `${t('assign.setCards', { count: set.cardCount })}${set.visibility === 'PRIVATE' ? t('assign.private') : ''}`;

  const others = STUDY_MODE_ORDER.filter((mode) => !modes.includes(mode));

  const blocked = hasNoSets || hasNoClasses;
  const footerNote = blocked ? null : selected && modes.length > 0 ? (
    <span className="inline-flex items-center gap-1.5 tabular-nums">
      <Clock aria-hidden className="size-4 shrink-0 text-primary" />
      {t('assign.summaryWithSet', {
        cards: selected.cardCount,
        modes: modes.length,
        minutes: estimateMinutes(selected.cardCount, modes),
      })}
    </span>
  ) : modes.length > 0 ? (
    <span className="tabular-nums">{t('assign.summaryModesOnly', { modes: modes.length })}</span>
  ) : null;

  return (
    <FormDialog
      open={open}
      onOpenChange={close}
      title={t('assign.title')}
      description={t('assign.description')}
      submitLabel={t('assign.title')}
      pending={assign.isPending}
      error={assign.error ? formErrorMessage(assign.error) : null}
      dirty={dirty}
      size="lg"
      footerNote={footerNote}
      hideSubmit={blocked}
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      {hasNoClasses ? (
        <div className="flex flex-col items-start gap-4 py-2">
          <p className="max-w-[65ch] text-text-muted">{t('assign.noClasses')}</p>
          <Button asChild onClick={() => close(false)}>
            <Link href="/classes">
              <Plus aria-hidden className="size-4" />
              {t('assign.createClass')}
            </Link>
          </Button>
        </div>
      ) : hasNoSets ? (
        <div className="glass-surface flex flex-col items-center gap-4 rounded-xl border border-border px-6 py-8 text-center">
          <span
            aria-hidden
            className="flex size-12 items-center justify-center rounded-full bg-primary-soft text-primary"
          >
            <BookOpen className="size-6" />
          </span>
          <p className="max-w-sm text-small text-text-muted">{t('assign.noSets')}</p>
          <div className="flex flex-wrap justify-center gap-2">
            <Button asChild onClick={() => close(false)}>
              <Link href={'/sets/new' as Route}>
                <Plus aria-hidden className="size-4" />
                {t('assign.createSet')}
              </Link>
            </Button>
            <Button asChild variant="secondary" onClick={() => close(false)}>
              <Link href={'/explore' as Route}>
                <Compass aria-hidden className="size-4" />
                {t('assign.exploreSets')}
              </Link>
            </Button>
          </div>
        </div>
      ) : (
        <>
          {fixedSet ? (
            <p className="flex min-w-0 items-center gap-3 rounded-md bg-primary-soft px-3.5 py-2.5">
              <BookOpen aria-hidden className="size-5 shrink-0 text-primary" />
              <span className="flex min-w-0 flex-col">
                <span className="font-semibold wrap-anywhere">{fixedSet.title}</span>
                <span className="text-small text-text-muted">{setHint(fixedSet)}</span>
              </span>
            </p>
          ) : null}
          <div
            className={cn(
              'grid gap-3',
              fixedClassId || fixedSet ? 'grid-cols-1' : 'sm:grid-cols-2',
            )}
          >
            {fixedClassId ? null : classes.isPending ? (
              <Skeleton className="h-11 w-full self-end" />
            ) : classes.isError ? (
              <p role="alert" className="self-end text-small text-danger">
                {t('assign.classesFailed')}{' '}
                <button
                  type="button"
                  className="inline-flex min-h-11 items-center underline underline-offset-4"
                  onClick={() => void classes.refetch()}
                >
                  {t('common:actions.retry')}
                </button>
              </p>
            ) : (
              <Combobox
                label={t('assign.class')}
                placeholder={t('assign.classPlaceholder')}
                value={classId}
                onChange={setPickedClassId}
                error={errors.classId}
                options={classes.data.map(({ id, name }) => ({ value: id, label: name }))}
                inline
              />
            )}
            {fixedSet ? null : sets.isPending ? (
              <Skeleton className="h-11 w-full self-end" />
            ) : sets.isError ? (
              <p role="alert" className="self-end text-small text-danger">
                {t('assign.setsFailed')}{' '}
                <button
                  type="button"
                  className="inline-flex min-h-11 items-center underline underline-offset-4"
                  onClick={() => void sets.refetch()}
                >
                  {t('common:actions.retry')}
                </button>
              </p>
            ) : (
              <Combobox
                label={t('assign.set')}
                placeholder={t('assign.setPlaceholder')}
                emptyText={t('assign.noSetMatch')}
                value={setId}
                onChange={(next) => {
                  setPickedSetId(next);
                  setShare(false);
                  const cardCount = sets.data?.find(({ id }) => id === next)?.cardCount;
                  setModes((current) => current.filter((mode) => fitsCards(mode, cardCount)));
                }}
                error={errors.setId}
                inline
                options={(sets.data ?? []).map((set) => ({
                  value: set.id,
                  label: set.title,
                  description: setHint(set),
                }))}
              />
            )}
          </div>

          {isPrivate ? (
            <div className="flex flex-col gap-1 rounded-xl border border-border-strong bg-primary-soft p-3.5 text-small">
              <p>{t('assign.privateNote')}</p>
              <label className="flex min-h-11 cursor-pointer items-center gap-2 font-medium">
                <input
                  type="checkbox"
                  className="size-5 accent-primary"
                  checked={share}
                  onChange={(event) => setShare(event.target.checked)}
                />
                {t('assign.share')}
              </label>
              {errors.shareToClass ? <p className="text-danger">{errors.shareToClass}</p> : null}
            </div>
          ) : null}

          <fieldset className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <legend className="text-small font-medium">{t('assign.modes')}</legend>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={others.every((mode) => tooFewCards(mode))}
                  onClick={() =>
                    setModes([...modes, ...others.filter((mode) => !tooFewCards(mode))])
                  }
                  className="glass-button-ghost min-h-9 rounded-full px-2.5 text-tiny font-medium text-primary disabled:opacity-40"
                >
                  {t('assign.selectAll')}
                </button>
                <button
                  type="button"
                  disabled={modes.length === 0}
                  onClick={() => setModes([])}
                  className="glass-button-ghost min-h-9 rounded-full px-2.5 text-tiny font-medium text-text-muted disabled:opacity-40"
                >
                  {t('assign.clear')}
                </button>
              </div>
            </div>

            {/* Gợi ý lộ trình 1 chạm theo mục tiêu dạy học */}
            <div
              role="group"
              aria-label={t('assign.presetsLabel')}
              className="flex flex-wrap items-center gap-1.5"
            >
              <Sparkles aria-hidden className="mr-0.5 size-4 shrink-0 text-primary" />
              {MODE_PRESETS.map((preset) => {
                const available = preset.modes.filter((mode) => !tooFewCards(mode));
                const active =
                  available.length > 0 &&
                  modes.length === available.length &&
                  modes.every((mode, i) => mode === available[i]);
                return (
                  <button
                    key={preset.key}
                    type="button"
                    aria-pressed={active}
                    disabled={available.length === 0}
                    onClick={() => applyPreset(preset.modes)}
                    className={cn(
                      'min-h-9 rounded-full px-3 text-small transition-colors disabled:opacity-40',
                      active
                        ? 'glass-button-tint font-medium text-primary-fg'
                        : 'glass-button text-text',
                    )}
                  >
                    {t(preset.labelKey)}
                  </button>
                );
              })}
            </div>

            {/* Lộ trình đã chọn: dạng step-chip gọn gàng, hỗ trợ kéo-thả & nút mũi tên */}
            {modes.length > 0 ? (
              <div className="flex flex-col gap-1.5 rounded-xl border border-border bg-bg/60 p-3">
                <p className="text-tiny text-text-muted">{t('assign.selectedFlow')}</p>
                <ol className="flex flex-wrap items-center gap-2">
                  {modes.map((mode, index) => (
                    <li
                      key={mode}
                      draggable
                      onDragStart={() => setDragIndex(index)}
                      onDragOver={(event) => {
                        event.preventDefault();
                        if (dragIndex !== null && dragIndex !== index) {
                          move(dragIndex, index);
                          setDragIndex(index);
                        }
                      }}
                      onDragEnd={() => setDragIndex(null)}
                      className={cn(
                        'inline-flex min-h-11 items-center gap-1 rounded-full border border-primary/50 bg-primary-soft pr-1 pl-2.5 text-small transition-shadow',
                        dragIndex === index && 'opacity-70 ring-2 ring-primary/40',
                      )}
                    >
                      <GripVertical
                        aria-hidden
                        className="hidden size-3.5 shrink-0 cursor-grab text-primary/60 sm:inline"
                      />
                      <label className="flex cursor-pointer items-center gap-1.5 py-1 font-medium text-text">
                        <input
                          type="checkbox"
                          className="size-4 accent-primary"
                          checked
                          onChange={() => toggle(mode)}
                        />
                        <span className="tabular-nums text-primary">{index + 1}.</span>
                        <span>{t(`common:modes.${mode}`)}</span>
                      </label>
                      <div className="ml-0.5 flex items-center">
                        <button
                          type="button"
                          aria-label={t('assign.moveUp', { mode: t(`common:modes.${mode}`) })}
                          disabled={index === 0}
                          onClick={() => move(index, index - 1)}
                          className="glass-button-ghost inline-flex size-8 items-center justify-center rounded-full text-text-muted disabled:opacity-30"
                        >
                          <ArrowLeft aria-hidden className="size-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label={t('assign.moveDown', { mode: t(`common:modes.${mode}`) })}
                          disabled={index === modes.length - 1}
                          onClick={() => move(index, index + 1)}
                          className="glass-button-ghost inline-flex size-8 items-center justify-center rounded-full text-text-muted disabled:opacity-30"
                        >
                          <ArrowRight aria-hidden className="size-3.5" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            ) : null}

            {/* Các chế độ chưa chọn: chip 1 chạm để thêm */}
            {others.length > 0 ? (
              <div className="flex flex-col gap-1.5">
                <span className="text-tiny text-text-muted">{t('assign.addMoreModes')}</span>
                <ul className="flex flex-wrap gap-2">
                  {others.map((mode) => {
                    const disabled = tooFewCards(mode);
                    const required = minCardsRequired(mode);
                    return (
                      <li key={mode}>
                        <label
                          className={cn(
                            'inline-flex min-h-10 items-center gap-2 rounded-full border border-border bg-surface px-3 text-small transition-colors',
                            disabled
                              ? 'cursor-not-allowed opacity-55'
                              : 'cursor-pointer hover:border-primary/40 hover:bg-primary-soft/50',
                          )}
                        >
                          <input
                            type="checkbox"
                            className="size-4 accent-primary"
                            checked={false}
                            disabled={disabled}
                            onChange={() => toggle(mode)}
                          />
                          <span>{t(`common:modes.${mode}`)}</span>
                          {disabled && required ? (
                            <span className="text-tiny text-text-muted">
                              ({t('assign.minCardsHint', { count: required })})
                            </span>
                          ) : null}
                        </label>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ) : null}

            {modes.includes('SPEAK') ? (
              <p className="text-small text-text-muted">{t('assign.speakNote')}</p>
            ) : null}
            {errors.modes ? <p className="text-small text-danger">{errors.modes}</p> : null}
          </fieldset>

          <DateTimeField
            label={t('assign.due')}
            disablePast
            onValueChange={setDue}
            hint={t('assign.dueHint')}
            error={errors.dueAt}
          />
        </>
      )}
    </FormDialog>
  );
}
