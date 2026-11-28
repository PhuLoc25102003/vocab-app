import { applyReview, createSrsState, type SrsState } from './srs';
import { startOfStudyDay } from './stats';
import { scoreAnswers, wordXp, type XpKind } from './xp';

export interface ReplayAttempt {
  sessionId: string;
  cardId: string;
  isCorrect: boolean;
  kind: XpKind;
  timeMs: number;
  createdAt: Date;
}

export interface ReplayXpEvent {
  sessionId: string;
  amount: number;
  /** Thời điểm câu có XP cuối cùng của phiên trong ngày đó. */
  createdAt: Date;
}

/**
 * Chấm lại XP của một người học từ toàn bộ đáp án đã lưu, theo đúng luật đang chạy ở
 * `scoreAnswers`: dựng lại lịch ôn từng thẻ để biết thẻ đến hạn, chuỗi đúng theo phiên, XP mỗi từ
 * mỗi ngày và trần ngày. `otherXp` là XP không gắn với đáp án nào (phiên đã xoá) theo mốc đầu ngày
 * học, vẫn được tính vào trần. Đáp án trước `xpFrom` (lúc có hệ thống XP) chỉ dùng để dựng lịch ôn,
 * không có XP. Trả về một sự kiện XP cho mỗi phiên trong mỗi ngày học.
 */
export function replayXp(
  attempts: readonly ReplayAttempt[],
  otherXp: ReadonlyMap<number, number> = new Map(),
  xpFrom?: Date,
): ReplayXpEvent[] {
  const sorted = [...attempts].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  const srs = new Map<string, SrsState>();
  const combos = new Map<string, number>();
  const events = new Map<string, ReplayXpEvent>();
  let day = Number.NaN;
  let earned = 0;
  let paid = new Map<string, number>();

  for (const attempt of sorted) {
    const { sessionId, cardId, isCorrect, kind, timeMs, createdAt } = attempt;
    const dayStart = startOfStudyDay(createdAt).getTime();
    if (dayStart !== day) {
      day = dayStart;
      earned = otherXp.get(dayStart) ?? 0;
      paid = new Map();
    }
    const known = srs.get(cardId);
    if (xpFrom && createdAt < xpFrom) {
      srs.set(cardId, applyReview(known ?? createSrsState(createdAt), isCorrect, createdAt));
      continue;
    }
    const { xp, combo } = scoreAnswers(
      [
        {
          cardId,
          isCorrect,
          kind,
          timeMs,
          wasDue: !!known && known.reps > 0 && known.dueAt <= createdAt,
        },
      ],
      { comboBefore: combos.get(sessionId) ?? 0, earnedToday: earned, paidToday: paid },
    );
    combos.set(sessionId, combo);
    if (isCorrect) {
      paid.set(cardId, Math.max(paid.get(cardId) ?? 0, wordXp(kind, timeMs)));
    }
    srs.set(cardId, applyReview(known ?? createSrsState(createdAt), isCorrect, createdAt));
    if (xp > 0) {
      earned += xp;
      const key = `${dayStart}:${sessionId}`;
      const event = events.get(key);
      if (event) {
        event.amount += xp;
        event.createdAt = createdAt;
      } else {
        events.set(key, { sessionId, amount: xp, createdAt });
      }
    }
  }
  return [...events.values()];
}
