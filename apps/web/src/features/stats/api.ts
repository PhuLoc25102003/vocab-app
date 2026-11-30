import {
  badgeListResponseSchema,
  type Badge,
  cardProgressListResponseSchema,
  setProgressResponseSchema,
  type CardProgressItem,
  statsOverviewResponseSchema,
  streakSummaryResponseSchema,
  type StreakSummary,
  type SetProgress,
  type StatsOverview,
  type UpdateDailyGoalInput,
  weeklyReportResponseSchema,
  type WeeklyReport,
  xpSummaryResponseSchema,
  type XpSummary,
} from '@vocab/shared';
import { http } from '@/lib/http';

export async function getStatsOverview(): Promise<StatsOverview> {
  return statsOverviewResponseSchema.parse(await http('/stats/overview')).data;
}

export const STREAK_KEY = ['stats', 'streak'] as const;

export async function getStreakSummary(): Promise<StreakSummary> {
  return streakSummaryResponseSchema.parse(await http('/stats/streak')).data;
}

export async function getBadges(): Promise<Badge[]> {
  return badgeListResponseSchema.parse(await http('/stats/badges')).data;
}

export const XP_SUMMARY_KEY = ['stats', 'xp'] as const;
export const BADGES_KEY = ['stats', 'badges'] as const;

export async function getXpSummary(): Promise<XpSummary> {
  return xpSummaryResponseSchema.parse(await http('/stats/xp')).data;
}

export async function updateDailyGoal(input: UpdateDailyGoalInput): Promise<XpSummary> {
  const body = await http('/stats/xp/goal', { method: 'PUT', body: JSON.stringify(input) });
  return xpSummaryResponseSchema.parse(body).data;
}

export async function getSetProgress(setId: string): Promise<SetProgress> {
  const path = `/stats/sets/${encodeURIComponent(setId)}`;
  return setProgressResponseSchema.parse(await http(path)).data;
}

export async function getCardProgress(setId: string): Promise<CardProgressItem[]> {
  const path = `/stats/sets/${encodeURIComponent(setId)}/cards`;
  return cardProgressListResponseSchema.parse(await http(path)).data;
}

export const weeklyReportKey = (weeksAgo: number) => ['stats', 'weekly', weeksAgo] as const;

/** Báo cáo của tuần `weeksAgo` tuần trước, 0 là tuần này. */
export async function getWeeklyReport(weeksAgo: number): Promise<WeeklyReport> {
  return weeklyReportResponseSchema.parse(await http(`/stats/weekly?weeksAgo=${weeksAgo}`)).data;
}
