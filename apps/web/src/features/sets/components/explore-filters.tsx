'use client';

import { GRADES, SET_CATEGORIES, SET_TOPICS, type SetCategory, type SetTopic } from '@vocab/shared';
import { useRouter } from 'next/navigation';
import type { ChangeEvent, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Select } from '@/components/ui/select';
import { usePublicSeries } from '../hooks/use-public-sets';
import { CLEARED, exploreHref, SORT_OPTIONS, type ExploreParams } from './explore-params';

/** Đủ để liệt kê mọi sách trong một ô chọn. */
const BOOK_LIMIT = 100;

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
  const { t } = useTranslation(['explore', 'sets']);
  const router = useRouter();
  const go = (change: Partial<ExploreParams>) =>
    router.push(exploreHref(list, params, change), { scroll: false });
  const books = usePublicSeries({ page: 1, limit: BOOK_LIMIT }).data?.data ?? [];
  const center = books.filter((book) => book.category === 'CENTER');
  const school = books.filter((book) => book.category !== 'CENTER');
  const bookOption = (book: (typeof books)[number]) => (
    <option key={`${book.ownerId}:${book.name}`} value={books.indexOf(book)}>
      {book.name}
    </option>
  );

  return (
    <div
      role="group"
      aria-label={t('filters.label')}
      className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5"
    >
      {/* Học sinh trung tâm chọn thẳng sách đang học, không phụ thuộc lớp ở trường. */}
      <div className="col-span-2 sm:col-span-1">
        <FilterSelect
          label={t('filters.book')}
          value=""
          onChange={(value) => {
            const book = books[Number(value)];
            if (book) go({ ...CLEARED, series: book.name, owner: book.ownerId });
          }}
        >
          <option value="">{t('filters.allBooks')}</option>
          {center.length ? (
            <optgroup label={t('filters.centerBooks')}>{center.map(bookOption)}</optgroup>
          ) : null}
          {school.length ? (
            <optgroup label={t('filters.schoolBooks')}>{school.map(bookOption)}</optgroup>
          ) : null}
        </FilterSelect>
      </div>
      <FilterSelect
        label={t('filters.grade')}
        value={params.grade ? String(params.grade) : ''}
        onChange={(value) => go({ grade: value ? Number(value) : undefined })}
      >
        <option value="">{t('filters.allGrades')}</option>
        {GRADES.map((grade) => (
          <option key={grade} value={grade}>
            {t('catalog.grade', { grade })}
          </option>
        ))}
      </FilterSelect>
      <FilterSelect
        label={t('filters.topic')}
        value={params.topic ?? ''}
        onChange={(value) => go({ topic: (value || undefined) as SetTopic | undefined })}
      >
        <option value="">{t('filters.allTopics')}</option>
        {SET_TOPICS.map((topic) => (
          <option key={topic} value={topic}>
            {t(`catalog.topic.${topic}`)}
          </option>
        ))}
      </FilterSelect>
      <FilterSelect
        label={t('filters.category')}
        value={params.category ?? ''}
        onChange={(value) => go({ category: (value || undefined) as SetCategory | undefined })}
      >
        <option value="">{t('filters.allCategories')}</option>
        {SET_CATEGORIES.map((category) => (
          <option key={category} value={category}>
            {t(`catalog.category.${category}`)}
          </option>
        ))}
      </FilterSelect>
      <FilterSelect
        label={t('sets:explore.sort')}
        value={params.sort}
        onChange={(sort) => go({ sort })}
      >
        {SORT_OPTIONS.map(({ value, label }) => (
          <option key={value} value={value}>
            {t(`sets:${label}`)}
          </option>
        ))}
      </FilterSelect>
    </div>
  );
}
