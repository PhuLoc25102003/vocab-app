import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  notificationPrefsSchema,
  startOfStudyDay,
  startOfStudyWeek,
  STUDY_DAY_OFFSET_HOURS,
  summarizeClassReport,
  toStudyDay,
} from '@vocab/shared';
import { ok } from '../../common/base/pagination';
import { resolveWebOrigin, type Env } from '../../config/env';
import { Mailer } from '../../infrastructure/mail/mailer';
import type { NewNotification } from '../notifications/notifications.repository';
import { NotificationsService } from '../notifications/notifications.service';
import { createUnsubscribeToken } from '../notifications/unsubscribe-token';
import { StatsService } from '../progress/stats.service';
import { StreakService } from '../progress/streak.service';
import { buildReminderMail, type ReminderItem } from './reminder-mail';
import { RemindersRepository } from './reminders.repository';
import { buildClassReport } from '../classes/class-report.service';
import { ClassReportRepository } from '../classes/class-report.repository';
import { buildTeacherReportMail, type TeacherClassSummary } from './teacher-report-mail';
import { buildWeeklyReportMail } from './weekly-report-mail';

const DAY_MS = 86_400_000;
/** Chuỗi từ bao nhiêu ngày thì nhắc giữ chuỗi. */
export const STREAK_REMINDER_MIN_DAYS = 3;
/** Từ bao nhiêu thẻ đến hạn thì nhắc ôn. */
export const REVIEW_REMINDER_MIN_CARDS = 10;
/** Nhắc bài tập hết hạn trong khoảng này. */
const ASSIGNMENT_WINDOW_MS = DAY_MS;
/** Mail chừa lại mỗi ngày cho quên mật khẩu. */
export const MAIL_RESERVED_FOR_AUTH = 50;
/**
 * Khung giờ Việt Nam được nhắc chuỗi và ôn, tính từ giờ bắt đầu đến trước giờ kết thúc. Lịch của
 * GitHub Actions có lúc trễ nhiều giờ: lần gọi ngoài khung bỏ qua nhắc theo ngày và không ghi
 * `ReminderLog`, để lần gọi đúng giờ trong ngày vẫn nhắc được.
 */
export const DAILY_REMINDER_HOURS = { from: 18, to: 23 } as const;

/** Chọn mẫu câu cho mail: đổi theo ngày, khác nhau giữa người học, cùng người cùng ngày thì cố định. */
export function mailVariant(userId: string, now: Date): number {
  let hash = 0;
  for (const char of `${userId}:${toStudyDay(now)}`) hash = (hash * 31 + char.charCodeAt(0)) | 0;
  return Math.abs(hash);
}

export function inDailyReminderWindow(now: Date): boolean {
  const hour = (now.getUTCHours() + STUDY_DAY_OFFSET_HOURS) % 24;
  return hour >= DAILY_REMINDER_HOURS.from && hour < DAILY_REMINDER_HOURS.to;
}

/**
 * Tuần cần gửi báo cáo khi job chạy lúc `now`: tối Chủ nhật (trong khung giờ nhắc) gửi tuần đang
 * kết thúc; thứ Hai, thứ Ba gửi tiếp tuần trước cho người chưa nhận vì hết hạn mức mail. Ngày khác
 * không gửi. `weeksAgo` dùng cho `StatsService.weekly`.
 */
export function weeklyReportWeek(now: Date): { weeksAgo: 0 | 1; key: string } | null {
  const weekday = new Date(`${toStudyDay(now)}T00:00:00Z`).getUTCDay();
  const weekStart = startOfStudyWeek(now);
  if (weekday === 0 && inDailyReminderWindow(now)) {
    return { weeksAgo: 0, key: toStudyDay(weekStart) };
  }
  if (weekday === 1 || weekday === 2) {
    return { weeksAgo: 1, key: toStudyDay(new Date(weekStart.getTime() - 7 * DAY_MS)) };
  }
  return null;
}

export type Reminder = { userId: string } & NewNotification;

