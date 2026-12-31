'use client';

import { useQuery } from '@tanstack/react-query';
import { USAGE_EVENT_TYPES, type AdminStats } from '@vocab/shared';
import {
  Activity,
  BookMarked,
  EyeOff,
  Library,
  ListChecks,
  Lock,
  ShieldCheck,
  Users,
} from 'lucide-react';
import type { Route } from 'next';
import Link from 'next/link';
import { useId, useState, type ReactNode, type PointerEvent } from 'react';
import { ErrorState } from '@/components/common/error-state';
import { LoadingState } from '@/components/common/loading-state';
import { PageHeader } from '@/components/common/page-header';
import { RowLines } from '@/components/common/row-lines';
import { StatTile } from '@/components/common/stat-tile';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { getAdminStats } from '../api';
import { ADMIN_STATS_QUERY_KEY, HideSetButton } from './hide-set-button';
import { useTranslation } from 'react-i18next';

const ROLES = [
  'STUDENT',
  'TEACHER',
  'ADMIN',
] as const satisfies readonly (keyof AdminStats['roles'])[];
const CHART_HEIGHT_PX = 120;
const formatShortDate = (day: string, locale: string) =>
  locale === 'en'
    ? `${day.slice(5, 7)}/${day.slice(8, 10)}`
    : `${day.slice(8, 10)}/${day.slice(5, 7)}`;
const formatNum = (value: number, locale: string) =>
  new Intl.NumberFormat(locale === 'en' ? 'en-US' : 'vi-VN').format(value);

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section
      aria-label={title}
      className="glass-surface flex min-w-0 flex-col gap-3 rounded-xl border border-border p-4 sm:p-5"
    >
      <h3 className="text-h3">{title}</h3>
      {children}
    </section>
  );
}

/**
 * Cột 30 ngày của một số đo, một màu (theo skill dataviz: hai số đo khác nhau thì hai biểu đồ
 * nhỏ, không dùng hai trục). Rê chuột, chạm hoặc dùng phím mũi tên để xem số từng ngày; bảng ẩn cho trình đọc màn hình.
 */
