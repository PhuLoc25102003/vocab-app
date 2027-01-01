'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import {
  MAX_CARDS_PER_SET,
  canShareSets,
  setFormSchema,
  type AiFilledCard,
  type SetFormInput,
  type SetFormValues,
  type Visibility,
} from '@vocab/shared';
import type { Route } from 'next';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, useCallback } from 'react';
import { useForm, type Control, type FieldErrors, type UseFormRegister } from 'react-hook-form';
import { FormError } from '@/components/common/form-message';
import { FormField, TextareaField } from '@/components/common/form-field';
import { VisibilityField } from '@/components/common/visibility-field';
import { useViewerRole } from '@/components/common/viewer-role';
import { FormActionBar } from '@/components/common/form-action-bar';
import { Button } from '@/components/ui/button';
import { applyFormError } from '@/lib/form-errors';
import { useUnsavedGuard } from '@/components/common/use-unsaved-guard';
import { AiFillPanel } from './ai-fill-panel';
import { CardFields, EMPTY_CARD } from './card-fields';
import { CoverImageField } from './cover-image-field';
import { SetCatalogFields } from './set-catalog-fields';
import { translateValidation } from '@/lib/validation-message';
import { useTranslation } from 'react-i18next';
import { withErrorReveal } from '@/lib/reveal-error';

const FIELDS = [
  'title',
  'description',
  'coverImageUrl',
  'termLang',
  'defLang',
  'visibility',
  'category',
  'topic',
  'level',
  'grade',
  'gradeMax',
  'series',
  'seriesOrder',
] as const;
const SELECTABLE_VISIBILITY: readonly Visibility[] = ['PRIVATE', 'PUBLIC'];
const STUDENT_VISIBILITY: readonly Visibility[] = ['PRIVATE'];

export const EMPTY_SET_FORM: SetFormInput = {
  title: '',
  description: '',
  coverImageUrl: null,
  termLang: 'en',
  defLang: 'vi',
  visibility: 'PRIVATE',
  cards: [EMPTY_CARD, EMPTY_CARD],
};

/** Giữ giá trị đang lưu trong danh sách, kể cả khi form không cho chọn giá trị đó. */
function withCurrent<T extends string>(options: readonly T[], current: T): readonly T[] {
  return options.includes(current) ? options : [...options, current];
}

interface SetDetailsFieldsProps {
  initialValues: SetFormInput;
  register: UseFormRegister<SetFormInput>;
  control: Control<SetFormInput, unknown, SetFormValues>;
  errors: FieldErrors<SetFormInput>;
}

function SetDetailsFields({ initialValues, register, control, errors }: SetDetailsFieldsProps) {
  const { t } = useTranslation('sets');
  const role = useViewerRole();
  const isStudent = Boolean(role && !canShareSets(role));
  // Học sinh chỉ có bộ riêng tư; bộ công khai cũ vẫn hiện lựa chọn để đưa về riêng tư.
  const visibilityOptions = withCurrent(
    isStudent ? STUDENT_VISIBILITY : SELECTABLE_VISIBILITY,
    initialValues.visibility,
  );
  return (
    <div
      data-image-paste
      className="glass-surface flex flex-col gap-4 rounded-xl border border-border p-5"
    >
      {/* Từ `md` chia 6:4, ô Mô tả giãn cho bằng cột ảnh; không có ảnh bìa thì ô nhập rộng hết. */}
      <div className="flex flex-col gap-4 md:flex-row md:gap-5">
        <div className="flex min-w-0 flex-col gap-4 md:flex-6 md:[&_textarea]:flex-1 md:[&>:last-child]:flex-1">
          <FormField
            label={t('form.title')}
            required
            error={errors.title?.message}
            {...register('title')}
          />
          <TextareaField
            label={t('form.description')}
            rows={2}
            className="max-h-60 min-h-16 field-sizing-content md:max-h-80"
            error={errors.description?.message}
            {...register('description')}
          />
        </div>
        <CoverImageField control={control} error={errors.coverImageUrl?.message} />
      </div>
      {visibilityOptions.length > 1 ? (
        <VisibilityField
          options={visibilityOptions}
          error={errors.visibility?.message}
          {...register('visibility')}
        />
      ) : null}
      {/* Phân loại chỉ dùng để lọc ở Khám phá, bộ riêng tư của học sinh không cần. */}
      {isStudent ? null : (
        <SetCatalogFields
          register={register}
          errors={errors}
          defaultOpen={[
            initialValues.category,
            initialValues.topic,
            initialValues.level,
            initialValues.grade,
            initialValues.gradeMax,
            initialValues.series,
          ].some((value) => value !== null && value !== undefined)}
        />
      )}
    </div>
  );
}

function hasContent({ title, description, cards }: SetFormInput): boolean {
  const filled = (value: string | null | undefined) => Boolean(value?.trim());
  return (
    filled(title) ||
    filled(description) ||
    cards.some(
      ({ term, definition, phonetic, example }) =>
        filled(term) || filled(definition) || filled(phonetic) || filled(example),
    )
  );
}

