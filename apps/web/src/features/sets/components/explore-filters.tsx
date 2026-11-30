'use client';

import { GRADES, SET_CATEGORIES, SET_TOPICS } from '@vocab/shared';
import type { Route } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import { exploreHref, type ExploreParams } from './explore-params';

function Chip({ href, selected, label }: { href: Route; selected: boolean; label: string }) {
  return (
    <li className="shrink-0">
      <Link
        href={href}
        scroll={false}
        aria-current={selected ? 'true' : undefined}
        className={cn(
          'flex min-h-11 items-center rounded-full border px-4 text-small font-medium whitespace-nowrap transition-colors duration-fast ease-standard',
          selected
            ? 'border-primary bg-primary text-primary-fg'
            : 'border-border-strong bg-surface hover:border-primary hover:bg-primary-soft',
        )}
      >
        {label}
      </Link>
    </li>
  );
}

function ChipRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <span className="w-14 shrink-0 text-small text-text-muted">{label}</span>
      <ul
        aria-label={label}
        className="no-scrollbar -my-1 flex min-w-0 flex-1 gap-2 overflow-x-auto py-1"
      >
        {children}
      </ul>
    </div>
  );
}

/** Chip lọc theo lớp, chủ đề và loại. Mỗi chip là một link nên Quay lại vẫn đúng. */
export function ExploreFilters({ list, params }: { list: string; params: ExploreParams }) {
  const { t } = useTranslation('sets');
  const href = (change: Partial<ExploreParams>) => exploreHref(list, params, change);
  return (
    <nav aria-label={t('exploreFilters.label')} className="flex flex-col gap-2">
      <ChipRow label={t('exploreFilters.grade')}>
        <Chip
          href={href({ grade: undefined })}
          selected={!params.grade}
          label={t('exploreFilters.all')}
        />
        {GRADES.map((grade) => (
          <Chip
            key={grade}
            href={href({ grade })}
            selected={params.grade === grade}
            label={t('catalog.grade', { grade })}
          />
        ))}
      </ChipRow>
      <ChipRow label={t('exploreFilters.topic')}>
        <Chip
          href={href({ topic: undefined })}
          selected={!params.topic}
          label={t('exploreFilters.all')}
        />
        {SET_TOPICS.map((topic) => (
          <Chip
            key={topic}
            href={href({ topic })}
            selected={params.topic === topic}
            label={t(`catalog.topic.${topic}`)}
          />
        ))}
      </ChipRow>
      <ChipRow label={t('exploreFilters.category')}>
        <Chip
          href={href({ category: undefined })}
          selected={!params.category}
          label={t('exploreFilters.all')}
        />
        {SET_CATEGORIES.map((category) => (
          <Chip
            key={category}
            href={href({ category })}
            selected={params.category === category}
            label={t(`catalog.category.${category}`)}
          />
        ))}
      </ChipRow>
    </nav>
  );
}
