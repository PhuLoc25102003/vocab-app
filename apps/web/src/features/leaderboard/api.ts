import {
  classOptionListResponseSchema,
  leaderboardResponseSchema,
  leaderboardVisibilityResponseSchema,
  type ClassOption,
  type Leaderboard,
  type LeaderboardQuery,
} from '@vocab/shared';
import { http } from '@/lib/http';

export type LeaderboardWeek = LeaderboardQuery['week'];

export const leaderboardKeys = {
  all: ['leaderboard'] as const,
  board: (scope: string, week: LeaderboardWeek) => ['leaderboard', scope, week] as const,
};

/**
 * Mọi lớp đã tham gia (gọn, không phân trang) để làm tab. Cùng khoá và cùng dữ liệu với
 * `joinedClassOptionsQuery` của trang Lớp học (feature không import lẫn nhau).
 */
export const joinedClassesQuery = {
  queryKey: ['classes', 'joined', 'options'] as const,
  queryFn: async (): Promise<ClassOption[]> =>
    classOptionListResponseSchema.parse(await http('/classes/joined/options')).data,
};

/** `scope` là `global` hoặc id của lớp. */
export async function getLeaderboard(scope: string, week: LeaderboardWeek): Promise<Leaderboard> {
  const path =
    scope === 'global' ? '/leaderboard' : `/leaderboard/classes/${encodeURIComponent(scope)}`;
  return leaderboardResponseSchema.parse(await http(`${path}?week=${week}`)).data;
}

export async function setLeaderboardHidden(hidden: boolean): Promise<boolean> {
  const body = await http('/leaderboard/visibility', {
    method: 'PUT',
    body: JSON.stringify({ hidden }),
  });
  return leaderboardVisibilityResponseSchema.parse(body).data.hidden;
}
