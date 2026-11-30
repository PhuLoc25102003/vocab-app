'use client';

import { useQuery } from '@tanstack/react-query';
import { Flame, Snowflake } from 'lucide-react';
import type { Route } from 'next';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from '@/components/ui/menu';
import { cn } from '@/lib/utils';
import { getStreakSummary, STREAK_KEY } from '../api';

/**
 * Chuỗi ngày học luôn thấy trên thanh trên cùng, bấm để xem thẻ giữ chuỗi và cách tính.
 * Chưa học hôm nay thì hỏi lại khi đổi trang, để học xong một phiên là ngọn lửa sáng lên.
 */
export function StreakChip() {
  const { t } = useTranslation('streak');
  const pathname = usePathname();
  const streak = useQuery({ queryKey: STREAK_KEY, queryFn: getStreakSummary });
  const { data, refetch } = streak;
  const pendingToday = data ? !data.studiedToday : false;

  useEffect(() => {
    if (pendingToday) void refetch();
  }, [pathname, pendingToday, refetch]);

  if (!data) return null;
  const { streakDays, studiedToday, streakFreezes, maxStreakFreezes } = data;
  const status = studiedToday ? 'todayDone' : streakDays > 0 ? 'todayPending' : 'start';

  return (
    <Menu>
      <MenuTrigger asChild>
        <Button
          variant="ghost"
          aria-label={t('label', { count: streakDays })}
          className="h-11 shrink-0 gap-1 rounded-full px-2.5 tabular-nums"
        >
          <Flame
            aria-hidden
            className={cn('size-5', studiedToday ? 'text-primary' : 'text-text-muted')}
          />
          <span className="text-small font-semibold">{streakDays}</span>
        </Button>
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
            <span className="flex items-center gap-1">
              {Array.from({ length: maxStreakFreezes }, (_, index) => {
                const held = index < streakFreezes;
                return (
                  <Snowflake
                    key={index}
                    role="img"
                    aria-label={t(held ? 'freezeHas' : 'freezeEmpty')}
                    className={cn('size-4', held ? 'text-primary' : 'text-text-muted opacity-40')}
                  />
                );
              })}
            </span>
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
