'use client';

import type { MemberInsights as Insights, MemberStats } from '@vocab/shared';
import {
  BookCheck,
  CalendarDays,
  ClipboardCheck,
  TrendingDown,
  TrendingUp,
  type LucideIcon,
} from 'lucide-react';
import type { Route } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import { formatDate } from '@/lib/format-date';
import { StatTile } from './stat-tile';

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section
      aria-label={title}
      className="glass-surface flex min-w-0 flex-col gap-3 rounded-xl border border-border p-4 sm:p-5"
    >
      <h2 className="text-h3">{title}</h2>
      {children}
    </section>
  );
}

const WORD_PARTS = [
  { key: 'mastered', bar: 'bg-success' },
  { key: 'learning', bar: 'bg-primary' },
  { key: 'hard', bar: 'bg-danger' },
  { key: 'notStarted', bar: 'bg-border-strong' },
] as const;

/** Thanh chồng bốn phần kèm chú thích có số, không chỉ dựa vào màu. */
function WordMastery({ words }: { words: Insights['words'] }) {
  const { t } = useTranslation('classes');
  if (words.total === 0) return <p className="text-text-muted">{t('profile.noWords')}</p>;
  return (
    <>
      <div
        role="img"
        aria-label={t('profile.wordsAria', { ...words })}
        className="flex h-3 w-full overflow-hidden rounded-full bg-border"
      >
        {WORD_PARTS.map(({ key, bar }) =>
          words[key] ? (
            <span
              key={key}
              className={cn('h-full', bar)}
              style={{ width: `${(words[key] * 100) / words.total}%` }}
            />
          ) : null,
        )}
      </div>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-2">
        {WORD_PARTS.map(({ key, bar }) => (
          <li key={key} className="flex items-center gap-2 text-small">
            <span aria-hidden className={cn('size-2.5 shrink-0 rounded-full', bar)} />
            <span className="text-text-muted">{t(`profile.words.${key}`)}</span>
            <span className="ml-auto font-semibold tabular-nums">{words[key]}</span>
          </li>
        ))}
      </ul>
    </>
  );
}

