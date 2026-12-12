'use client';

import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { NOTIFICATION_GROUPS, type Notification, type NotificationGroup } from '@vocab/shared';
import {
  Bell,
  BellRing,
  BookOpenCheck,
  CalendarClock,
  CheckCheck,
  ClipboardList,
  type LucideIcon,
  Snowflake,
  Sparkles,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import type { Route } from 'next';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { isBadgeCode } from '@/components/common/badge-icon';
import { Button } from '@/components/ui/button';
import {
  Menu,
  MenuChip,
  MenuContent,
  MenuItem,
  MenuRadioGroup,
  MenuTrigger,
} from '@/components/ui/menu';
import { subscribeRealtime } from '@/lib/realtime';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import {
  getUnreadCount,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  NOTIFICATION_PAGE_SIZE,
  notificationKeys,
  type NotificationFilter,
} from '../api';

const ICONS: Record<Notification['type'], LucideIcon> = {
  ASSIGNMENT_NEW: ClipboardList,
  ASSIGNMENT_DUE: CalendarClock,
  REVIEW_DUE: BookOpenCheck,
  BADGE_EARNED: Sparkles,
  STREAK_FROZEN: Snowflake,
  TEACHER_REMINDER: BellRing,
  JOIN_REQUEST: UserPlus,
  JOIN_ACCEPTED: UserCheck,
};

const FILTERS = [
  'all',
  'unread',
  'assignment',
  'class',
  'review',
  'reward',
] as const satisfies readonly NotificationFilter[];

/** Màu biểu tượng theo nhóm, chỉ dùng khi chưa đọc; đọc rồi thì xám. */
const GROUP_TONE: Record<NotificationGroup, string> = {
  assignment: 'bg-warning text-warning-fg',
  class: 'bg-primary text-primary-fg',
  review: 'bg-success text-success-fg',
  reward: 'bg-highlight text-highlight-fg',
};

const toneOf = (type: Notification['type']) => {
  const group = (Object.keys(NOTIFICATION_GROUPS) as NotificationGroup[]).find((key) =>
    (NOTIFICATION_GROUPS[key] as readonly string[]).includes(type),
  );
  return GROUP_TONE[group ?? 'class'];
};

/** Có thông báo mới thì server báo qua WebSocket; vẫn hỏi lại mỗi phút phòng khi mất kết nối. */
const POLL_MS = 60_000;

function useNotificationText() {
  const { t, i18n } = useTranslation('common');
  const { t: tStudy } = useTranslation('study');
  const dateTime = new Intl.DateTimeFormat(i18n.language, {
    dateStyle: 'short',
    timeStyle: 'short',
  });
  const relative = new Intl.RelativeTimeFormat(i18n.language, { numeric: 'auto' });
  const text = ({ type, data }: Notification): string => {
    const value = (key: string) => {
      const raw = data[key];
      return raw === null || raw === undefined ? '' : String(raw);
    };
    const dueAt = value('dueAt') ? dateTime.format(new Date(value('dueAt'))) : '';
    switch (type) {
      case 'ASSIGNMENT_NEW':
        return t(
          dueAt ? 'notifications.types.ASSIGNMENT_NEW_due' : 'notifications.types.ASSIGNMENT_NEW',
          {
            className: value('className'),
            setTitle: value('setTitle'),
            dueAt,
          },
        );
      case 'ASSIGNMENT_DUE':
        return t('notifications.types.ASSIGNMENT_DUE', { setTitle: value('setTitle'), dueAt });
      case 'REVIEW_DUE': {
        const count = Number(value('count')) || 0;
        const streakDays = Number(value('streakDays')) || 0;
        if (streakDays > 0) {
          return t(
            count > 0
              ? 'notifications.types.REVIEW_DUE_streak'
              : 'notifications.types.REVIEW_DUE_streakOnly',
            { streakDays, count },
          );
        }
        return t('notifications.types.REVIEW_DUE', { count });
      }
      case 'BADGE_EARNED': {
        const code = value('code');
        const badge = isBadgeCode(code) ? tStudy(`badges.items.${code}.name`) : code;
        return t('notifications.types.BADGE_EARNED', { badge });
      }
      case 'TEACHER_REMINDER':
        return t('notifications.types.TEACHER_REMINDER', {
          teacherName: value('teacherName'),
          className: value('className'),
          count: Number(value('count')) || 0,
        });
      case 'JOIN_REQUEST':
        return t('notifications.types.JOIN_REQUEST', { studentName: value('studentName') });
      case 'JOIN_ACCEPTED':
        return t('notifications.types.JOIN_ACCEPTED', {
          teacherName: value('teacherName'),
          className: value('className'),
        });
      case 'STREAK_FROZEN':
        // Ngày dạng YYYY-MM-DD, hiện ngày/tháng cho dễ đọc.
        return t('notifications.types.STREAK_FROZEN', {
          day: value('day').split('-').slice(1).reverse().join('/'),
        });
    }
  };
  const ago = (iso: string) => {
    const minutes = Math.round((new Date(iso).getTime() - Date.now()) / 60_000);
    if (Math.abs(minutes) < 60) return relative.format(minutes, 'minute');
    const hours = Math.round(minutes / 60);
    if (Math.abs(hours) < 24) return relative.format(hours, 'hour');
    return relative.format(Math.round(hours / 24), 'day');
  };
  return { text, ago };
}

/**
 * Nút chuông trên header. Bảng cao cố định, chừa khoảng trống bên dưới để bấm ra ngoài là đóng;
 * danh sách cuộn bên trong và tải thêm khi tới cuối.
 */
export function NotificationBell() {
  const { t } = useTranslation('common');
  const router = useRouter();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState<NotificationFilter>('all');
  const { text, ago } = useNotificationText();
  const unread = useQuery({
    queryKey: notificationKeys.unread,
    queryFn: getUnreadCount,
    refetchInterval: POLL_MS,
    refetchOnWindowFocus: true,
  });
  const list = useInfiniteQuery({
    queryKey: notificationKeys.list(filter),
    queryFn: ({ pageParam }) => listNotifications(filter, pageParam),
    initialPageParam: 1,
    getNextPageParam: ({ meta }) =>
      meta.page * NOTIFICATION_PAGE_SIZE < meta.total ? meta.page + 1 : undefined,
    enabled: open,
    staleTime: 0,
  });
  const { fetchNextPage, hasNextPage, isFetchingNextPage } = list;
  const endRef = useCallback(
    (node: HTMLElement | null) => {
      if (!node || typeof IntersectionObserver === 'undefined') return;
      const observer = new IntersectionObserver(([entry]) => {
        if (entry?.isIntersecting) void fetchNextPage();
      });
      observer.observe(node);
      return () => observer.disconnect();
    },
    [fetchNextPage],
  );
  const refresh = () => void queryClient.invalidateQueries({ queryKey: notificationKeys.all });
  useEffect(
    () =>
      subscribeRealtime((event) => {
        if (event.type === 'notification') {
          void queryClient.invalidateQueries({ queryKey: notificationKeys.all });
        }
      }),
    [queryClient],
  );
  const readOne = useMutation({ mutationFn: markNotificationRead, onSettled: refresh });
  const readAll = useMutation({ mutationFn: markAllNotificationsRead, onSettled: refresh });

  const count = unread.data ?? 0;
  // Có thông báo mới trong lúc cuộn thì trang sau lặp lại vài dòng cũ, lọc theo id.
  const items = [
    ...new Map(
      (list.data?.pages ?? []).flatMap(({ data }) => data.map((item) => [item.id, item] as const)),
    ).values(),
  ];

  return (
    <Menu open={open} onOpenChange={setOpen}>
      <MenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative shrink-0"
          aria-label={count > 0 ? t('notifications.open', { count }) : t('notifications.openNone')}
        >
          <Bell aria-hidden className="size-5" />
          {count > 0 ? (
            <span
              aria-hidden
              className="absolute right-0.5 top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-danger px-1 text-tiny font-semibold leading-none text-danger-fg tabular-nums"
            >
              {count > 9 ? '9+' : count}
            </span>
          ) : null}
        </Button>
      </MenuTrigger>
      <MenuContent
        side="bottom"
        collisionPadding={{ top: 12, right: 12, bottom: 16, left: 12 }}
        className="flex h-[min(32rem,65dvh)] max-h-[min(34rem,var(--radix-dropdown-menu-content-available-height),70dvh)] w-[min(24rem,calc(100vw-2rem))] flex-col overflow-hidden bg-surface-solid bg-none p-0 backdrop-filter-none"
      >
        <div className="flex shrink-0 items-center gap-1 py-1.5 pr-1.5 pl-4">
          <span className="mr-auto text-h3">{t('notifications.title')}</span>
          {count > 0 ? (
            <MenuItem
              onSelect={(event) => {
                event.preventDefault();
                readAll.mutate();
              }}
              className="gap-1.5 text-small font-medium text-primary"
            >
              <CheckCheck aria-hidden className="size-4" />
              {t('notifications.markAll')}
            </MenuItem>
          ) : null}
          <MenuItem aria-label={t('notifications.close')} className="size-11 justify-center px-0">
            <X aria-hidden className="size-5" />
          </MenuItem>
        </div>
        <MenuRadioGroup
          aria-label={t('notifications.filter')}
          value={filter}
          onValueChange={(value) => setFilter(value as NotificationFilter)}
          className="flex shrink-0 gap-1.5 overflow-x-auto border-b border-border px-3 pb-2 sm:flex-wrap"
        >
          {FILTERS.map((value) => (
            <MenuChip key={value} value={value} onSelect={(event) => event.preventDefault()}>
              {t(`notifications.filters.${value}`)}
            </MenuChip>
          ))}
        </MenuRadioGroup>
        <div className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto overscroll-contain p-1.5">
          {list.isPending ? (
            <div
              role="status"
              aria-label={t('notifications.loading')}
              className="flex flex-col gap-2 p-2"
            >
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : list.isError ? (
            <div className="flex flex-col items-start gap-2 p-3">
              <p className="text-small text-text-muted">{t('notifications.failed')}</p>
              <MenuItem
                onSelect={(event) => {
                  event.preventDefault();
                  void list.refetch();
                }}
                className="text-small font-medium text-primary"
              >
                {t('notifications.retry')}
              </MenuItem>
            </div>
          ) : items.length === 0 ? (
            <p className="px-3 py-6 text-center text-small text-text-muted">
              {t(filter === 'all' ? 'notifications.empty' : 'notifications.emptyFilter')}
            </p>
          ) : (
            items.map((notification) => {
              const Icon = ICONS[notification.type];
              const isUnread = notification.readAt === null;
              return (
                <MenuItem
                  key={notification.id}
                  onSelect={() => {
                    if (isUnread) readOne.mutate(notification.id);
                    if (notification.href) router.push(notification.href as Route);
                  }}
                  className={cn(
                    'shrink-0 items-start py-2.5 data-highlighted:ring-2 data-highlighted:ring-primary data-highlighted:ring-inset',
                    isUnread
                      ? 'bg-primary-soft'
                      : 'text-text-muted data-highlighted:bg-transparent',
                  )}
                >
                  <span
                    aria-hidden
                    className={cn(
                      'mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full',
                      isUnread ? toneOf(notification.type) : 'border border-border text-text-muted',
                    )}
                  >
                    <Icon className="size-4" />
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span
                      className={cn(
                        'break-words text-small',
                        isUnread && 'font-semibold text-text',
                      )}
                    >
                      {text(notification)}
                    </span>
                    <span className="text-tiny text-text-muted">{ago(notification.createdAt)}</span>
                  </span>
                  {isUnread ? (
                    <span className="mt-1.5 size-2.5 shrink-0 rounded-full bg-primary">
                      <span className="sr-only">{t('notifications.unread')}</span>
                    </span>
                  ) : null}
                </MenuItem>
              );
            })
          )}
          {hasNextPage ? (
            <div key={items.length} ref={endRef} className="shrink-0">
              <MenuItem
                disabled={isFetchingNextPage}
                onSelect={(event) => {
                  event.preventDefault();
                  void fetchNextPage();
                }}
                className="shrink-0 justify-center text-small font-medium text-primary"
              >
                {t(isFetchingNextPage ? 'notifications.loading' : 'notifications.more')}
              </MenuItem>
            </div>
          ) : null}
        </div>
      </MenuContent>
    </Menu>
  );
}