function DailyBars({
  title,
  unit,
  points,
}: {
  title: string;
  unit: string;
  points: { day: string; value: number }[];
}) {
  const { t, i18n } = useTranslation('admin');
  const tableId = useId();
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(1, ...points.map(({ value }) => value));
  const total = points.reduce((sum, { value }) => sum + value, 0);
  const shown = active === null ? null : points[active];
  const current = shown ?? points.at(-1);
  const describe = (point: { day: string; value: number }) =>
    `${formatShortDate(point.day, i18n.language)}: ${formatNum(point.value, i18n.language)} ${unit}`;
  const pick = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    if (box.width === 0) return;
    const index = Math.floor(((event.clientX - box.left) / box.width) * points.length);
    setActive(Math.min(points.length - 1, Math.max(0, index)));
  };
  return (
    <figure className="flex min-w-0 flex-col gap-2">
      <figcaption className="flex flex-wrap items-baseline justify-between gap-x-3">
        <span className="font-semibold">{title}</span>
        <span className="text-small text-text-muted tabular-nums">
          {shown ? describe(shown) : t('chart.total', { total: formatNum(total, i18n.language) })}
        </span>
      </figcaption>
      {/* Một điểm dừng cho cả biểu đồ: 30 cột chỉ rộng 9 px trên điện thoại nên không làm nút riêng. */}
      <div
        role="slider"
        tabIndex={0}
        aria-label={title}
        aria-describedby={tableId}
        aria-valuemin={1}
        aria-valuemax={points.length}
        aria-valuenow={(active ?? points.length - 1) + 1}
        aria-valuetext={current ? describe(current) : undefined}
        className="flex touch-pan-y items-end gap-0.5 border-b border-border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        style={{ height: CHART_HEIGHT_PX }}
        onPointerDown={pick}
        onPointerMove={pick}
        onPointerLeave={() => setActive(null)}
        onFocus={() => setActive((index) => index ?? points.length - 1)}
        onBlur={() => setActive(null)}
        onKeyDown={(event) => {
          const last = points.length - 1;
          const from = active ?? last;
          const next = { ArrowLeft: from - 1, ArrowRight: from + 1, Home: 0, End: last }[event.key];
          if (next === undefined) return;
          event.preventDefault();
          setActive(Math.min(last, Math.max(0, next)));
        }}
      >
        {points.map(({ day, value }, index) => (
          <span
            key={day}
            className={`min-w-0 flex-1 rounded-t-sm transition-colors duration-fast ease-standard ${
              active === index ? 'bg-primary-hover' : 'bg-primary'
            }`}
            style={{ height: value > 0 ? Math.max(4, (value / max) * CHART_HEIGHT_PX) : 2 }}
          />
        ))}
      </div>
      <div className="flex justify-between text-tiny text-text-muted">
        <span>{points[0] ? formatShortDate(points[0].day, i18n.language) : ''}</span>
        <span>{t('chart.today')}</span>
      </div>
      <table id={tableId} className="sr-only">
        <caption>{t('chart.caption', { title })}</caption>
        <thead>
          <tr>
            <th scope="col">{t('chart.day')}</th>
            <th scope="col">{unit}</th>
          </tr>
        </thead>
        <tbody>
          {points.map(({ day, value }) => (
            <tr key={day}>
              <th scope="row">{day}</th>
              <td>{value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

function TodoRow({
  icon,
  text,
  href,
  action,
}: {
  icon: ReactNode;
  text: string;
  href?: Route;
  action?: string;
}) {
  return (
    <li className="flex min-h-11 items-center gap-3 border-b border-border py-2 last:border-b-0">
      <span aria-hidden className="text-text-muted">
        {icon}
      </span>
      <span className="flex-1">{text}</span>
      {href && action ? (
        <Link
          href={href}
          className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-end font-medium text-primary hover:underline"
        >
          {action}
        </Link>
      ) : null}
    </li>
  );
}

/** Một dòng số liệu: tên và giải thích bên trái, con số bên phải. */
function StatRow({ label, hint, value }: { label: string; hint: string; value: string }) {
  return (
    <div className="grid grid-cols-[1fr_auto] items-center gap-x-4 border-b border-border py-3 last:border-b-0">
      <dt className="font-medium">{label}</dt>
      <dd className="col-start-2 row-span-2 row-start-1 text-h3 font-bold tabular-nums">{value}</dd>
      <dd className="col-start-1 text-small text-text-muted">{hint}</dd>
    </div>
  );
}

/**
 * Giáo viên có dùng thật không (issue #501): bao nhiêu người, dạy mấy lớp, lớp đông cỡ nào và ai
 * dùng các tính năng dự kiến thu phí trong 30 ngày. Tính năng nhiều người dùng nhất lên đầu;
 * tính năng chưa ai dùng vẫn hiện để dễ so.
 */
function TeacherUsage({ usage, locale }: { usage: AdminStats['usage']; locale: string }) {
  const { t } = useTranslation('admin');
  const byType = new Map(usage.events30d.map((row) => [row.type, row]));
  const features = USAGE_EVENT_TYPES.filter((type) => type !== 'BECOME_TEACHER')
    .map((type) => ({
      type,
      count: byType.get(type)?.count ?? 0,
      users: byType.get(type)?.users ?? 0,
    }))
    .sort((a, b) => b.users - a.users || b.count - a.count);
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel title={t('panels.teachers')}>
        <dl className="flex flex-col">
          <StatRow
            label={t('teachers.total')}
            hint={t('teachers.totalHint', { count: byType.get('BECOME_TEACHER')?.users ?? 0 })}
            value={formatNum(usage.teachers, locale)}
          />
          <StatRow
            label={t('teachers.twoClasses')}
            hint={t('teachers.twoClassesHint', { total: formatNum(usage.teachers, locale) })}
            value={formatNum(usage.teachersWithTwoClasses, locale)}
          />
          <StatRow
            label={t('teachers.classSize')}
            hint={t('teachers.classSizeHint')}
            value={formatNum(usage.medianClassSize, locale)}
          />
        </dl>
      </Panel>
      <Panel title={t('panels.features')}>
        <p className="text-small text-text-muted">{t('features.description')}</p>
        <ul className="flex flex-col">
          {features.map(({ type, count, users }) => (
            <li
              key={type}
              className="flex min-h-11 items-center justify-between gap-4 border-b border-border py-2 last:border-b-0"
            >
              <span>{t(`features.events.${type}`)}</span>
              {users > 0 ? (
                <span className="flex shrink-0 flex-col items-end text-right tabular-nums">
                  <span className="font-semibold">{t('features.users', { count: users })}</span>
                  <span className="text-small text-text-muted">
                    {t('features.uses', { count })}
                  </span>
                </span>
              ) : (
                <span className="shrink-0 text-small text-text-muted">{t('features.unused')}</span>
              )}
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}

/** Tổng quan ADMIN (việc 5.22): "Hệ thống có tăng trưởng không, có gì cần xử lý?". */
export function AdminOverview() {
  const { t, i18n } = useTranslation('admin');
  const stats = useQuery({ queryKey: ADMIN_STATS_QUERY_KEY, queryFn: getAdminStats });

  if (stats.isPending) {
    return (
      <LoadingState label={t('loading')}>
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-40 w-full" />
      </LoadingState>
    );
  }
  if (stats.isError) {
    return (
      <ErrorState
        title={t('failed')}
        description={t('checkNetwork')}
        onRetry={() => void stats.refetch()}
      />
    );
  }

  const data = stats.data;
  const roleMax = Math.max(1, ...Object.values(data.roles));

  return (
    <section aria-labelledby="admin-overview-title" className="flex flex-col gap-4">
      <PageHeader
        title={t('title')}
        headingId="admin-overview-title"
        actions={
          <Button asChild>
            <Link href="/admin/users" className="flex items-center gap-2">
              <ShieldCheck aria-hidden className="size-4" />
              <span>{t('manageShort')}</span>
            </Link>
          </Button>
        }
      />
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label={t('tiles.users')}
          value={formatNum(data.users, i18n.language)}
          hint={t('tiles.newUsers', { count: data.newUsers })}
          icon={Users}
          tone="primary"
        />
        <StatTile
          label={t('tiles.active')}
          value={formatNum(data.activeUsers, i18n.language)}
          hint={t('tiles.activeNote')}
          icon={Activity}
          tone="success"
        />
        <StatTile
          label={t('tiles.sets')}
          value={formatNum(data.sets, i18n.language)}
          hint={t('tiles.publicSets', { count: formatNum(data.publicSets, i18n.language) })}
          icon={Library}
          tone="neutral"
        />
        <StatTile
          label={t('tiles.sessions')}
          value={formatNum(data.sessions, i18n.language)}
          icon={BookMarked}
          tone="highlight"
        />
      </dl>
      <Panel title={t('panels.last30')}>
        <div className="grid gap-6 md:grid-cols-2">
          <DailyBars
            title={t('charts.signups')}
            unit={t('charts.accounts')}
            points={data.daily.map(({ day, signups }) => ({ day, value: signups }))}
          />
          <DailyBars
            title={t('charts.active')}
            unit={t('charts.people')}
            points={data.daily.map(({ day, active }) => ({ day, value: active }))}
          />
        </div>
      </Panel>
      <TeacherUsage usage={data.usage} locale={i18n.language} />
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title={t('panels.todo')}>
          <ul className="flex flex-col">
            <TodoRow
              icon={<Lock className="size-4" />}
              text={t('todo.locked', { count: data.lockedUsers })}
              href="/admin/users"
              action={t('todo.view')}
            />
            <TodoRow
              icon={<EyeOff className="size-4" />}
              text={t('todo.hidden', { count: data.hiddenSets })}
              href="/admin/hidden-sets"
              action={t('todo.view')}
            />
            <TodoRow
              icon={<ListChecks className="size-4" />}
              text={t('todo.newPublic', { count: data.newPublicSets.length })}
            />
          </ul>
        </Panel>
        <Panel title={t('panels.roles')}>
          <ul className="flex flex-col gap-2">
            {ROLES.map((role) => (
              <li key={role} className="grid grid-cols-[6rem_4rem_1fr] items-center gap-3">
                <span>{t(`overviewRoles.${role}`)}</span>
                <span className="text-right tabular-nums">
                  {formatNum(data.roles[role], i18n.language)}
                </span>
                <span aria-hidden className="h-2 overflow-hidden rounded-full bg-border">
                  <span
                    className="block h-full rounded-full bg-primary"
                    style={{ width: `${(data.roles[role] / roleMax) * 100}%` }}
                  />
                </span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title={t('panels.newUsers')}>
          {data.recentUsers.length === 0 ? (
            <p className="text-text-muted">{t('noUsers')}</p>
          ) : (
            <ul className="flex flex-col">
              {data.recentUsers.map((user) => (
                <li
                  key={user.id}
                  className="flex min-h-11 items-center border-b border-border py-2 text-small last:border-b-0"
                >
                  <RowLines
                    title={<span className="font-medium">{user.displayName}</span>}
                    value={
                      <span className="rounded-sm bg-primary-soft px-2 text-tiny text-primary">
                        {t(`overviewRoles.${user.role}`)}
                      </span>
                    }
                    meta={<span title={user.email}>{user.email}</span>}
                  />
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title={t('panels.newPublic')}>
          {data.newPublicSets.length === 0 ? (
            <p className="text-text-muted">{t('noNewPublic')}</p>
          ) : (
            <ul className="flex flex-col">
              {data.newPublicSets.map((set) => (
                <li
                  key={set.id}
                  className="flex items-center justify-between gap-3 border-b border-border py-2.5 text-small last:border-b-0"
                >
                  <span className="flex min-w-0 flex-1 flex-col">
                    <Link
                      href={`/sets/${set.id}` as Route}
                      className="relative flex font-medium text-primary hover:underline after:absolute after:inset-x-0 after:-inset-y-2.5"
                      title={set.title}
                    >
                      <span className="truncate">{set.title}</span>
                    </Link>
                    <span className="text-text-muted truncate">
                      {t('setMeta', { owner: set.ownerName, count: set.cardCount })}
                    </span>
                  </span>
                  <div className="shrink-0">
                    <HideSetButton setId={set.id} hidden={false} className="w-auto" />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </section>
  );
}
