import { Injectable } from '@nestjs/common';
import {
  CLASS_PROGRESS_RULES,
  type ClassProgress,
  type ReminderReason,
  type RemindersResult,
  type StudyMode,
} from '@vocab/shared';
import { ok } from '../../common/base/pagination';
import { NotificationsService } from '../notifications/notifications.service';
import { UsageService } from '../usage/usage.service';
import { mustDo } from './assignment-rules';
import { progressStatus } from './assignments.service';
import { ClassProgressRepository } from './class-progress.repository';

const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;

export interface ProgressInput {
  members: { userId: string; joinedAt: Date; displayName: string }[];
  assignments: { id: string; dueAt: Date | null; setTitle: string }[];
  submissions: { assignmentId: string; userId: string; late: boolean; score: number | null }[];
  sessions: { assignmentId: string; userId: string; mode: StudyMode }[];
  lastStudied: { userId: string; at: Date | null }[];
  reminders: { userId: string; createdAt: Date }[];
}

/**
 * Bảng học sinh × bài và lý do cần nhắc (issue #496). Cần nhắc khi em bỏ lỡ bài, có bài sắp hết
 * hạn mà chưa nộp, hoặc không học quá `inactiveDays` ngày. Em cần nhắc đứng trước, rồi theo tên.
 */
export function buildClassProgress(input: ProgressInput, now = new Date()): ClassProgress {
  const soon = now.getTime() + CLASS_PROGRESS_RULES.dueSoonHours * HOUR_MS;
  const inactiveSince = now.getTime() - CLASS_PROGRESS_RULES.inactiveDays * DAY_MS;
  const submitted = new Map(
    input.submissions.map((item) => [`${item.assignmentId}:${item.userId}`, item]),
  );
  const students = input.members.map((member) => {
    const reasons = new Set<ReminderReason>();
    let openCount = 0;
    const cells = input.assignments.map((assignment) => {
      const found = submitted.get(`${assignment.id}:${member.userId}`);
      if (!mustDo(member.joinedAt, assignment.dueAt, Boolean(found))) {
        return { assignmentId: assignment.id, status: null, score: null };
      }
      const done = new Set(
        input.sessions
          .filter(
            ({ assignmentId, userId }) =>
              assignmentId === assignment.id && userId === member.userId,
          )
          .map(({ mode }) => mode),
      ).size;
      const status = progressStatus(
        found ?? null,
        done,
        assignment.dueAt?.toISOString() ?? null,
        now,
      );
      if (!found) {
        openCount += 1;
        if (status === 'missed') reasons.add('missed');
        else if (assignment.dueAt && assignment.dueAt.getTime() <= soon) reasons.add('dueSoon');
      }
      return { assignmentId: assignment.id, status, score: found?.score ?? null };
    });
    const at = input.lastStudied.find(({ userId }) => userId === member.userId)?.at ?? null;
    if (!at || at.getTime() < inactiveSince) reasons.add('inactive');
    const reminded = input.reminders.find(({ userId }) => userId === member.userId)?.createdAt;
    return {
      userId: member.userId,
      displayName: member.displayName,
      lastStudiedAt: at?.toISOString() ?? null,
      cells,
      openCount,
      reasons: [...reasons],
      lastRemindedAt: reminded?.toISOString() ?? null,
    };
  });
  return {
    assignments: input.assignments.map(({ id, setTitle, dueAt }) => ({
      id,
      setTitle,
      dueAt: dueAt?.toISOString() ?? null,
    })),
    students: students.sort(
      (a, b) =>
        Number(b.reasons.length > 0) - Number(a.reasons.length > 0) ||
        a.displayName.localeCompare(b.displayName, 'vi'),
    ),
  };
}

@Injectable()
export class ClassProgressService {
  constructor(
    private readonly progress: ClassProgressRepository,
    private readonly notifications: NotificationsService,
    private readonly usage: UsageService,
  ) {}

  async get(classId: string, now = new Date()) {
    return ok(buildClassProgress(await this.progress.findProgressData(classId, now), now));
  }

  /**
   * Gửi lời nhắc cho học sinh trong lớp: bỏ qua người không ở trong lớp, người vừa được nhắc trong
   * `reminderCooldownHours` giờ và người không còn bài nào trong các cột.
   */
  async remind(classId: string, userIds: readonly string[], senderId: string, now = new Date()) {
    const data = await this.progress.findProgressData(classId, now);
    const { students } = buildClassProgress(data, now);
    const cooldownSince = now.getTime() - CLASS_PROGRESS_RULES.reminderCooldownHours * HOUR_MS;
    const wanted = new Set(userIds);
    const targets = students.filter(
      ({ userId, openCount, lastRemindedAt }) =>
        wanted.has(userId) &&
        openCount > 0 &&
        (!lastRemindedAt || Date.parse(lastRemindedAt) < cooldownSince),
    );
    if (targets.length) {
      await this.notifications.notifyEach(
        targets.map(({ userId, openCount }) => ({
          userId,
          type: 'TEACHER_REMINDER' as const,
          data: {
            classId,
            className: data.className,
            teacherName: data.teacherName,
            count: openCount,
          },
          href: '/classes',
        })),
      );
    }
    if (targets.length) await this.usage.record(senderId, 'SEND_REMINDER');
    const result: RemindersResult = { sent: targets.length, skipped: wanted.size - targets.length };
    return ok(result);
  }
}
