import { Injectable } from '@nestjs/common';
import type { Pagination, QuizGradedAnswer, QuizQuestion, QuizSkill } from '@vocab/shared';
import { BaseRepository } from '../../common/base/base.repository';
import { toSkipTake } from '../../common/base/pagination';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';

export interface NewQuizRoom {
  teacherId: string;
  title: string;
  termLang: string;
  defLang: string;
  skills: QuizSkill[];
  questions: QuizQuestion[];
  timeLimitMinutes: number | null;
  showAnswers: boolean;
  closesAt: Date;
}

const ACTIVE_TEACHER = { deletedAt: null, lockedAt: null };

@Injectable()
export class QuizRepository extends BaseRepository {
  constructor(prisma: PrismaService) {
    super(prisma);
  }

  /** Bộ của chính giáo viên (kể cả riêng tư) hoặc bộ công khai không bị ẩn. */
  findUsableSet(id: string, teacherId: string) {
    return this.prisma.studySet.findFirst({
      where: {
        id,
        deletedAt: null,
        OR: [{ ownerId: teacherId }, { visibility: 'PUBLIC', hiddenAt: null }],
      },
      select: {
        termLang: true,
        defLang: true,
        cards: {
          orderBy: { position: 'asc' },
          select: { id: true, term: true, definition: true, example: true, imageUrl: true },
        },
      },
    });
  }

  create({ questions, ...room }: NewQuizRoom, code: string) {
    return this.prisma.quizRoom.create({
      data: {
        ...room,
        code,
        questions: questions.map((question) => ({ ...question })),
        questionCount: questions.length,
      },
      select: { id: true },
    });
  }

  findById(id: string) {
    return this.prisma.quizRoom.findUnique({ where: { id } });
  }

  async findByTeacher(teacherId: string, query: Pagination) {
    const where = { teacherId };
    const [items, total] = await Promise.all([
      this.prisma.quizRoom.findMany({
        where,
        omit: { questions: true },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        ...toSkipTake(query),
      }),
      this.prisma.quizRoom.count({ where }),
    ]);
    return { items, total };
  }

  /** Số em đã vào, đã nộp và số câu đúng trung bình của từng phòng. */
  async countEntries(roomIds: string[]) {
    const where = { roomId: { in: roomIds } };
    const [joined, submitted] = await Promise.all([
      this.prisma.quizEntry.groupBy({ by: ['roomId'], where, _count: { _all: true } }),
      this.prisma.quizEntry.groupBy({
        by: ['roomId'],
        where: { ...where, submittedAt: { not: null } },
        _count: { _all: true },
        _avg: { correct: true },
      }),
    ]);
    return new Map(
      joined.map(({ roomId, _count }) => {
        const done = submitted.find((item) => item.roomId === roomId);
        return [
          roomId,
          {
            entryCount: _count._all,
            submittedCount: done?._count._all ?? 0,
            averageCorrect: done?._avg.correct ?? null,
          },
        ];
      }),
    );
  }

  async setClosesAt(id: string, closesAt: Date): Promise<void> {
    await this.prisma.quizRoom.updateMany({ where: { id }, data: { closesAt } });
  }

  async delete(id: string): Promise<void> {
    await this.prisma.quizRoom.deleteMany({ where: { id } });
  }

  async findEntries(roomId: string, query: Pagination) {
    const where = { roomId };
    const [items, total] = await Promise.all([
      this.prisma.quizEntry.findMany({
        where,
        omit: { tokenHash: true, nameKey: true, userId: true },
        orderBy: [{ startedAt: 'asc' }, { id: 'asc' }],
        ...toSkipTake(query),
      }),
      this.prisma.quizEntry.count({ where }),
    ]);
    return { items, total };
  }

  async deleteEntry(roomId: string, id: string): Promise<boolean> {
    const { count } = await this.prisma.quizEntry.deleteMany({ where: { id, roomId } });
    return count > 0;
  }

  findByCode(code: string) {
    return this.prisma.quizRoom.findFirst({
      where: { code, teacher: ACTIVE_TEACHER },
      include: {
        teacher: { select: { displayName: true } },
        _count: { select: { entries: true } },
      },
    });
  }

  createEntry(data: {
    roomId: string;
    userId: string | null;
    name: string;
    nameKey: string;
    tokenHash: string;
  }) {
    return this.prisma.quizEntry.create({ data, select: { id: true } });
  }

  findEntryByToken(id: string, tokenHash: string) {
    return this.prisma.quizEntry.findFirst({
      where: { id, tokenHash },
      include: { room: { select: { questions: true, showAnswers: true, closesAt: true } } },
    });
  }

  async findSubmittedByUser(userId: string, query: Pagination) {
    const where = { userId, submittedAt: { not: null } };
    const [items, total] = await Promise.all([
      this.prisma.quizEntry.findMany({
        where,
        select: {
          id: true,
          correct: true,
          submittedAt: true,
          room: {
            select: {
              title: true,
              questionCount: true,
              teacher: { select: { displayName: true } },
            },
          },
        },
        orderBy: [{ submittedAt: 'desc' }, { id: 'desc' }],
        ...toSkipTake(query),
      }),
      this.prisma.quizEntry.count({ where }),
    ]);
    return { items, total };
  }

  findSubmittedEntry(id: string) {
    return this.prisma.quizEntry.findFirst({
      where: { id, submittedAt: { not: null } },
      include: { room: { include: { teacher: { select: { displayName: true } } } } },
    });
  }

  /** `false` khi bài đã nộp trước đó, ví dụ bấm nộp hai lần. */
  async submitEntry(id: string, correct: number, answers: QuizGradedAnswer[], submittedAt: Date) {
    const { count } = await this.prisma.quizEntry.updateMany({
      where: { id, submittedAt: null },
      data: { correct, answers: answers.map((answer) => ({ ...answer })), submittedAt },
    });
    return count > 0;
  }
}
