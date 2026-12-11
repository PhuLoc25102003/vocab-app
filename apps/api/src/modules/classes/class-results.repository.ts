import { Injectable } from '@nestjs/common';
import type { StudyMode } from '@vocab/shared';
import { BaseRepository } from '../../common/base/base.repository';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';

/** Phần của bài giao cần để tính kết quả. */
export interface AssignmentTarget {
  id: string;
  setId: string;
  mode: StudyMode;
  dueAt: Date | null;
  createdAt: Date;
}

const HARD_CARD_LIMIT = 5;

@Injectable()
export class ClassResultsRepository extends BaseRepository {
  constructor(prisma: PrismaService) {
    super(prisma);
  }

  /** Bài giao phải thuộc lớp và bộ từ chưa bị xoá. */
  findAssignment(classId: string, id: string): Promise<AssignmentTarget | null> {
    return this.prisma.assignment.findFirst({
      where: { id, classId, set: { deletedAt: null } },
      select: { id: true, setId: true, mode: true, dueAt: true, createdAt: true },
    });
  }

  /** Chế độ của bài, bài nộp và phiên gắn bài của các học sinh (việc 5.17). */
  async findSubmissionData(assignmentId: string, userIds: string[]) {
    const [assignment, submissions, sessions] = await Promise.all([
      this.prisma.assignment.findUniqueOrThrow({
        where: { id: assignmentId },
        select: { mode: true, modes: true },
      }),
      this.prisma.assignmentSubmission.findMany({
        where: { assignmentId, userId: { in: userIds } },
        select: { userId: true, submittedAt: true, score: true, late: true },
      }),
      this.prisma.studySession.findMany({
        where: { assignmentId, userId: { in: userIds }, finishedAt: { not: null } },
        select: { userId: true, mode: true, correct: true, total: true },
      }),
    ]);
    return {
      modes: assignment.modes.length ? assignment.modes : [assignment.mode],
      submissions,
      sessions,
    };
  }

  /** Ngày vào lớp của học sinh, `null` khi em không ở trong lớp. */
  async findMember(classId: string, userId: string) {
    const row = await this.prisma.classMember.findUnique({
      where: { classId_userId: { classId, userId } },
      select: { joinedAt: true },
    });
    return row?.joinedAt ?? null;
  }

  /**
   * Học sinh hiện còn trong lớp (tài khoản chưa xoá), ai vào trước đứng trước. Học sinh đã rời
   * lớp không còn ở đây.
   */
  async findMembers(classId: string) {
    const rows = await this.prisma.classMember.findMany({
      where: { classId, user: { deletedAt: null } },
      select: { userId: true, joinedAt: true, user: { select: { displayName: true } } },
      orderBy: [{ joinedAt: 'asc' }, { userId: 'asc' }],
    });
    return rows.map(({ userId, joinedAt, user }) => ({
      userId,
      joinedAt,
      displayName: user.displayName,
    }));
  }

  /** Bài nộp và chế độ đã học xong qua bài của một học sinh ở các bài giao. */
  async findMemberWork(userId: string, assignmentIds: string[]) {
    if (!assignmentIds.length) return { submissions: [], sessions: [] };
    const [submissions, sessions] = await Promise.all([
      this.prisma.assignmentSubmission.findMany({
        where: { userId, assignmentId: { in: assignmentIds } },
        select: { assignmentId: true, submittedAt: true, score: true, late: true },
      }),
      this.prisma.studySession.findMany({
        where: { userId, assignmentId: { in: assignmentIds }, finishedAt: { not: null } },
        select: { assignmentId: true, mode: true },
      }),
    ]);
    return { submissions, sessions };
  }

  /**
   * Dữ liệu hồ sơ một học sinh (issue #496): thẻ của các bộ đã giao cho lớp kèm tiến độ của em,
   * câu trả lời từ `since`, lần học gần nhất và bài nộp có điểm gần nhất.
   */
  async findInsightData(classId: string, userId: string, since: Date, scoreLimit: number) {
    const cards = await this.prisma.card.findMany({
      where: { set: { deletedAt: null, assignments: { some: { classId } } } },
      select: {
        id: true,
        term: true,
        definition: true,
        progress: {
          where: { userId },
          select: { interval: true, lapses: true, lastResult: true },
        },
      },
    });
    const [attempts, lastSession, submissions] = await Promise.all([
      this.prisma.attempt.findMany({
        where: { createdAt: { gte: since }, session: { userId } },
        select: { createdAt: true, timeMs: true },
      }),
      this.prisma.studySession.findFirst({
        where: { userId },
        orderBy: { startedAt: 'desc' },
        select: { startedAt: true },
      }),
      this.prisma.assignmentSubmission.findMany({
        where: {
          userId,
          score: { not: null },
          assignment: { classId, set: { deletedAt: null } },
        },
        orderBy: { submittedAt: 'desc' },
        take: scoreLimit,
        select: {
          assignmentId: true,
          submittedAt: true,
          score: true,
          late: true,
          assignment: { select: { set: { select: { title: true } } } },
        },
      }),
    ]);
    return { cards, attempts, lastStudiedAt: lastSession?.startedAt ?? null, submissions };
  }

  /** Thẻ học sinh hiện trong lớp trả lời sai nhiều nhất ở các phiên làm bài giao, mọi chế độ. */
  /** Câu Đặt câu của học sinh trong lớp cho bài giao, mới nhất trước. */
  findSentences(classId: string, { id }: AssignmentTarget, take: number) {
    return this.prisma.attempt.findMany({
      where: {
        session: {
          assignmentId: id,
          mode: 'SENTENCE',
          user: { classMembers: { some: { classId } } },
        },
      },
      orderBy: { createdAt: 'desc' },
      take,
      select: {
        answer: true,
        isCorrect: true,
        feedback: true,
        createdAt: true,
        card: { select: { term: true } },
        session: { select: { user: { select: { id: true, displayName: true } } } },
      },
    });
  }

  async findHardCards(classId: string, { id }: AssignmentTarget) {
    const grouped = await this.prisma.attempt.groupBy({
      by: ['cardId', 'isCorrect'],
      where: {
        session: { assignmentId: id, user: { classMembers: { some: { classId } } } },
      },
      _count: { _all: true },
    });
    const counts = new Map<string, { wrongCount: number; attemptCount: number }>();
    for (const { cardId, isCorrect, _count } of grouped) {
      const entry = counts.get(cardId) ?? { wrongCount: 0, attemptCount: 0 };
      entry.attemptCount += _count._all;
      if (!isCorrect) entry.wrongCount += _count._all;
      counts.set(cardId, entry);
    }
    const top = [...counts.entries()]
      .filter(([, { wrongCount }]) => wrongCount > 0)
      .sort(([idA, a], [idB, b]) => b.wrongCount - a.wrongCount || idA.localeCompare(idB))
      .slice(0, HARD_CARD_LIMIT);
    if (!top.length) return [];
    const cards = await this.prisma.card.findMany({
      where: { id: { in: top.map(([cardId]) => cardId) } },
      select: { id: true, term: true, definition: true },
    });
    const byId = new Map(cards.map((card) => [card.id, card]));
    return top.flatMap(([cardId, count]) => {
      const card = byId.get(cardId);
      return card ? [{ cardId, term: card.term, definition: card.definition, ...count }] : [];
    });
  }
}
