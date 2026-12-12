'use client';

import { ChevronRight, GraduationCap, KeyRound, Play, X, type LucideIcon } from 'lucide-react';
import type { Route } from 'next';
import Link from 'next/link';
import { useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { usePublicSets } from '../hooks/use-public-sets';
import { pickTrySet } from './try-set-banner';

/** Đủ để chọn được một bộ sách/chủ đề quen thuộc mà không tải cả trang Khám phá. */
const CANDIDATES = 24;
const DISMISSED_KEY = 'vocab:first-steps-dismissed:v1';
const subscribeNothing = () => () => undefined;

function readDismissed(): boolean {
  try {
    return window.localStorage.getItem(DISMISSED_KEY) === '1';
  } catch {
    return false;
  }
}

/**
 * Người mới thấy ba lối đi: học thử một bộ (đủ lộ trình nhiều kỹ năng), nhập mã lớp, hoặc bật tài
 * khoản giáo viên. Vẫn giữ hiện sau khi học thử 1–2 thẻ cho đến khi đạt ngưỡng XP hoặc bấm đóng.
 */
export function FirstSteps() {
  const { t } = useTranslation('sets');
  const storedDismissed = useSyncExternalStore(subscribeNothing, readDismissed, () => false);
  const [dismissed, setDismissed] = useState(false);
  const sets = usePublicSets({ page: 1, limit: CANDIDATES, q: '' });

  if (storedDismissed || dismissed) return null;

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

  const dismiss = () => {
    setDismissed(true);
    try {
      window.localStorage.setItem(DISMISSED_KEY, '1');
    } catch {
      // Trình duyệt chặn storage ở chế độ ẩn danh.
    }
  };

  return (
    <section aria-labelledby="first-steps" className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <h2 id="first-steps" className="text-h3 font-semibold">
          {t('first.title')}
        </h2>
        <Button
          variant="ghost"
          size="icon"
          aria-label={t('first.dismiss')}
          onClick={dismiss}
          className="-mr-2 shrink-0 text-text-muted"
        >
          <X aria-hidden className="size-4" />
        </Button>
      </div>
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
