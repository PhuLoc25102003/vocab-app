import { Injectable } from '@nestjs/common';
import {
  applyReview,
  createSrsState,
  HARD_WORD_RULES,
  MASTERED_INTERVAL_DAYS,
  scoreAnswers,
  startOfStudyDay,
  trailingCombo,
  wordXp,
  xpKindOf,
  type Pagination,
  type StudyMode,
  type SrsState,
  type XpAnswer,
  type SentenceFeedback,
  type XpKind,
} from '@vocab/shared';
import { BaseRepository } from '../../common/base/base.repository';
import { toSkipTake } from '../../common/base/pagination';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';
import { visibleTo, type SetViewer } from '../sets/sets.repository';

const SESSION_SELECT = {
  id: true,
  setId: true,
  mode: true,
  startedAt: true,
  finishedAt: true,
  correct: true,
  total: true,
} as const;

/** Một lô có thể ghi tới 200 thẻ, lâu hơn mức mặc định 5 giây của transaction. */
const SAVE_ANSWERS_TIMEOUT_MS = 30_000;
/**
 * Số câu gần nhất đọc lại để biết chuỗi đúng liên tiếp đang dài bao nhiêu. Thưởng combo rơi vào
 * mỗi bội số của `comboSize`, nên phải đếm đủ cả chuỗi; chỉ đọc `comboSize` câu thì chuỗi 7 bị
 * đếm thành 5 và thưởng tới muộn.
 */
const COMBO_LOOKBACK = 100;

/** Từ hay sai nhiều nhất người xem còn xem được; đủ cho mọi bộ của một học sinh. */
const HARD_WORDS_SCAN_MAX = 2000;

const dueCardWhere = (userId: string, now: Date) => ({
  progress: { some: { userId, dueAt: { lte: now } } },
});

export interface GradedAnswer {
  cardId: string;
  answer: string;
  isCorrect: boolean;
  timeMs: number;
  /** Độ khó của câu, chỉ dùng để tính XP, không lưu vào `Attempt`. */
  xpKind: XpKind;
  /** Kết quả AI chấm câu, chỉ có ở chế độ Đặt câu. */
  feedback?: SentenceFeedback | null;
}

@Injectable()
export class StudyRepository extends BaseRepository {
  constructor(prisma: PrismaService) {
    super(prisma);
  }

  /** Trả `null` nếu bộ từ không tồn tại hoặc người xem không có quyền. */
  /** `dueAt` có giá trị thì chỉ lấy các thẻ đã đến hạn của người xem tại thời điểm đó. */
  findSet(setId: string, viewer: SetViewer, dueAt?: Date) {
    return this.prisma.studySet.findFirst({
      where: { id: setId, deletedAt: null, ...visibleTo(viewer) },
      select: {
        termLang: true,
        defLang: true,
        cards: {
          where: dueAt ? dueCardWhere(viewer.id, dueAt) : undefined,
          orderBy: { position: 'asc' },
          select: {
            id: true,
            term: true,
            definition: true,
            phonetic: true,
            example: true,
            imageUrl: true,
          },
        },
      },
    });
  }

  /** Tiến độ của người học với các thẻ, dùng để tính mức nhớ khi tạo câu hỏi. */
  findProgress(userId: string, cardIds: string[]) {
    return this.prisma.cardProgress.findMany({
      where: { userId, cardId: { in: cardIds } },
      select: { cardId: true, reps: true, lastResult: true },
    });
  }

  findDueSets(viewer: SetViewer, query: Pagination, now: Date) {
    const dueCard = dueCardWhere(viewer.id, now);
    const visibleSet = { deletedAt: null, ...visibleTo(viewer) };
    const where = { ...visibleSet, cards: { some: dueCard } };
    return Promise.all([
      this.prisma.studySet.findMany({
        where,
        ...toSkipTake(query),
        orderBy: { title: 'asc' },
        select: {
          id: true,
          title: true,
          _count: { select: { cards: { where: dueCard } } },
        },
      }),
      this.prisma.studySet.count({ where }),
      this.prisma.card.count({ where: { ...dueCard, set: visibleSet } }),
    ]);
  }

  /** Tiến độ của các từ hay sai (`isHardWord`), sai nhiều nhất trước. */
  findHardWords(viewer: SetViewer) {
    return this.prisma.cardProgress.findMany({
      where: {
        userId: viewer.id,
        OR: [
          { lastResult: false },
          {
            lapses: { gte: HARD_WORD_RULES.minLapses },
            interval: { lt: MASTERED_INTERVAL_DAYS },
          },
        ],
        card: { set: { deletedAt: null, ...visibleTo(viewer) } },
      },
      orderBy: [{ lapses: 'desc' }, { updatedAt: 'desc' }, { cardId: 'asc' }],
      take: HARD_WORDS_SCAN_MAX,
      select: {
        cardId: true,
        lapses: true,
        card: { select: { term: true, set: { select: { id: true, title: true } } } },
      },
    });
  }

  /** Lần đến hạn sớm nhất sau `now` của thẻ người xem còn xem được. */
  async findNextDue(viewer: SetViewer, now: Date): Promise<Date | null> {
    const next = await this.prisma.cardProgress.findFirst({
      where: {
        userId: viewer.id,
        dueAt: { gt: now },
        card: { set: { deletedAt: null, ...visibleTo(viewer) } },
      },
      orderBy: { dueAt: 'asc' },
      select: { dueAt: true },
    });
    return next?.dueAt ?? null;
  }

