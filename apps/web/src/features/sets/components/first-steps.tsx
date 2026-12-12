'use client';

import { ChevronRight, GraduationCap, KeyRound, Play, type LucideIcon } from 'lucide-react';
import type { Route } from 'next';
import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import { usePublicSets } from '../hooks/use-public-sets';
import { pickTrySet } from './try-set-banner';

/** Đủ để chọn được một bộ vừa phải mà không tải cả trang Khám phá. */
const CANDIDATES = 12;

/**
 * Người mới chưa học lần nào thấy ba lối đi: học ngay một bộ, nhập mã lớp, hoặc là giáo viên. Trang
 * bọc trong `NewLearnerOnly` để tự ẩn sau lần học đầu. Chọn giáo viên vẫn phải xác nhận thêm một lần nữa.
 */
export function FirstSteps() {
  const { t } = useTranslation('sets');
  const sets = usePublicSets({ page: 1, limit: CANDIDATES, q: '' });
  const set = pickTrySet(sets.data?.data ?? []);
  const steps: { key: 'study' | 'join' | 'teacher'; icon: LucideIcon; href: Route }[] = [
    {
      key: 'study',
      icon: Play,
      href: (set ? `/sets/${set.id}/study/path?from=explore` : '/explore') as Route,
    },
    { key: 'join', icon: KeyRound, href: '/classes?join=1' as Route },
    { key: 'teacher', icon: GraduationCap, href: '/classes?teacher=1' as Route },
  ];
  return (
    <section aria-labelledby="first-steps" className="flex flex-col gap-3">
      <h2 id="first-steps" className="text-h3 font-semibold">
        {t('first.title')}
      </h2>
      <ul className="grid gap-3 sm:grid-cols-3">
        {steps.map(({ key, icon: Icon, href }) => (
          <li key={key} className="flex">
            <Link
              href={href}
              className={cn(
                'flex min-h-16 w-full items-center gap-3 rounded-xl border p-4',
                key === 'study'
                  ? 'border-primary bg-primary text-primary-fg hover:bg-primary-hover'
                  : 'border-border bg-surface hover:border-primary',
              )}
            >
              <Icon aria-hidden className="size-5 shrink-0" />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="font-semibold">{t(`first.${key}.label`)}</span>
                <span className={cn('text-small', key !== 'study' && 'text-text-muted')}>
                  {t(`first.${key}.hint`)}
                </span>
              </span>
              <ChevronRight aria-hidden className="size-4 shrink-0" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
