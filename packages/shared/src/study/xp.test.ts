import { describe, expect, it } from 'vitest';
import {
  levelFromXp,
  replayXp,
  scoreAnswers,
  trailingCombo,
  XP_RULES,
  xpKindOf,
  type ReplayAttempt,
  type XpAnswer,
} from './index';

const { recall, recognition, selfGraded } = XP_RULES.perWord;
let nextCard = 0;
const right = (extra: Partial<XpAnswer> = {}): XpAnswer => ({
  cardId: `c${(nextCard += 1)}`,
  isCorrect: true,
  kind: 'recall',
  wasDue: false,
  ...extra,
});
const wrong = (cardId = 'w'): XpAnswer => ({
  cardId,
  isCorrect: false,
  kind: 'recall',
  wasDue: false,
});
const fresh = { comboBefore: 0, earnedToday: 0, paidToday: new Map<string, number>() };

describe('scoreAnswers', () => {
  it('cộng XP theo độ khó và thưởng thêm khi thẻ đến hạn', () => {
    const answers = [right(), right({ kind: 'recognition', wasDue: true }), wrong()];
    expect(scoreAnswers(answers, fresh)).toEqual({
      xp: recall + recognition + XP_RULES.dueBonus,
      combo: 0,
    });
  });

  it('thưởng chuỗi 5 câu đúng liên tiếp, kể cả nối từ lô trước', () => {
    expect(scoreAnswers([right(), right()], { ...fresh, comboBefore: 3 })).toEqual({
      xp: 2 * recall + XP_RULES.comboBonus,
      combo: 5,
    });
  });

  it('câu sai làm đứt chuỗi', () => {
    const answers = [right(), right(), right(), right(), wrong(), right()];
    expect(scoreAnswers(answers, fresh)).toEqual({ xp: 5 * recall, combo: 1 });
  });

  it('mỗi từ chỉ được XP một lần mỗi ngày, kể cả khi trả lời sai rồi đúng lại', () => {
    const answers = [right({ cardId: 'a' }), wrong('a'), right({ cardId: 'a' })];
    expect(scoreAnswers(answers, fresh).xp).toBe(recall);
    const paidToday = new Map([['a', recall]]);
    expect(scoreAnswers([right({ cardId: 'a', wasDue: true })], { ...fresh, paidToday }).xp).toBe(
      0,
    );
  });

  it('học lại bằng chế độ khó hơn chỉ được phần chênh lệch, dễ hơn thì 0', () => {
    const paidToday = new Map([['a', recognition]]);
    expect(scoreAnswers([right({ cardId: 'a' })], { ...fresh, paidToday }).xp).toBe(
      recall - recognition,
    );
    const done = new Map([['a', recall]]);
    expect(
      scoreAnswers([right({ cardId: 'a', kind: 'recognition' })], { ...fresh, paidToday: done }).xp,
    ).toBe(0);
  });

  it('câu lặp lại không có XP nên không mang thưởng chuỗi', () => {
    const paidToday = new Map(['a', 'b', 'c', 'd', 'e'].map((id) => [id, recall]));
    const answers = ['a', 'b', 'c', 'd', 'e'].map((cardId) => right({ cardId }));
    expect(scoreAnswers(answers, { ...fresh, paidToday })).toEqual({ xp: 0, combo: 5 });
  });

  it('câu tự chấm chỉ được ít XP, không thưởng, quá nhanh thì không có', () => {
    const self = (timeMs: number) => right({ kind: 'selfGraded', wasDue: true, timeMs });
    const answers = Array.from({ length: 5 }, () => self(XP_RULES.selfGradedMinMs));
    expect(scoreAnswers(answers, fresh).xp).toBe(5 * selfGraded);
    expect(scoreAnswers([self(XP_RULES.selfGradedMinMs - 1)], fresh).xp).toBe(0);
  });

  it('không vượt trần ngày', () => {
    expect(scoreAnswers([right(), right()], { ...fresh, earnedToday: 495 }).xp).toBe(5);
    expect(scoreAnswers([right()], { ...fresh, earnedToday: 600 }).xp).toBe(0);
  });
});

describe('xpKindOf', () => {
  const base = { cardId: 'c1', answer: 'apple', term: 'apple' };
  it('xếp độ khó theo chế độ', () => {
    expect(xpKindOf({ ...base, mode: 'WRITE' })).toBe('recall');
    expect(xpKindOf({ ...base, mode: 'MCQ' })).toBe('recognition');
    expect(xpKindOf({ ...base, mode: 'FLASHCARD' })).toBe('selfGraded');
  });
  it('Học kỹ: đáp án khớp từ là câu gõ, còn lại là câu chọn', () => {
    expect(xpKindOf({ ...base, mode: 'LEARN' })).toBe('recall');
    expect(xpKindOf({ ...base, mode: 'LEARN', answer: 'quả táo' })).toBe('recognition');
  });
});

describe('replayXp', () => {
  const at = (minutes: number) => new Date(Date.UTC(2026, 10, 1, 3, minutes));
  const attempt = (cardId: string, minutes: number, extra: Partial<ReplayAttempt> = {}) => ({
    sessionId: 's1',
    cardId,
    isCorrect: true,
    kind: 'recognition' as const,
    timeMs: 3000,
    createdAt: at(minutes),
    ...extra,
  });

  it('cày lại cùng bộ trong ngày không được thêm XP, gộp một sự kiện mỗi phiên', () => {
    const attempts = [
      attempt('a', 0),
      attempt('b', 1),
      attempt('a', 20, { sessionId: 's2' }),
      attempt('b', 21, { sessionId: 's2', kind: 'recall' }),
    ];
    expect(replayXp(attempts)).toEqual([
      { sessionId: 's1', amount: 2 * recognition, createdAt: at(1) },
      { sessionId: 's2', amount: recall - recognition, createdAt: at(21) },
    ]);
  });

  it('đáp án trước lúc có XP chỉ dựng lịch ôn, không có XP', () => {
    const attempts = [attempt('a', 0), attempt('b', 30)];
    expect(replayXp(attempts, new Map(), at(10))).toEqual([
      { sessionId: 's1', amount: recognition, createdAt: at(30) },
    ]);
  });

  it('XP không gắn đáp án vẫn tính vào trần ngày', () => {
    const dayStart = Date.UTC(2026, 9, 31, 17);
    const events = replayXp([attempt('a', 0)], new Map([[dayStart, XP_RULES.dailyCap]]));
    expect(events).toEqual([]);
  });
});

describe('levelFromXp', () => {
  it('tính cấp và XP trong cấp', () => {
    expect(levelFromXp(0)).toEqual({ level: 1, xpIntoLevel: 0, xpForNextLevel: 100 });
    expect(levelFromXp(99)).toEqual({ level: 1, xpIntoLevel: 99, xpForNextLevel: 100 });
    expect(levelFromXp(100)).toEqual({ level: 2, xpIntoLevel: 0, xpForNextLevel: 150 });
    expect(levelFromXp(260)).toEqual({ level: 3, xpIntoLevel: 10, xpForNextLevel: 200 });
  });
});

describe('trailingCombo', () => {
  it('đếm câu đúng liên tiếp ở cuối', () => {
    expect(trailingCombo([])).toBe(0);
    expect(trailingCombo([true, false, true, true])).toBe(2);
    expect(trailingCombo([true, true])).toBe(2);
  });
});
