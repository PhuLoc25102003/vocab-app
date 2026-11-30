import { HttpStatus, Injectable } from '@nestjs/common';
import {
  cardMastery,
  computeStreak,
  DEFAULT_DAILY_GOAL_XP,
  ERROR_CODES,
  levelFromXp,
  MAX_STREAK_FREEZES,
  type StreakSummary,
  startOfStudyDay,
  startOfStudyWeek,
  toStudyDay,
  type UpdateDailyGoalInput,
  type WeeklyReport,
  type WeekTotals,
} from '@vocab/shared';
import { ok } from '../../common/base/pagination';
import { AppError } from '../../common/errors/app-error';
import type { SetViewer } from '../sets/sets.repository';
import { StatsRepository } from './stats.repository';
import { StreakService } from './streak.service';

/** Số ngày của biểu đồ hoạt động, tính cả hôm nay. */
const ACTIVITY_DAYS = 7;
const DAY_MS = 86_400_000;
const WEEK_MS = 7 * DAY_MS;
/** Số từ hay sai hiện trong báo cáo tuần. */
const WEEKLY_HARD_WORDS = 5;

@Injectable()
export class StatsService {
  constructor(
    private readonly stats: StatsRepository,
    private readonly streak: StreakService,
  ) {}

  async xp(viewer: SetViewer) {
    const [sums, dailyGoalXp] = await Promise.all([
      this.stats.sumXp(viewer.id, startOfStudyDay(new Date())),
      this.stats.findDailyGoalXp(viewer.id),
    ]);
    return ok({
      totalXp: sums.total,
      ...levelFromXp(sums.total),
      todayXp: sums.since,
      dailyGoalXp: dailyGoalXp ?? DEFAULT_DAILY_GOAL_XP,
    });
  }

  async updateDailyGoal(viewer: SetViewer, { dailyGoalXp }: UpdateDailyGoalInput) {
    await this.stats.updateDailyGoalXp(viewer.id, dailyGoalXp);
    return this.xp(viewer);
  }

  /** Chuỗi hiện tại và số thẻ giữ chuỗi; cũng cấp và dùng thẻ như `overview`. */
  async streakSummary(viewer: SetViewer): Promise<{ data: StreakSummary }> {
    const now = new Date();
    const freezes = await this.streak.refresh(viewer.id, now);
    const days = await this.stats.findStudyDays(viewer.id);
    return ok({
      streakDays: computeStreak(days, now, freezes.frozenDays),
      studiedToday: days.includes(toStudyDay(now)),
      streakFreezes: freezes.held,
      maxStreakFreezes: MAX_STREAK_FREEZES,
    });
  }

  async overview(viewer: SetViewer) {
    const now = new Date();
    const today = startOfStudyDay(now);
    const weekStart = new Date(today.getTime() - (ACTIVITY_DAYS - 1) * DAY_MS);
    // Cấp và dùng thẻ giữ chuỗi trước khi đọc ngày học, để chuỗi hiển thị đã tính thẻ.
    const freezes = await this.streak.refresh(viewer.id, now);
    const [days, masteredCards, learningCards, byDay, answersToday, dueCards, hardCards] =
      await Promise.all([
        this.stats.findStudyDays(viewer.id),
        this.stats.countMastered(viewer),
        this.stats.countLearning(viewer),
        this.stats.countAnswersByDay(viewer.id, weekStart),
        this.stats.countAnswersSince(viewer.id, startOfStudyDay(now)),
        this.stats.countDue(viewer, now),
        this.stats.findHardCards(viewer),
      ]);
    return ok({
      streakDays: computeStreak(days, now, freezes.frozenDays),
      streakFreezes: freezes.held,
      frozenDays: freezes.frozenDays.filter((day) => day >= toStudyDay(weekStart)),
      masteredCards,
      learningCards,
      activity: Array.from({ length: ACTIVITY_DAYS }, (_, index) => {
        const day = toStudyDay(new Date(weekStart.getTime() + index * DAY_MS));
        return { day, answers: byDay.get(day) ?? 0 };
      }),
      answersToday,
      dueCards,
      hardCards,
    });
  }

