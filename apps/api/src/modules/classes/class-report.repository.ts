import { Injectable } from '@nestjs/common';
import {
  CLASS_REPORT_MAX_ASSIGNMENTS,
  MASTERED_INTERVAL_DAYS,
  STUDY_DAY_OFFSET_HOURS,
} from '@vocab/shared';
import { BaseRepository } from '../../common/base/base.repository';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';

const MINUTE_MS = 60_000;

@Injectable()
export class ClassReportRepository extends BaseRepository {
  constructor(prisma: PrismaService) {
    super(prisma);
  }

  /**
   * Dữ liệu báo cáo lớp (issue #501) từ `since`: học sinh còn trong lớp, các bài có hạn (bài không
   * hạn thì ngày giao) từ `since`, bài nộp, chế độ đã xong, câu trả lời gom theo ngày học, từ đã
   * thuộc trong các bộ đã giao. Câu trả lời gom bằng SQL để lớp đông vẫn nhẹ.
   */
  async findReportData(classId: string, since: Date) {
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
        where: {
          classId,
          set: { deletedAt: null },
          OR: [{ dueAt: { gte: since } }, { dueAt: null, createdAt: { gte: since } }],
        },
        select: { id: true, dueAt: true, createdAt: true, set: { select: { title: true } } },
      }),
    ]);
    const assignments = allAssignments
      .sort((a, b) => (a.dueAt ?? a.createdAt).getTime() - (b.dueAt ?? b.createdAt).getTime())
      .slice(-CLASS_REPORT_MAX_ASSIGNMENTS);
    const userIds = members.map(({ userId }) => userId);
    const assignmentIds = assignments.map(({ id }) => id);
    const hasWork = userIds.length > 0 && assignmentIds.length > 0;
    const [submissions, sessions, lastStudied, dayRows, mastered, wordTotal] = await Promise.all([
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
        ? this.prisma.$queryRaw<{ userId: string; day: string; answers: number; ms: number }[]>`
            SELECT s."userId",
              to_char(s."startedAt" + make_interval(hours => ${STUDY_DAY_OFFSET_HOURS}::int), 'YYYY-MM-DD') AS day,
              sum(greatest(coalesce(x.answers, 0), s.total, 1))::int AS answers,
              coalesce(sum(x.ms), 0)::float8 AS ms
            FROM "StudySession" s
            JOIN "ClassMember" m ON m."userId" = s."userId" AND m."classId" = ${classId}
            LEFT JOIN (
              SELECT a."sessionId", count(*)::int AS answers,
                sum(least(greatest(a."timeMs", 0), ${MINUTE_MS}::int)) AS ms
              FROM "Attempt" a GROUP BY a."sessionId"
            ) x ON x."sessionId" = s.id
            WHERE s."startedAt" >= ${since}
            GROUP BY 1, 2`
        : [],
      userIds.length
        ? this.prisma.cardProgress.groupBy({
            by: ['userId'],
            where: {
              userId: { in: userIds },
              interval: { gte: MASTERED_INTERVAL_DAYS },
              card: { set: { deletedAt: null, assignments: { some: { classId } } } },
            },
            _count: { _all: true },
          })
        : [],
      this.prisma.card.count({
        where: { set: { deletedAt: null, assignments: { some: { classId } } } },
      }),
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
      dayRows,
      mastered: mastered.map(({ userId, _count }) => ({ userId, count: _count._all })),
      wordTotal,
    };
  }
}