/**
 * Job nhắc học chạy lúc 20:00 giờ Việt Nam (GitHub Actions gọi). Chọn người cần nhắc, ghi
 * `ReminderLog` để chạy lại không trùng, rồi tạo thông báo trong chuông. Nhắc chuỗi và ôn chỉ chạy
 * trong `DAILY_REMINDER_HOURS`; nhắc bài tập sắp hết hạn chạy mọi lúc.
 */
/** Số lớp tối đa trong một mail báo cáo tuần của giáo viên. */
const TEACHER_MAIL_CLASSES = 5;
const weekSunday = (monday: string) =>
  new Date(Date.parse(`${monday}T00:00:00.000Z`) + 6 * DAY_MS).toISOString().slice(0, 10);

@Injectable()
export class RemindersService {
  private readonly logger = new Logger(RemindersService.name);

  constructor(
    private readonly reminders: RemindersRepository,
    private readonly streak: StreakService,
    private readonly notifications: NotificationsService,
    private readonly mailer: Mailer,
    private readonly config: ConfigService<Env, true>,
    private readonly stats: StatsService,
    private readonly classReports: ClassReportRepository,
  ) {}

  async runDaily(now = new Date()) {
    const inWindow = inDailyReminderWindow(now);
    if (!inWindow) {
      this.logger.warn(`Gọi ngoài khung giờ nhắc (${now.toISOString()}), bỏ qua nhắc chuỗi và ôn`);
    }
    const [daily, assignments] = await Promise.all([
      inWindow ? this.pickDaily(now) : Promise.resolve([]),
      this.pickAssignments(now),
    ]);
    await this.reminders.logReminders([
      ...daily.map(({ userId }) => ({ userId, kind: 'DAILY' as const, key: toStudyDay(now) })),
      ...assignments.map(({ userId, key }) => ({ userId, kind: 'ASSIGNMENT_DUE' as const, key })),
    ]);
    await this.notifications.notifyEach([
      ...daily,
      ...assignments.map(({ key: _key, ...reminder }) => reminder),
    ]);
    const emails = await this.mailReminders(daily, assignments, now);
    const weeklyEmails = await this.mailWeeklyReports(now);
    const teacherEmails = await this.mailTeacherReports(now);
    return ok({
      daily: daily.length,
      assignments: assignments.length,
      emails,
      weeklyEmails,
      teacherEmails,
    });
  }

  /** Mail còn được gửi hôm nay, đã chừa phần cho quên mật khẩu. */
  private async mailBudget(now: Date): Promise<number> {
    const limit = this.config.get('MAIL_DAILY_LIMIT', { infer: true });
    return (
      limit - MAIL_RESERVED_FOR_AUTH - (await this.reminders.countEmailsSince(startOfStudyDay(now)))
    );
  }

  /**
   * Gửi mail báo cáo tuần sau mail nhắc học, trong phần hạn mức còn lại. Người tắt `weeklyEmail`
   * vẫn được ghi `ReminderLog` để không xét lại; hết hạn mức thì dừng, người còn lại nhận vào hôm
   * sau (tới thứ Ba).
   */
  private async mailWeeklyReports(now: Date): Promise<number> {
    const week = weeklyReportWeek(now);
    if (!week) return 0;
    const from = new Date(
      Date.parse(`${week.key}T00:00:00.000Z`) - STUDY_DAY_OFFSET_HOURS * 3_600_000,
    );
    const targets = await this.reminders.findWeeklyTargets(
      week.key,
      from,
      new Date(from.getTime() + 7 * DAY_MS),
    );
    if (targets.length === 0) return 0;
    let budget = await this.mailBudget(now);
    const secret = this.config.get('JWT_REFRESH_SECRET', { infer: true });
    const webOrigin = resolveWebOrigin(
      this.config.get('WEB_ORIGIN', { infer: true }),
      this.config.get('CORS_ORIGINS', { infer: true }),
    );
    let sent = 0;
    for (const target of targets) {
      const prefs = notificationPrefsSchema
        .catch(notificationPrefsSchema.parse({}))
        .parse(target.notificationPrefs ?? {});
      if (!prefs.weeklyEmail) {
        await this.reminders.logReminders([
          { userId: target.id, kind: 'WEEKLY_REPORT', key: week.key },
        ]);
        continue;
      }
      if (budget <= 0) break;
      try {
        const { data: report } = await this.stats.weekly(target, week.weeksAgo);
        await this.mailer.send(
          buildWeeklyReportMail({
            to: target.email,
            displayName: target.displayName,
            locale: target.locale === 'en' ? 'en' : 'vi',
            report,
            webOrigin,
            unsubscribeToken: createUnsubscribeToken(target.id, secret),
          }),
        );
        await this.reminders.logEmail(target.id);
        await this.reminders.logReminders([
          { userId: target.id, kind: 'WEEKLY_REPORT', key: week.key },
        ]);
        budget -= 1;
        sent += 1;
      } catch (error) {
        this.logger.error('Không gửi được mail báo cáo tuần', error);
      }
    }
    return sent;
  }