  /**
   * Báo cáo của tuần `weeksAgo` tuần trước (0 là tuần này, tính tới lúc gọi), kèm số liệu tuần
   * trước đó để so sánh. Tuần tính từ 00:00 thứ Hai giờ Việt Nam.
   */
  async weekly(viewer: SetViewer, weeksAgo: number): Promise<{ data: WeeklyReport }> {
    const now = new Date();
    const from = new Date(startOfStudyWeek(now).getTime() - weeksAgo * WEEK_MS);
    const to = new Date(from.getTime() + WEEK_MS);
    const before = new Date(from.getTime() - WEEK_MS);
    const freezes = await this.streak.refresh(viewer.id, now);
    const [current, previous, byDay, prevByDay, dailyGoalXp, studyDays, hard] = await Promise.all([
      this.stats.weekAnswerTotals(viewer.id, from, to),
      this.stats.weekAnswerTotals(viewer.id, before, from),
      this.stats.weekByDay(viewer.id, from, to),
      this.stats.weekByDay(viewer.id, before, from),
      this.stats.findDailyGoalXp(viewer.id),
      this.stats.findStudyDays(viewer.id),
      this.stats.findHardWordsPreview(viewer, WEEKLY_HARD_WORDS),
    ]);
    const goal = dailyGoalXp ?? DEFAULT_DAILY_GOAL_XP;
    const days = Array.from({ length: 7 }, (_, index) => {
      const day = toStudyDay(new Date(from.getTime() + index * DAY_MS));
      return { day, answers: byDay.answers.get(day) ?? 0, xp: byDay.xp.get(day) ?? 0 };
    });
    const totals = (
      {
        answers,
        correct,
        words,
        newWords,
        ms,
      }: Awaited<ReturnType<StatsRepository['weekAnswerTotals']>>,
      perDay: Awaited<ReturnType<StatsRepository['weekByDay']>>,
    ): WeekTotals => ({
      words,
      newWords,
      answers,
      correct,
      xp: [...perDay.xp.values()].reduce((sum, value) => sum + value, 0),
      studyDays: perDay.answers.size,
      minutes: Math.round(ms / 60_000),
    });
    return ok({
      weekStart: days[0]!.day,
      weekEnd: days[6]!.day,
      current: weeksAgo === 0,
      totals: totals(current, byDay),
      previous: totals(previous, prevByDay),
      days,
      dailyGoalXp: goal,
      goalDays: days.filter(({ xp }) => xp >= goal).length,
      streakDays: computeStreak(studyDays, now, freezes.frozenDays),
      hardWords: hard.words,
      hardWordCount: hard.count,
    });
  }

  async cardProgress(setId: string, viewer: SetViewer) {
    const found = await this.stats.findCardProgress(setId, viewer);
    if (!found) {
      throw new AppError(ERROR_CODES.SET_NOT_FOUND, 'Không tìm thấy bộ từ', HttpStatus.NOT_FOUND);
    }
    const byCard = new Map(found.progress.map((item) => [item.cardId, item]));
    return ok(
      found.cardIds.map((cardId) => {
        const item = byCard.get(cardId) ?? null;
        return { cardId, level: cardMastery(item), dueAt: item?.dueAt ?? null };
      }),
    );
  }

  async setProgress(setId: string, viewer: SetViewer) {
    const progress = await this.stats.findSetProgress(setId, viewer, new Date());
    if (!progress) {
      throw new AppError(ERROR_CODES.SET_NOT_FOUND, 'Không tìm thấy bộ từ', HttpStatus.NOT_FOUND);
    }
    const { total, started, mastered, due } = progress;
    return ok({
      total,
      mastered,
      learning: started - mastered,
      notStarted: total - started,
      due,
    });
  }
}
