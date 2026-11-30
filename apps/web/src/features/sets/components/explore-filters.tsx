'use client';

import { GRADES, SET_CATEGORIES, SET_TOPICS, type SetCategory, type SetTopic } from '@vocab/shared';
import { useRouter } from 'next/navigation';
import type { ChangeEvent, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Select } from '@/components/ui/select';
import { exploreHref, SORT_OPTIONS, type ExploreParams } from './explore-params';

function FilterSelect({
  label,
  value,
  onChange,
  children,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
}) {
  return (
    <Select
      aria-label={label}
      value={value}
      onChange={(event: ChangeEvent<HTMLSelectElement>) => onChange(event.target.value)}
    >
      {children}
    </Select>
  );
}

/** Lọc theo lớp, chủ đề, loại và sắp xếp trên một hàng; điện thoại xếp 2 × 2. */
export function ExploreFilters({ list, params }: { list: string; params: ExploreParams }) {
  const { t } = useTranslation('sets');
  const router = useRouter();
  const go = (change: Partial<ExploreParams>) =>
    router.push(exploreHref(list, params, change), { scroll: false });

  return (
    <div
      role="group"
      aria-label={t('exploreFilters.label')}
      className="grid grid-cols-2 gap-2 sm:grid-cols-4"
    >
      <FilterSelect
        label={t('exploreFilters.grade')}
        value={params.grade ? String(params.grade) : ''}
        onChange={(value) => go({ grade: value ? Number(value) : undefined })}
      >
        <option value="">{t('exploreFilters.allGrades')}</option>
        {GRADES.map((grade) => (
          <option key={grade} value={grade}>
            {t('catalog.grade', { grade })}
          </option>
        ))}
      </FilterSelect>
      <FilterSelect
        label={t('exploreFilters.topic')}
        value={params.topic ?? ''}
        onChange={(value) => go({ topic: (value || undefined) as SetTopic | undefined })}
      >
        <option value="">{t('exploreFilters.allTopics')}</option>
        {SET_TOPICS.map((topic) => (
          <option key={topic} value={topic}>
            {t(`catalog.topic.${topic}`)}
          </option>
        ))}
      </FilterSelect>
      <FilterSelect
        label={t('exploreFilters.category')}
        value={params.category ?? ''}
        onChange={(value) => go({ category: (value || undefined) as SetCategory | undefined })}
      >
        <option value="">{t('exploreFilters.allCategories')}</option>
        {SET_CATEGORIES.map((category) => (
          <option key={category} value={category}>
            {t(`catalog.category.${category}`)}
          </option>
        ))}
      </FilterSelect>
      <FilterSelect label={t('explore.sort')} value={params.sort} onChange={(sort) => go({ sort })}>
        {SORT_OPTIONS.map(({ value, label }) => (
          <option key={value} value={value}>
            {t(label)}
          </option>
        ))}
      </FilterSelect>
    </div>
  );
}
