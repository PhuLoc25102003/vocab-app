'use client';

import { useQuery } from '@tanstack/react-query';
import { ChevronDown, Flame, Snowflake } from 'lucide-react';
import type { Route } from 'next';
import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from '@/components/ui/menu';
import { cn } from '@/lib/utils';
import { getStreakSummary, STREAK_KEY } from '../api';

/**
 * Dòng chuỗi ngày học ở cuối thẻ XP trên Tổng quan, mọi vai trò đều thấy. Bấm để xem trạng thái
 * hôm nay, thẻ giữ chuỗi và cách tính. Không đặt trên thanh trên cùng vì thanh đó đã chật.
 */
export function StreakSummary() {
  const { t } = useTranslation('streak');
  const streak = useQuery({ queryKey: STREAK_KEY, queryFn: getStreakSummary, staleTime: 0 });

  if (!streak.data) return null;
  const { streakDays, studiedToday, streakFreezes, maxStreakFreezes } = streak.data;
  const status = studiedToday ? 'todayDone' : streakDays > 0 ? 'todayPending' : 'start';
  const freezeIcons = Array.from({ length: maxStreakFreezes }, (_, index) => {
    const held = index < streakFreezes;
    return (
      <Snowflake
        key={index}
        role="img"
        aria-label={t(held ? 'freezeHas' : 'freezeEmpty')}
        className={cn('size-4', held ? 'text-primary' : 'text-text-muted opacity-40')}
      />
    );
  });

  return (
    <Menu>
      <MenuTrigger asChild>
        <button
          type="button"
          aria-label={t('label', { count: streakDays })}
          className="group flex min-h-11 w-full items-center gap-3 border-t border-border pt-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-focus"
        >
          <Flame
            aria-hidden
            className={cn('size-5 shrink-0', studiedToday ? 'text-primary' : 'text-text-muted')}
          />
          <span className="min-w-0 flex-1 font-medium tabular-nums">
            {t('days', { count: streakDays })}
          </span>
          <span aria-hidden className="flex items-center gap-0.5">
            {freezeIcons}
          </span>
          <ChevronDown
            aria-hidden
            className="size-4 shrink-0 text-text-muted transition-transform duration-fast group-data-[state=open]:rotate-180"
          />
        </button>
      </MenuTrigger>
      <MenuContent className="w-[min(20rem,calc(100vw-2rem))]">
        <div className="flex flex-col gap-3 px-3 py-2">
          <div className="flex items-center gap-3">
            <span
              aria-hidden
              className={cn(
                'flex size-11 shrink-0 items-center justify-center rounded-full',
                studiedToday ? 'bg-primary-soft text-primary' : 'bg-surface text-text-muted',
              )}
            >
              <Flame className="size-6" />
            </span>
            <div className="flex min-w-0 flex-col">
              <span className="text-small text-text-muted">{t('title')}</span>
              <span className="text-h3 tabular-nums">{t('days', { count: streakDays })}</span>
            </div>
          </div>
          <p className="text-small">{t(status)}</p>
          <div className="flex items-center justify-between gap-2 text-small">
            <span>{t('freezes', { count: streakFreezes, max: maxStreakFreezes })}</span>
            <span className="flex items-center gap-1">{freezeIcons}</span>
          </div>
          <div className="flex flex-col gap-1 border-t border-border pt-3">
            <span className="text-small font-semibold">{t('how')}</span>
            <ul className="flex list-disc flex-col gap-1 pl-4 text-small text-text-muted">
              <li>{t('ruleDay')}</li>
              <li>{t('ruleGrant', { max: maxStreakFreezes })}</li>
              <li>{t('ruleUse')}</li>
            </ul>
          </div>
        </div>
        {studiedToday ? null : (
          <>
            <MenuSeparator />
            <MenuItem asChild className="font-medium text-primary">
              <Link href={'/review' as Route}>{t('studyNow')}</Link>
            </MenuItem>
          </>
        )}
      </MenuContent>
    </Menu>
  );
}
