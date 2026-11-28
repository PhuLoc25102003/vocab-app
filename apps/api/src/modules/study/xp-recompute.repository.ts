import { Injectable } from '@nestjs/common';
import {
  replayXp,
  startOfStudyDay,
  xpKindOf,
  type ReplayAttempt,
  type ReplayXpEvent,
} from '@vocab/shared';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';

export interface UserXpRecompute {
  userId: string;
  before: number;
  after: number;
  events: ReplayXpEvent[];
}

/** Chấm lại XP cũ theo luật hiện tại. Chỉ lệnh `xp:recompute` dùng, API không gọi. */
@Injectable()
export class XpRecomputeRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findUserIds(): Promise<string[]> {
    const rows = await this.prisma.studySession.findMany({
      where: { attempts: { some: {} } },
      distinct: ['userId'],
      select: { userId: true },
    });
    return rows.map(({ userId }) => userId);
  }

  /** Lúc hệ thống XP bắt đầu: sự kiện XP đầu tiên trong database. */
  async findXpStart(): Promise<Date | null> {
    const first = await this.prisma.xpEvent.findFirst({
      orderBy: { createdAt: 'asc' },
      select: { createdAt: true },
    });
    return first?.createdAt ?? null;
  }

  /**
   * Dựng lại XP từ đáp án đã lưu. XP của phiên đã xoá không còn đáp án để chấm lại nên giữ
   * nguyên, nhưng vẫn tính vào trần của ngày đó.
   */
  async compute(userId: string, xpFrom?: Date): Promise<UserXpRecompute> {
    const [attempts, events] = await Promise.all([
      this.prisma.attempt.findMany({
        where: { session: { userId } },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        select: {
          sessionId: true,
          cardId: true,
          answer: true,
          isCorrect: true,
          timeMs: true,
          createdAt: true,
          session: { select: { mode: true } },
          card: { select: { term: true } },
        },
      }),
      this.prisma.xpEvent.findMany({
        where: { userId },
        select: { amount: true, sessionId: true, createdAt: true },
      }),
    ]);
    const otherXp = new Map<number, number>();
    for (const { amount, sessionId, createdAt } of events) {
      if (sessionId === null) {
        const day = startOfStudyDay(createdAt).getTime();
        otherXp.set(day, (otherXp.get(day) ?? 0) + amount);
      }
    }
    const replay = attempts.map(({ session, card, answer, ...attempt }): ReplayAttempt => ({
      ...attempt,
      kind: xpKindOf({ mode: session.mode, cardId: attempt.cardId, answer, term: card.term }),
    }));
    const kept = [...otherXp.values()].reduce((sum, amount) => sum + amount, 0);
    const next = replayXp(replay, otherXp, xpFrom);
    return {
      userId,
      before: events.reduce((sum, { amount }) => sum + amount, 0),
      after: kept + next.reduce((sum, { amount }) => sum + amount, 0),
      events: next,
    };
  }

  /** Thay XP gắn với phiên học của người dùng bằng kết quả chấm lại, trong một transaction. */
  async apply({ userId, events }: UserXpRecompute): Promise<void> {
    await this.prisma.$transaction([
      this.prisma.xpEvent.deleteMany({ where: { userId, sessionId: { not: null } } }),
      this.prisma.xpEvent.createMany({
        data: events.map((event) => ({ ...event, userId, source: 'ANSWERS' as const })),
      }),
    ]);
  }
}