interface SetFormProps {
  cancelHref: Route;
  defaultValues: SetFormInput;
  /** Lưu dữ liệu và trả về trang cần tới. */
  onSubmit: (values: SetFormValues) => Promise<Route>;
  onRestart?: () => void;
  restartLabel?: string;
  submitLabel?: string;
}

/**
 * Next giữ trang đã rời ở trạng thái ẩn, effect chạy lại khi trang hiện ra. Lúc đó dựng form mới
 * để không còn dữ liệu của lần nhập trước. Không dùng `reset()`: nó xoá danh sách ô đã đăng ký và
 * chờ `register()` chạy lại khi render, nhưng React Compiler ghi nhớ kết quả `register()` nên các ô
 * mất liên kết với form, gõ gì cũng bị bỏ qua.
 */
export function SetForm(props: SetFormProps) {
  const [visit, setVisit] = useState(0);
  const hasMounted = useRef(false);

  useEffect(() => {
    if (hasMounted.current) {
      setVisit((current) => current + 1);
    }
    hasMounted.current = true;
  }, []);

  return <SetFormFields key={visit} {...props} />;
}

function SetFormFields({
  cancelHref,
  defaultValues,
  onSubmit,
  onRestart,
  restartLabel,
  submitLabel,
}: SetFormProps) {
  const { t } = useTranslation('sets');
  const router = useRouter();
  const [initialValues] = useState(defaultValues);
  const {
    control,
    register,
    handleSubmit,
    setError,
    setFocus,
    setValue,
    getValues,
    trigger,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<SetFormInput, unknown, SetFormValues>({
    resolver: zodResolver(setFormSchema),
    defaultValues: initialValues,
  });

  // Nếu có thẻ được import (nhiều hơn thẻ trống ban đầu), trigger kiểm tra lỗi ngay để hiện cảnh báo
  useEffect(() => {
    const hasImportedCards = initialValues.cards.some((c) => c.term || c.definition);
    if (hasImportedCards) {
      void trigger();
    }
  }, [initialValues, trigger]);

  // Sửa bộ có sẵn thì mọi thay đổi đều đáng hỏi. Tạo bộ mới thì chỉ hỏi khi đã gõ nội dung,
  // không hỏi khi chỉ thêm rồi xoá dòng trống.
  const hasData = useCallback(
    () => hasContent(initialValues) || hasContent(getValues()),
    [getValues, initialValues],
  );
  const guard = useUnsavedGuard(isDirty, hasData);

  // Thẻ AI soạn nối vào cuối danh sách: bỏ dòng trống, bỏ từ đã có, không vượt số thẻ tối đa.
  const addAiCards = useCallback(
    (filled: AiFilledCard[]) => {
      const filledIn = (value: string | null | undefined) => Boolean(value?.trim());
      const current = getValues('cards').filter(
        ({ term, definition, phonetic, example }) =>
          filledIn(term) || filledIn(definition) || filledIn(phonetic) || filledIn(example),
      );
      const known = new Set(current.map(({ term }) => term.trim().toLocaleLowerCase()));
      const fresh = filled
        .filter(({ term }) => !known.has(term.toLocaleLowerCase()))
        .slice(0, Math.max(0, MAX_CARDS_PER_SET - current.length));
      if (fresh.length === 0) return 0;
      setValue('cards', [...current, ...fresh.map((card) => ({ ...EMPTY_CARD, ...card }))], {
        shouldDirty: true,
      });
      // Đưa con trỏ tới thẻ mới đầu tiên để kiểm tra ngay.
      requestAnimationFrame(() => setFocus(`cards.${current.length}.term`));
      return fresh.length;
    },
    [getValues, setFocus, setValue],
  );

  const submit = handleSubmit(async (values) => {
    try {
      const nextHref = await onSubmit(values);
      await guard.release();
      // Thay mục lịch sử để nút quay lại của trình duyệt không về form đã lưu.
      router.replace(nextHref);
    } catch (error) {
      const message = applyFormError(error, FIELDS, setError);
      if (message) {
        setError('root', { message });
      }
    }
  });

  return (
    <form onSubmit={withErrorReveal(submit)} noValidate className="flex w-full flex-col gap-6">
      {guard.dialog}
      {errors.root?.message ? (
        <FormError>{translateValidation(errors.root.message)}</FormError>
      ) : null}
      <SetDetailsFields
        initialValues={initialValues}
        register={register}
        control={control}
        errors={errors}
      />
      <AiFillPanel
        termLang={initialValues.termLang ?? 'en'}
        defLang={initialValues.defLang ?? 'vi'}
        onFilled={addAiCards}
      />
      <CardFields control={control} register={register} setFocus={setFocus} errors={errors.cards} />
      {onRestart ? (
        <Button type="button" variant="secondary" className="self-start" onClick={onRestart}>
          {restartLabel ?? t('import.restart')}
        </Button>
      ) : null}
      <FormActionBar>
        <Button asChild variant="ghost">
          <Link href={cancelHref}>{t('form.cancel')}</Link>
        </Button>
        <Button type="submit" loading={isSubmitting}>
          {submitLabel ?? t('form.save')}
        </Button>
      </FormActionBar>
    </form>
  );
}