/** Cột câu trả lời mỗi ngày; nhãn thứ dưới mỗi cột, số câu đọc được bằng trình đọc màn hình. */
function ActivityDays({ days }: { days: Insights['activity']['days'] }) {
  const { t } = useTranslation(['classes', 'common']);
  const weekdays = t('common:calendar.weekdays').split(',');
  const top = Math.max(1, ...days.map(({ answers }) => answers));
  // 30 ngày: cột mảnh, chỉ ghi nhãn thứ Hai để không chen chữ trên màn 360 px.
  const dense = days.length > 7;
  return (
    <ul
      className={cn('grid items-end', dense ? 'gap-0.5' : 'grid-cols-7 gap-1.5')}
      style={dense ? { gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))` } : undefined}
      aria-label={t('profile.daysList')}
    >
      {days.map(({ day, answers }) => {
        const index = (new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7;
        const weekday = weekdays[index] ?? day;
        const label = dense ? (index === 0 ? day.slice(8) + '/' + day.slice(5, 7) : '') : weekday;
        return (
          <li key={day} className="flex flex-col items-center gap-1">
            <span className="text-tiny tabular-nums text-text-muted" aria-hidden>
              {dense ? '' : answers || ''}
            </span>
            <span aria-hidden className="flex h-16 w-full items-end rounded-sm bg-bg">
              <span
                className={cn('w-full rounded-sm', answers ? 'bg-primary' : 'bg-transparent')}
                style={{ height: `${answers ? Math.max(8, (answers * 100) / top) : 0}%` }}
              />
            </span>
            <span className="h-4 text-tiny whitespace-nowrap text-text-muted" aria-hidden>
              {label}
            </span>
            <span className="sr-only">
              {t('profile.dayAnswers', { day: weekday, count: answers })}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

function Trend({ scores }: { scores: Insights['scores'] }) {
  const { t } = useTranslation('classes');
  const last = scores.at(-1);
  const previous = scores.at(-2);
  if (!last || !previous || last.score === previous.score) return null;
  const up = last.score > previous.score;
  const Icon: LucideIcon = up ? TrendingUp : TrendingDown;
  return (
    <span className={cn('flex items-center gap-1', up ? 'text-success' : 'text-danger')}>
      <Icon aria-hidden className="size-4" />
      {t(up ? 'profile.trendUp' : 'profile.trendDown', {
        diff: Math.abs(last.score - previous.score),
      })}
    </span>
  );
}

/**
 * Hồ sơ học sinh cho giáo viên (issue #496): bốn ô số liệu, độ thuộc từ, 7 ngày học, điểm gần
 * đây và từ em hay sai. Bố cục một cột ở điện thoại, hai cột từ `lg`.
 */
export function MemberInsights({
  classId,
  insights,
  stats,
}: {
  classId: string;
  insights: Insights;
  stats: MemberStats;
}) {
  const { t } = useTranslation('classes');
  const { words, activity, scores, hardWords } = insights;
  const handedIn = stats.onTime + stats.late;
  const due = handedIn + stats.missed;
  return (
    <div className="flex flex-col gap-4">
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label={t('profile.mastered')}
          value={`${words.mastered}/${words.total}`}
          note={words.hard ? t('profile.hardCount', { count: words.hard }) : undefined}
          icon={BookCheck}
          tone="text-success"
          iconBg="bg-success-soft"
        />
        <StatTile
          label={t('profile.activeDays')}
          value={`${activity.activeDays}/${activity.days.length}`}
          note={t('profile.activityNote', {
            days: activity.days.length,
            minutes: activity.minutes,
            answers: activity.answers,
          })}
          icon={CalendarDays}
          tone={activity.activeDays === 0 ? 'text-danger' : 'text-primary'}
          iconBg={activity.activeDays === 0 ? 'bg-danger-soft' : 'bg-primary-soft'}
        />
        <StatTile
          label={t('profile.handedIn')}
          value={due ? `${handedIn}/${due}` : t('profile.none')}
          note={t('profile.handedInNote', { late: stats.late, missed: stats.missed })}
          icon={ClipboardCheck}
          tone={stats.missed ? 'text-danger' : undefined}
          iconBg={stats.missed ? 'bg-danger-soft' : 'bg-bg'}
        />
        <StatTile
          label={t('profile.average')}
          value={stats.averageScore === null ? t('profile.none') : `${stats.averageScore}%`}
          icon={TrendingUp}
          iconBg="bg-bg"
        />
      </dl>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <Panel title={t('profile.wordsTitle')}>
          <WordMastery words={words} />
        </Panel>
        <Panel title={t('profile.daysTitle', { days: activity.days.length })}>
          <ActivityDays days={activity.days} />
        </Panel>
        <Panel title={t('profile.scoresTitle')}>
          {scores.length === 0 ? (
            <p className="text-text-muted">{t('profile.noScores')}</p>
          ) : (
            <>
              <div className="text-small">
                <Trend scores={scores} />
              </div>
              <ul className="flex flex-col">
                {[...scores].reverse().map((item) => (
                  <li key={item.assignmentId} className="border-b border-border last:border-b-0">
                    <Link
                      href={`/classes/${classId}/assignments/${item.assignmentId}` as Route}
                      className="flex min-h-11 items-center justify-between gap-3 py-2 hover:bg-primary-soft sm:-mx-2 sm:px-2"
                    >
                      <span className="flex min-w-0 flex-col">
                        <span className="truncate font-medium" title={item.setTitle}>
                          {item.setTitle}
                        </span>
                        <span className="text-small text-text-muted">
                          {formatDate(item.submittedAt)}
                          {item.late ? ` · ${t('profile.late')}` : ''}
                        </span>
                      </span>
                      <span className="shrink-0 font-semibold tabular-nums">{item.score}%</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Panel>
        <Panel title={t('profile.hardTitle')}>
          {hardWords.length === 0 ? (
            <p className="text-text-muted">{t('profile.noHard')}</p>
          ) : (
            <ul className="flex flex-col">
              {hardWords.map((word) => (
                <li
                  key={word.cardId}
                  className="flex min-h-11 items-center justify-between gap-3 border-b border-border py-2 last:border-b-0"
                >
                  <span className="flex min-w-0 flex-col">
                    <span className="font-medium wrap-anywhere">{word.term}</span>
                    <span className="text-small text-text-muted wrap-anywhere">
                      {word.definition}
                    </span>
                  </span>
                  <span className="shrink-0 text-small text-danger tabular-nums">
                    {t('profile.lapses', { count: word.lapses })}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}
