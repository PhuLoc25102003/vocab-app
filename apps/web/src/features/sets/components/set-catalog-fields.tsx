'use client';

import {
  GRADES,
  SERIES_ORDER_MAX,
  SET_CATEGORIES,
  SET_LEVELS,
  SET_TOPICS,
  type SetFormInput,
} from '@vocab/shared';
import { ChevronDown } from 'lucide-react';
import type { FieldErrors, UseFormRegister } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { FormField, SelectField } from '@/components/common/form-field';

const toNullable = (value: unknown) => (typeof value === 'string' && value.trim() ? value : null);
const toNumber = (value: unknown) =>
  value === '' || value === null || value === undefined ? null : Number(value);

interface SetCatalogFieldsProps {
  register: UseFormRegister<SetFormInput>;
  errors: FieldErrors<SetFormInput>;
  /** Mở sẵn khi bộ đã có nhãn. */
  defaultOpen: boolean;
}

/** Nhãn để học sinh lọc bộ từ trên trang Khám phá. Mọi trường đều tuỳ chọn. */
export function SetCatalogFields({ register, errors, defaultOpen }: SetCatalogFieldsProps) {
  const { t } = useTranslation('explore');
  const none = <option value="">{t('form.none')}</option>;
  return (
    <details open={defaultOpen} className="group border-t border-border pt-2">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-md [&::-webkit-details-marker]:hidden">
        <span className="flex flex-col">
          <span className="text-small font-medium">{t('form.title')}</span>
          <span className="text-small text-text-muted">{t('form.hint')}</span>
        </span>
        <ChevronDown
          aria-hidden
          className="size-5 shrink-0 text-text-muted transition-transform duration-fast ease-standard group-open:rotate-180 motion-reduce:transition-none"
        />
      </summary>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        <SelectField
          label={t('form.category')}
          error={errors.category?.message}
          {...register('category', { setValueAs: toNullable })}
        >
          {none}
          {SET_CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {t(`catalog.category.${category}`)}
            </option>
          ))}
        </SelectField>
        <SelectField
          label={t('form.topic')}
          error={errors.topic?.message}
          {...register('topic', { setValueAs: toNullable })}
        >
          {none}
          {SET_TOPICS.map((topic) => (
            <option key={topic} value={topic}>
              {t(`catalog.topic.${topic}`)}
            </option>
          ))}
        </SelectField>
        <SelectField
          label={t('form.grade')}
          error={errors.grade?.message}
          {...register('grade', { setValueAs: toNumber })}
        >
          {none}
          {GRADES.map((grade) => (
            <option key={grade} value={grade}>
              {t('catalog.grade', { grade })}
            </option>
          ))}
        </SelectField>
        <SelectField
          label={t('form.gradeMax')}
          hint={t('form.gradeMaxHint')}
          error={errors.gradeMax?.message}
          {...register('gradeMax', { setValueAs: toNumber })}
        >
          {none}
          {GRADES.map((grade) => (
            <option key={grade} value={grade}>
              {t('catalog.grade', { grade })}
            </option>
          ))}
        </SelectField>
        <SelectField
          label={t('form.level')}
          error={errors.level?.message}
          {...register('level', { setValueAs: toNullable })}
        >
          {none}
          {SET_LEVELS.map((level) => (
            <option key={level} value={level}>
              {t(`catalog.level.${level}`)}
            </option>
          ))}
        </SelectField>
        <div className="sm:col-span-2 grid gap-4 sm:grid-cols-[minmax(0,1fr)_8rem]">
          <FormField
            label={t('form.series')}
            hint={t('form.seriesHint')}
            error={errors.series?.message}
            {...register('series', { setValueAs: toNullable })}
          />
          <FormField
            label={t('form.seriesOrder')}
            type="number"
            inputMode="numeric"
            min={1}
            max={SERIES_ORDER_MAX}
            error={errors.seriesOrder?.message}
            {...register('seriesOrder', { setValueAs: toNumber })}
          />
        </div>
      </div>
    </details>
  );
}