  /**
   * Mail báo cáo lớp tuần cho giáo viên (issue #501), gửi sau mail của người học trong phần hạn
   * mức còn lại. Số liệu lấy từ báo cáo lớp 7 ngày của tuần được báo cáo, cùng luật "cần chú ý"
   * với trang báo cáo. Tối đa `TEACHER_MAIL_CLASSES` lớp mỗi mail.
   */
  private async mailTeacherReports(now: Date): Promise<number> {
    const week = weeklyReportWeek(now);
    if (!week) return 0;
    const targets = await this.reminders.findTeacherWeeklyTargets(week.key);
    if (targets.length === 0) return 0;
    const from = new Date(
      Date.parse(`${week.key}T00:00:00.000Z`) - STUDY_DAY_OFFSET_HOURS * 3_600_000,
    );
    const weekEndAt = new Date(from.getTime() + 7 * DAY_MS - 1);
    let budget = await this.mailBudget(now);
    const secret = this.config.get('JWT_REFRESH_SECRET', { infer: true });
    const webOrigin = resolveWebOrigin(
      this.config.get('WEB_ORIGIN', { infer: true }),
      this.config.get('CORS_ORIGINS', { infer: true }),
    );
    let sent = 0;
    for (const target of targets) {
      const log = () =>
        this.reminders.logReminders([
          { userId: target.id, kind: 'TEACHER_WEEKLY_REPORT', key: week.key },
        ]);
      const prefs = notificationPrefsSchema
        .catch(notificationPrefsSchema.parse({}))
        .parse(target.notificationPrefs ?? {});
      if (!prefs.weeklyEmail) {
        await log();
        continue;
      }
      if (budget <= 0) break;
      try {
        const classes: TeacherClassSummary[] = [];
        for (const classId of target.classIds.slice(0, TEACHER_MAIL_CLASSES)) {
          const report = buildClassReport(
            await this.classReports.findReportData(classId, from),
            7,
            weekEndAt,
          );
          const summary = summarizeClassReport(report);
          classes.push({
            id: classId,
            name: report.className,
            students: report.students.length,
            handInRate: summary.handInRate,
            medianActiveDays: summary.medianActiveDays,
            attentionCount: summary.attentionCount,
            attention: summary.students
              .filter(({ attention }) => attention.length > 0)
              .map(({ student, attention }) => ({
                displayName: student.displayName,
                reasons: attention,
              })),
          });
        }
        await this.mailer.send(
          buildTeacherReportMail({
            to: target.email,
            displayName: target.displayName,
            locale: target.locale === 'en' ? 'en' : 'vi',
            weekStart: week.key,
            weekEnd: weekSunday(week.key),
            classes,
            webOrigin,
            unsubscribeToken: createUnsubscribeToken(target.id, secret),
          }),
        );
        await this.reminders.logEmail(target.id);
        await log();
        budget -= 1;
        sent += 1;
      } catch (error) {
        this.logger.error('Không gửi được mail báo cáo lớp tuần', error);
      }
    }
    return sent;
  }

