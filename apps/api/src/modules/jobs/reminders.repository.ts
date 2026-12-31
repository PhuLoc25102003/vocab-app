import { Injectable } from '@nestjs/common';
import { BaseRepository } from '../../common/base/base.repository';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';

/** Giới hạn mỗi lần chạy để một lần gọi không kéo dài quá lâu trên Render gói Free. */
export const REMINDER_BATCH = 2000;

export interface DailyCandidate {
  id: string;
  studiedYesterday: boolean;
  dueCards: number;
}

export interface TeacherWeeklyTarget {
  id: string;
  email: string;
  displayName: string;
  locale: string;
  notificationPrefs: unknown;
  classIds: string[];
}

export interface WeeklyTarget {
  id: string;
  role: 'STUDENT' | 'TEACHER' | 'ADMIN';
  email: string;
  displayName: string;
  locale: string | null;
  notificationPrefs: unknown;
}

export interface DueAssignmentRow {
  assignmentId: string;
  userId: string;
  setTitle: string;
  dueAt: Date;
}

@Injectable()
export class RemindersRepository extends BaseRepository {
  constructor(prisma: PrismaService) {
    super(prisma);
  }

  /**
   * Người chưa học hôm nay và chưa được nhắc trong ngày `day`, kèm hôm qua có học không và số thẻ
   * đến hạn (bộ chưa xoá). Bỏ tài khoản bị khoá hoặc đã xoá.
   */
  findDailyCandidates(day: string, yesterdayStart: Date, todayStart: Date, now: Date) {
    return this.prisma.$queryRaw<DailyCandidate[]>`
      SELECT u.id,
        EXISTS (
          SELECT 1 FROM "Attempt" a JOIN "StudySession" s ON s.id = a."sessionId"
          WHERE s."userId" = u.id AND a."createdAt" >= ${yesterdayStart} AND a."createdAt" < ${todayStart}
        ) AS "studiedYesterday",
        (
          SELECT count(*)::int FROM "CardProgress" cp
          JOIN "Card" c ON c.id = cp."cardId"
          JOIN "StudySet" st ON st.id = c."setId"
          WHERE cp."userId" = u.id AND cp."dueAt" <= ${now} AND st."deletedAt" IS NULL
        ) AS "dueCards"
      FROM "User" u
      WHERE u."lockedAt" IS NULL AND u."deletedAt" IS NULL
        AND NOT EXISTS (
          SELECT 1 FROM "Attempt" a JOIN "StudySession" s ON s.id = a."sessionId"
          WHERE s."userId" = u.id AND a."createdAt" >= ${todayStart}
        )
        AND NOT EXISTS (
          SELECT 1 FROM "ReminderLog" r
          WHERE r."userId" = u.id AND r.kind = 'DAILY' AND r.key = ${day}
        )
      LIMIT ${REMINDER_BATCH}::int`;
  }

  /** Học sinh chưa nộp bài hết hạn trong `(now, until]`, lớp chưa lưu trữ, chưa được nhắc bài đó. */
  findDueAssignments(now: Date, until: Date) {
    return this.prisma.$queryRaw<DueAssignmentRow[]>`
      SELECT a.id AS "assignmentId", m."userId", st.title AS "setTitle", a."dueAt"
      FROM "Assignment" a
      JOIN "Class" c ON c.id = a."classId"
      JOIN "ClassMember" m ON m."classId" = a."classId"
      JOIN "StudySet" st ON st.id = a."setId"
      JOIN "User" u ON u.id = m."userId"
      WHERE a."dueAt" > ${now} AND a."dueAt" <= ${until}
        AND c."archivedAt" IS NULL AND u."lockedAt" IS NULL AND u."deletedAt" IS NULL
        AND NOT EXISTS (
          SELECT 1 FROM "AssignmentSubmission" sub
          WHERE sub."assignmentId" = a.id AND sub."userId" = m."userId"
        )
        AND NOT EXISTS (
          SELECT 1 FROM "ReminderLog" r
          WHERE r."userId" = m."userId" AND r.kind = 'ASSIGNMENT_DUE' AND r.key = a.id
        )
      LIMIT ${REMINDER_BATCH}::int`;
  }

