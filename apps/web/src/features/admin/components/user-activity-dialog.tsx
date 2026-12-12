'use client';

import type { AdminRecentStudyMode, AdminRecentStudySet, AdminUser } from '@vocab/shared';
import {
  Activity,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Clock,
  ExternalLink,
  Trophy,
} from 'lucide-react';
import Link from 'next/link';
import { useId, useRef, type KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { GlassTabGroup, GlassTabIndicator } from '@/components/ui/glass-tabs';
import { cn } from '@/lib/utils';

export type ActivityTab = 'activity' | 'sets';

const TABS: readonly ActivityTab[] = ['activity', 'sets'];

/** "5 phút trước", "2 giờ trước"… theo ngôn ngữ giao diện. */
export function useTimeAgo(): (date: Date) => string {
  const { t, i18n } = useTranslation('admin');
  const relative = new Intl.RelativeTimeFormat(i18n.language, { numeric: 'auto' });
  return (date) => {
    const minutes = Math.round((date.getTime() - Date.now()) / 60_000);
    if (minutes === 0) return t('users.justNow');
    if (Math.abs(minutes) < 60) return relative.format(minutes, 'minute');
    const hours = Math.round(minutes / 60);
    if (Math.abs(hours) < 24) return relative.format(hours, 'hour');
    return relative.format(Math.round(hours / 24), 'day');
  };
}

interface UserActivityDialogProps {
  user: AdminUser;
  /** Tab đang mở, `null` là đóng. */
  tab: ActivityTab | null;
  onTabChange: (tab: ActivityTab | null) => void;
}

/** Modal hoạt động của một người dùng: tab online và lần cuối hoạt động, tab bộ từ đã học. */
export function UserActivityDialog({ user, tab, onTabChange }: UserActivityDialogProps) {
  const { t } = useTranslation('admin');
  const titleId = useId();
  const descId = useId();
  const tabsId = useId();
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const close = () => onTabChange(null);
  const current = tab ?? 'activity';

  const onTabKey = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (step === 0) return;
    event.preventDefault();
    const next = (index + step + TABS.length) % TABS.length;
    onTabChange(TABS[next] ?? 'activity');
    tabRefs.current[next]?.focus();
  };

  return (
    <Dialog
      open={tab !== null}
      onRequestClose={close}
      labelledBy={titleId}
      describedBy={descId}
      layout="sheet"
      size="lg"
    >
      <div className="flex flex-col gap-4 p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <div className="relative shrink-0">
            <span
              aria-hidden
              className="flex size-10 items-center justify-center rounded-full bg-primary-soft font-semibold text-primary"
            >
              {user.displayName.trim().charAt(0).toLocaleUpperCase('vi') || '?'}
            </span>
            <span
              aria-hidden
              className={cn(
                'absolute bottom-0 right-0 size-3 rounded-full border-2 border-surface',
                user.isOnline ? 'bg-success' : 'bg-border',
              )}
            />
          </div>
          <div className="flex min-w-0 flex-col gap-1">
            <h2 id={titleId} className="truncate text-h3 font-bold leading-tight text-text">
              {user.displayName}
            </h2>
            <p id={descId} className="truncate text-small text-text-muted">
              {user.email} ·{' '}
              <span className={user.isOnline ? 'font-medium text-success' : 'text-text-muted'}>
                {user.isOnline ? t('users.online') : t('users.offline')}
              </span>
            </p>
          </div>
        </div>

        <div
          role="tablist"
          aria-label={t('users.activityTabs')}
          className="flex gap-1.5 border-b border-border pb-2"
        >
          <GlassTabGroup>
            {TABS.map((value, index) => (
              <button
                key={value}
                ref={(node) => {
                  tabRefs.current[index] = node;
                }}
                type="button"
                role="tab"
                id={`${tabsId}-${value}`}
                aria-selected={current === value}
                aria-controls={`${tabsId}-${value}-panel`}
                tabIndex={current === value ? 0 : -1}
                onClick={() => onTabChange(value)}
                onKeyDown={(event) => onTabKey(event, index)}
                className={cn(
                  'glass-button-ghost relative isolate inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-small font-medium',
                  current === value ? 'text-primary-fg' : 'text-text-muted hover:text-text',
                )}
              >
                {current === value ? <GlassTabIndicator tone="tint" /> : null}
                {value === 'activity' ? (
                  <Activity aria-hidden className="size-4" />
                ) : (
                  <BookOpen aria-hidden className="size-4" />
                )}
                {value === 'activity'
                  ? t('users.tabActivity')
                  : `${t('users.tabSets')} (${user.recentSets.length})`}
              </button>
            ))}
          </GlassTabGroup>
        </div>

        <div
          role="tabpanel"
          id={`${tabsId}-${current}-panel`}
          aria-labelledby={`${tabsId}-${current}`}
          className="py-1"
        >
          {current === 'activity' ? (
            <ActivityPanel user={user} />
          ) : (
            <RecentSetsPanel sets={user.recentSets} onNavigate={close} />
          )}
        </div>

        <div className="flex justify-end border-t border-border pt-2">
          <Button variant="secondary" onClick={close}>
            {t('users.close')}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}

function ActivityPanel({ user }: { user: AdminUser }) {
  const { t, i18n } = useTranslation('admin');
  const ago = useTimeAgo();
  const locale = i18n.language === 'en' ? 'en-US' : 'vi-VN';
  const dateTime = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' });
  const lastActive = user.lastActiveAt ?? null;

  return (
    <dl className="grid gap-3 sm:grid-cols-2">
      <div className="flex flex-col gap-1.5 rounded-xl border border-border bg-surface p-3.5 sm:col-span-2">
        <dt className="text-small font-medium text-text-muted">{t('users.thStatus')}</dt>
        <dd className="flex items-center gap-2 font-semibold text-text">
          <span
            aria-hidden
            className={cn('size-2.5 rounded-full', user.isOnline ? 'bg-success' : 'bg-border')}
          />
          {user.isOnline ? t('users.onlineNow') : t('users.offlineNow')}
        </dd>
      </div>
      <div className="flex flex-col gap-1.5 rounded-xl border border-border bg-surface p-3.5">
        <dt className="flex items-center gap-1.5 text-small font-medium text-text-muted">
          <Clock aria-hidden className="size-4" />
          {t('users.lastActive')}
        </dt>
        <dd className="flex flex-col">
          {lastActive ? (
            <>
              <span className="font-semibold text-text">
                {user.isOnline ? t('users.online') : ago(lastActive)}
              </span>
              <span className="text-small tabular-nums text-text-muted">
                {dateTime.format(lastActive)}
              </span>
            </>
          ) : (
            <span className="text-text-muted">{t('users.lastActiveNever')}</span>
          )}
        </dd>
      </div>
      <div className="flex flex-col gap-1.5 rounded-xl border border-border bg-surface p-3.5">
        <dt className="flex items-center gap-1.5 text-small font-medium text-text-muted">
          <CalendarDays aria-hidden className="size-4" />
          {t('users.joinedAt')}
        </dt>
        <dd className="font-semibold tabular-nums text-text">{dateTime.format(user.createdAt)}</dd>
      </div>
    </dl>
  );
}

function RecentSetsPanel({
  sets,
  onNavigate,
}: {
  sets: AdminRecentStudySet[];
  onNavigate: () => void;
}) {
  const { t, i18n } = useTranslation('admin');
  const locale = i18n.language === 'en' ? 'en-US' : 'vi-VN';

  if (sets.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-8 text-center text-text-muted">
        <BookOpen aria-hidden className="mb-2 size-10 opacity-40" />
        <p className="text-small">{t('users.noRecentSets')}</p>
      </div>
    );
  }

  return (
    <div className="flex max-h-[60dvh] flex-col gap-3 overflow-y-auto overscroll-contain pr-1">
      {sets.map((set, index) => {
        const modes: AdminRecentStudyMode[] =
          set.modes.length > 0
            ? set.modes
            : [
                {
                  mode: set.mode,
                  startedAt: set.startedAt,
                  finishedAt: null,
                  answered: set.correct > 0 ? set.total : 0,
                  correct: set.correct,
                  total: set.total,
                },
              ];

        return (
          <div
            key={`${set.setId}-${index}`}
            className="flex flex-col gap-2.5 rounded-xl border border-border bg-surface p-3.5"
          >
            <div className="flex min-w-0 items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <Link
                  href={`/sets/${set.setId}`}
                  onClick={onNavigate}
                  className="inline-flex min-h-11 items-center truncate font-semibold text-text transition-colors hover:text-primary"
                  title={set.title}
                >
                  {set.title}
                </Link>
                <Link
                  href={`/sets/${set.setId}`}
                  onClick={onNavigate}
                  aria-label={t('users.viewSet')}
                  className="inline-flex size-11 shrink-0 items-center justify-center rounded-full text-text-muted transition-colors hover:text-primary"
                >
                  <ExternalLink aria-hidden className="size-4" />
                </Link>
              </div>
              {set.cardCount > 0 ? (
                <span className="shrink-0 whitespace-nowrap rounded-full border border-border bg-bg px-2.5 py-0.5 text-tiny tabular-nums text-text-muted">
                  {t('users.setCardCount', { count: set.cardCount })}
                </span>
              ) : null}
            </div>

            <ul className="flex flex-col divide-y divide-border/60 rounded-md border border-border/60 bg-surface px-3">
              {modes.map((m) => {
                const dateStr = new Intl.DateTimeFormat(locale, {
                  dateStyle: 'short',
                  timeStyle: 'short',
                }).format(new Date(m.startedAt));
                const targetTotal = set.cardCount > 0 ? Math.max(m.total, set.cardCount) : m.total;
                const percent = m.answered > 0 ? Math.round((m.correct / m.answered) * 100) : null;
                const isFinished = m.finishedAt !== null;

                return (
                  <li
                    key={m.mode}
                    className="flex flex-col justify-between gap-2 py-2.5 text-small sm:flex-row sm:items-center"
                  >
                    <div className="flex min-w-0 flex-wrap items-center gap-2">
                      <span className="inline-flex items-center rounded-sm bg-primary-soft px-2 py-0.5 text-tiny font-medium uppercase text-primary">
                        {t(`common:modes.${m.mode}`, { defaultValue: m.mode })}
                      </span>
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 rounded-sm px-2 py-0.5 text-tiny font-medium',
                          isFinished
                            ? 'bg-success-soft text-success'
                            : 'border border-border bg-bg text-text-muted',
                        )}
                      >
                        {isFinished ? (
                          <CheckCircle2 aria-hidden className="size-3 shrink-0" />
                        ) : (
                          <Clock aria-hidden className="size-3 shrink-0" />
                        )}
                        {isFinished ? t('users.modeFinished') : t('users.modeInProgress')}
                      </span>
                      {targetTotal > 0 ? (
                        <span className="text-tiny tabular-nums text-text-muted">
                          {t('users.modeProgress', { answered: m.answered, total: targetTotal })}
                        </span>
                      ) : null}
                      {m.answered > 0 && percent !== null ? (
                        <span className="inline-flex items-center gap-1 text-tiny font-medium tabular-nums text-text">
                          <Trophy aria-hidden className="size-3 shrink-0 text-warning" />
                          {t('users.modeAccuracy', {
                            correct: m.correct,
                            answered: m.answered,
                            percent,
                          })}
                        </span>
                      ) : null}
                    </div>

                    <span className="shrink-0 text-tiny tabular-nums text-text-muted sm:text-right">
                      {dateStr}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </div>
  );
}
