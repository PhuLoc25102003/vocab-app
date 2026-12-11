import { Injectable } from '@nestjs/common';
import { CLASS_PROGRESS_RULES } from '@vocab/shared';
import { BaseRepository } from '../../common/base/base.repository';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';

/** Nhắc cũ hơn khoảng này không cần để biết "đã nhắc gần đây". */
const REMINDER_LOOKBACK_MS = 30 * 86_400_000;

@Injectable()
export class ClassProgressRepository extends BaseRepository {
  constructor(prisma: PrismaService) {
    super(prisma);
  }

  /**
   * Dữ liệu bảng tiến độ lớp (issue #496): học sinh còn trong lớp, các bài gần nhất (bộ chưa xoá),
   * bài nộp, chế độ đã xong qua bài, lần học gần nhất và lần được giáo viên nhắc gần nhất.
   */
  async findProgressData(classId: string, now: Date) {
    const [klass, members, allAssignments] = await Promise.all([
      this.prisma.class.findUnique({
        where: { id: classId },
        select: { name: true, teacher: { select: { displayName: true } } },
      }),
      this.prisma.classMember.findMany({
        where: { classId, user: { deletedAt: null } },
        select: { userId: true, joinedAt: true, user: { select: { displayName: true } } },
      }),
      this.prisma.assignment.findMany({
        where: { classId, set: { deletedAt: null } },
        select: { id: true, dueAt: true, createdAt: true, set: { select: { title: true } } },
      }),
    ]);
    // Bài gần nhất theo hạn, bài không hạn theo ngày giao; cột xếp cũ trước.
    const assignments = allAssignments
      .sort((a, b) => (b.dueAt ?? b.createdAt).getTime() - (a.dueAt ?? a.createdAt).getTime())
      .slice(0, CLASS_PROGRESS_RULES.columns)
      .reverse();
    const userIds = members.map(({ userId }) => userId);
    const assignmentIds = assignments.map(({ id }) => id);
    const hasWork = userIds.length > 0 && assignmentIds.length > 0;
    const [submissions, sessions, lastStudied, reminders] = await Promise.all([
      hasWork
        ? this.prisma.assignmentSubmission.findMany({
            where: { assignmentId: { in: assignmentIds }, userId: { in: userIds } },
            select: { assignmentId: true, userId: true, late: true, score: true },
          })
        : [],
      hasWork
        ? this.prisma.studySession.findMany({
            where: {
              assignmentId: { in: assignmentIds },
              userId: { in: userIds },
              finishedAt: { not: null },
            },
            select: { assignmentId: true, userId: true, mode: true },
          })
        : [],
      userIds.length
        ? this.prisma.studySession.groupBy({
            by: ['userId'],
            where: { userId: { in: userIds } },
            _max: { startedAt: true },
          })
        : [],
      userIds.length
        ? this.prisma.notification.findMany({
            where: {
              type: 'TEACHER_REMINDER',
              userId: { in: userIds },
              createdAt: { gte: new Date(now.getTime() - REMINDER_LOOKBACK_MS) },
              data: { path: ['classId'], equals: classId },
            },
            orderBy: { createdAt: 'desc' },
            select: { userId: true, createdAt: true },
          })
        : [],
    ]);
    return {
      className: klass?.name ?? '',
      teacherName: klass?.teacher.displayName ?? '',
      members: members.map(({ userId, joinedAt, user }) => ({
        userId,
        joinedAt,
        displayName: user.displayName,
      })),
      assignments: assignments.map(({ id, dueAt, set }) => ({ id, dueAt, setTitle: set.title })),
      submissions,
      sessions: sessions.flatMap(({ assignmentId, ...row }) =>
        assignmentId ? [{ assignmentId, ...row }] : [],
      ),
      lastStudied: lastStudied.map(({ userId, _max }) => ({ userId, at: _max.startedAt })),
      reminders,
    };
  }
}