  /**
   * Người có học trong tuần `[from, to)` mà chưa nhận báo cáo của tuần `week`. Bỏ tài khoản bị
   * khoá hoặc đã xoá. Người học nhiều câu hơn đứng trước để hết hạn mức mail thì họ vẫn nhận.
   */
  findWeeklyTargets(week: string, from: Date, to: Date) {
    return this.prisma.$queryRaw<WeeklyTarget[]>`
      SELECT u.id, u.role::text AS role, u.email, u."displayName", u.locale, u."notificationPrefs"
      FROM "User" u
      JOIN (
        SELECT s."userId", COUNT(*) AS answers
        FROM "Attempt" a JOIN "StudySession" s ON s.id = a."sessionId"
        WHERE a."createdAt" >= ${from} AND a."createdAt" < ${to}
        GROUP BY s."userId"
      ) w ON w."userId" = u.id
      WHERE u."lockedAt" IS NULL AND u."deletedAt" IS NULL
        AND NOT EXISTS (
          SELECT 1 FROM "ReminderLog" r
          WHERE r."userId" = u.id AND r.kind = 'WEEKLY_REPORT' AND r.key = ${week}
        )
      ORDER BY w.answers DESC
      LIMIT ${REMINDER_BATCH}::int`;
  }

  /**
   * Giáo viên nhận mail báo cáo lớp tuần (issue #501): còn hoạt động, chưa nhận mail của tuần
   * `week`, có lớp chưa lưu trữ với ít nhất một học sinh. `classIds` là các lớp đó, cũ trước.
   */
  findTeacherWeeklyTargets(week: string) {
    return this.prisma.$queryRaw<TeacherWeeklyTarget[]>`
      SELECT u.id, u.email, u."displayName", u.locale, u."notificationPrefs",
        array_agg(c.id ORDER BY c."createdAt") AS "classIds"
      FROM "User" u
      JOIN "Class" c ON c."teacherId" = u.id AND c."archivedAt" IS NULL
      WHERE u."lockedAt" IS NULL AND u."deletedAt" IS NULL
        AND u.role IN ('TEACHER', 'ADMIN')
        AND EXISTS (SELECT 1 FROM "ClassMember" m WHERE m."classId" = c.id)
        AND NOT EXISTS (
          SELECT 1 FROM "ReminderLog" r
          WHERE r."userId" = u.id AND r.kind = 'TEACHER_WEEKLY_REPORT' AND r.key = ${week}
        )
      GROUP BY u.id
      LIMIT ${REMINDER_BATCH}::int`;
  }

  /** Người nhận mail: email, tên, ngôn ngữ, cài đặt nhắc và có Web Push không. */
  findMailTargets(userIds: readonly string[]) {
    return this.prisma.user.findMany({
      where: { id: { in: [...userIds] }, deletedAt: null, lockedAt: null },
      select: {
        id: true,
        email: true,
        displayName: true,
        locale: true,
        notificationPrefs: true,
        _count: { select: { pushSubscriptions: true } },
      },
    });
  }

  countEmailsSince(since: Date) {
    return this.prisma.emailLog.count({ where: { createdAt: { gte: since } } });
  }

  async logEmail(userId: string): Promise<void> {
    await this.prisma.emailLog.create({ data: { userId }, select: { id: true } });
  }

  async logReminders(
    rows: readonly {
      userId: string;
      kind: 'DAILY' | 'ASSIGNMENT_DUE' | 'WEEKLY_REPORT' | 'TEACHER_WEEKLY_REPORT';
      key: string;
    }[],
  ) {
    if (rows.length === 0) return;
    await this.prisma.reminderLog.createMany({ data: [...rows], skipDuplicates: true });
  }
}