  createSession(
    userId: string,
    setId: string,
    mode: StudyMode,
    total: number,
    assignmentId?: string,
  ) {
    return this.prisma.studySession.create({
      data: { userId, setId, mode, total, assignmentId: assignmentId ?? null },
      select: SESSION_SELECT,
    });
  }

  /** Bài giao mà người này đang là thành viên lớp (lớp chưa lưu trữ). */
  findAssignmentForMember(id: string, userId: string) {
    return this.prisma.assignment.findFirst({
      where: { id, class: { archivedAt: null, members: { some: { userId } } } },
      select: { setId: true, mode: true, modes: true },
    });
  }

  /** Câu Đặt câu người học đã được AI chấm cho các thẻ này, để nộp lại câu cũ không tốn lượt. */
  findGradedSentences(userId: string, cardIds: string[]) {
    return this.prisma.attempt.findMany({
      where: {
        cardId: { in: cardIds },
        session: { userId, mode: 'SENTENCE' },
      },
      orderBy: { createdAt: 'desc' },
      take: 200,
      select: { cardId: true, answer: true, feedback: true },
    });
  }

  findSession(id: string) {
    return this.prisma.studySession.findUnique({ where: { id }, select: SESSION_SELECT });
  }

  findAttemptKeys(sessionId: string) {
    return this.prisma.attempt.findMany({
      where: { sessionId },
      select: { cardId: true, answer: true, timeMs: true },
    });
  }

  findAttempts(sessionId: string) {
    return this.prisma.attempt.findMany({
      where: { sessionId },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      select: { cardId: true, isCorrect: true },
    });
  }

  /** Lưu đáp án, cập nhật lịch ôn và cộng XP trong cùng một transaction. Trả về XP được cộng. */
  async saveAnswers(
    userId: string,
    sessionId: string,
    answers: GradedAnswer[],
    now: Date,
  ): Promise<number> {
    return this.prisma.$transaction(
      async (tx) => {
        const cardIds = [...new Set(answers.map(({ cardId }) => cardId))];
        const dayStart = startOfStudyDay(now);
        const [previous, earned, paidAttempts] = await Promise.all([
          tx.attempt.findMany({
            where: { sessionId },
            orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
            take: COMBO_LOOKBACK,
            select: { isCorrect: true },
          }),
          tx.xpEvent.aggregate({
            where: { userId, createdAt: { gte: dayStart } },
            _sum: { amount: true },
          }),
          // Câu đúng hôm nay của các thẻ trong lô, để mỗi từ chỉ được XP một lần mỗi ngày.
          tx.attempt.findMany({
            where: {
              cardId: { in: cardIds },
              isCorrect: true,
              createdAt: { gte: dayStart },
              session: { userId },
            },
            select: {
              cardId: true,
              answer: true,
              timeMs: true,
              session: { select: { mode: true } },
              card: { select: { term: true } },
            },
          }),
        ]);
        const paidToday = new Map<string, number>();
        for (const { cardId, answer, timeMs, session, card } of paidAttempts) {
          const kind = xpKindOf({ mode: session.mode, cardId, answer, term: card.term });
          paidToday.set(cardId, Math.max(paidToday.get(cardId) ?? 0, wordXp(kind, timeMs)));
        }

        await tx.attempt.createMany({
          // Lệch từng mili giây để giữ đúng thứ tự trả lời trong cùng một lô.
          data: answers.map(({ xpKind: _xpKind, feedback, ...answer }, index) => ({
            ...answer,
            ...(feedback ? { feedback } : {}),
            sessionId,
            createdAt: new Date(now.getTime() + index),
          })),
        });

        const saved = await tx.cardProgress.findMany({
          where: { userId, cardId: { in: cardIds } },
          select: {
            cardId: true,
            ease: true,
            interval: true,
            reps: true,
            lapses: true,
            dueAt: true,
            lastResult: true,
          },
        });
        const states = new Map<string, SrsState>(
          saved.map(({ cardId, ...state }) => [cardId, state]),
        );
        const xpAnswers: XpAnswer[] = [];
        for (const { cardId, isCorrect, timeMs, xpKind } of answers) {
          const known = states.get(cardId);
          xpAnswers.push({
            cardId,
            isCorrect,
            kind: xpKind,
            wasDue: known !== undefined && known.reps > 0 && known.dueAt <= now,
            timeMs,
          });
          states.set(cardId, applyReview(known ?? createSrsState(now), isCorrect, now));
        }

        for (const [cardId, state] of states) {
          await tx.cardProgress.upsert({
            where: { userId_cardId: { userId, cardId } },
            create: { userId, cardId, ...state },
            update: state,
          });
        }

        const { xp } = scoreAnswers(xpAnswers, {
          comboBefore: trailingCombo(previous.map(({ isCorrect }) => isCorrect).reverse()),
          earnedToday: earned._sum.amount ?? 0,
          paidToday,
        });
        if (xp > 0) {
          await tx.xpEvent.create({
            data: { userId, sessionId, amount: xp, source: 'ANSWERS', createdAt: now },
          });
        }
        return xp;
      },
      { timeout: SAVE_ANSWERS_TIMEOUT_MS },
    );
  }

  async sumSessionXp(sessionId: string): Promise<number> {
    const { _sum } = await this.prisma.xpEvent.aggregate({
      where: { sessionId },
      _sum: { amount: true },
    });
    return _sum.amount ?? 0;
  }

  /** Chỉ phiên chưa kết thúc mới được ghi điểm, gọi lại không đổi kết quả cũ. */
  async finishSession(id: string, correct: number, total: number, now: Date) {
    await this.prisma.studySession.updateMany({
      where: { id, finishedAt: null },
      data: { finishedAt: now, correct, total },
    });
    return this.findSession(id);
  }
}