  /**
   * Mỗi người tối đa một mail gộp các nhắc. Nhắc chuỗi và ôn chỉ gửi mail khi người đó không nhận
   * Web Push; bài tập sắp hết hạn luôn gửi. Hết hạn mức Brevo thì bỏ người ưu tiên thấp: có bài
   * tập trước, rồi chuỗi, rồi thẻ đến hạn.
   */
  private async mailReminders(
    daily: readonly Reminder[],
    assignments: readonly (Reminder & { key: string })[],
    now: Date,
  ): Promise<number> {
    const items = new Map<string, ReminderItem[]>();
    const add = (userId: string, item: ReminderItem) =>
      items.set(userId, [...(items.get(userId) ?? []), item]);
    for (const { userId, data } of assignments) {
      add(userId, {
        kind: 'assignment',
        setTitle: String(data.setTitle ?? ''),
        dueAt: new Date(String(data.dueAt)),
      });
    }
    for (const { userId, data } of daily) {
      const count = Number(data.count) || 0;
      const streakDays = Number(data.streakDays) || 0;
      add(
        userId,
        streakDays > 0 ? { kind: 'streak', streakDays, count } : { kind: 'review', count },
      );
    }
    if (items.size === 0) return 0;

    let budget = await this.mailBudget(now);
    const rank = (list: readonly ReminderItem[]) =>
      list.some(({ kind }) => kind === 'assignment')
        ? 0
        : list.some(({ kind }) => kind === 'streak')
          ? 1
          : 2;
    const targets = (await this.reminders.findMailTargets([...items.keys()])).sort(
      (a, b) => rank(items.get(a.id) ?? []) - rank(items.get(b.id) ?? []),
    );
    const secret = this.config.get('JWT_REFRESH_SECRET', { infer: true });
    const webOrigin = resolveWebOrigin(
      this.config.get('WEB_ORIGIN', { infer: true }),
      this.config.get('CORS_ORIGINS', { infer: true }),
    );

    let sent = 0;
    for (const target of targets) {
      if (budget <= 0) break;
      const prefs = notificationPrefsSchema
        .catch(notificationPrefsSchema.parse({}))
        .parse(target.notificationPrefs ?? {});
      const hasPush = target._count.pushSubscriptions > 0 && prefs.reviewPush;
      const wanted = (items.get(target.id) ?? []).filter((item) =>
        item.kind === 'assignment' ? prefs.assignmentEmail : prefs.reviewEmail && !hasPush,
      );
      if (wanted.length === 0) continue;
      try {
        await this.mailer.send(
          buildReminderMail({
            to: target.email,
            displayName: target.displayName,
            locale: target.locale === 'en' ? 'en' : 'vi',
            items: wanted,
            webOrigin,
            unsubscribeToken: createUnsubscribeToken(target.id, secret),
            variant: mailVariant(target.id, now),
            now,
          }),
        );
        await this.reminders.logEmail(target.id);
        budget -= 1;
        sent += 1;
      } catch (error) {
        this.logger.error('Không gửi được mail nhắc học', error);
      }
    }
    return sent;
  }

  /** Chuỗi từ 3 ngày mà hôm nay chưa học, hoặc có từ 10 thẻ đến hạn. Mỗi người một nhắc. */
  private async pickDaily(now: Date): Promise<Reminder[]> {
    const todayStart = startOfStudyDay(now);
    const candidates = await this.reminders.findDailyCandidates(
      toStudyDay(now),
      new Date(todayStart.getTime() - DAY_MS),
      todayStart,
      now,
    );
    const picked: Reminder[] = [];
    for (const { id, studiedYesterday, dueCards } of candidates) {
      const streakDays = studiedYesterday ? await this.streak.currentStreak(id, now) : 0;
      const keepStreak = streakDays >= STREAK_REMINDER_MIN_DAYS;
      if (!keepStreak && dueCards < REVIEW_REMINDER_MIN_CARDS) continue;
      picked.push({
        userId: id,
        type: 'REVIEW_DUE',
        data: { count: dueCards, streakDays: keepStreak ? streakDays : 0 },
        href: '/review',
      });
    }
    return picked;
  }

  private async pickAssignments(now: Date) {
    const rows = await this.reminders.findDueAssignments(
      now,
      new Date(now.getTime() + ASSIGNMENT_WINDOW_MS),
    );
    return rows.map(({ assignmentId, userId, setTitle, dueAt }) => ({
      userId,
      key: assignmentId,
      type: 'ASSIGNMENT_DUE' as const,
      data: { setTitle, dueAt: dueAt.toISOString() },
      href: `/classes/assignments/${assignmentId}`,
    }));
  }
}
