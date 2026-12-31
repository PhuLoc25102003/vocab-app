import { gradeText } from './grading';
import { testQuestionKind } from './modes/test';
import type { StudyMode } from './types';

/**
 * Độ khó của một câu: `recall` là tự nhớ ra từ (gõ, nói từ), `recognition` là nhận ra đáp án có
 * sẵn (chọn, ghép, đọc to từ đang hiện), `selfGraded` là người học tự chấm (Xem thẻ).
 */
export type XpKind = 'recall' | 'recognition' | 'selfGraded';

/** Quy tắc XP dùng chung: server cộng XP theo các hằng số này, web hiển thị cùng con số. */
export const XP_RULES = {
  /** XP của một từ trả lời đúng, theo độ khó của câu. Mỗi từ chỉ được trả một lần mỗi ngày học. */
  perWord: { recall: 10, recognition: 5, selfGraded: 2 } satisfies Record<XpKind, number>,
  /** Thêm khi trả lời đúng một thẻ đã đến hạn ôn (không áp dụng cho tự chấm). */
  dueBonus: 5,
  /** Cứ đủ số câu đúng liên tiếp này trong một phiên thì được thưởng. */
  comboSize: 5,
  comboBonus: 5,
  /** Trần XP mỗi ngày học. */
  dailyCap: 500,
  /** Tự chấm nhanh hơn mức này (lật rồi bấm liền) thì không có XP. */
  selfGradedMinMs: 1500,
} as const;

/** Mục tiêu XP mỗi ngày, khoảng 5, 10, 20, 30 từ học bằng chế độ tự nhớ. */
export const DAILY_GOAL_OPTIONS = [50, 100, 200, 300] as const;
export type DailyGoalXp = (typeof DAILY_GOAL_OPTIONS)[number];
export const DEFAULT_DAILY_GOAL_XP: DailyGoalXp = 100;

const MODE_KIND: Partial<Record<StudyMode, XpKind>> = {
  FLASHCARD: 'selfGraded',
  MCQ: 'recognition',
  MATCH: 'recognition',
  SPEAK: 'recognition',
  WRITE: 'recall',
  DICTATION: 'recall',
  CLOZE: 'recall',
  WORD_RAIN: 'recall',
  SENTENCE: 'recall',
};

/**
 * Độ khó của một đáp án, chỉ dựa vào dữ liệu đã lưu trong `Attempt` để chấm lại XP cũ vẫn ra
 * cùng kết quả. Kiểm tra cố định dạng câu theo id thẻ; Học kỹ trộn hai dạng, đáp án khớp từ là
 * câu gõ từ, còn lại là câu chọn nghĩa.
 */
export function xpKindOf(attempt: {
  mode: StudyMode;
  cardId: string;
  answer: string;
  term: string;
}): XpKind {
  const fixed = MODE_KIND[attempt.mode];
  if (fixed) {
    return fixed;
  }
  if (attempt.mode === 'TEST') {
    return testQuestionKind(attempt.cardId) === 'write' ? 'recall' : 'recognition';
  }
  return gradeText(attempt.term, attempt.answer).isCorrect ? 'recall' : 'recognition';
}

/** XP gốc của một câu đúng, chưa tính thưởng. Tự chấm quá nhanh thì bằng 0. */
export function wordXp(kind: XpKind, timeMs?: number): number {
  if (kind === 'selfGraded' && (timeMs ?? Number.POSITIVE_INFINITY) < XP_RULES.selfGradedMinMs) {
    return 0;
  }
  return XP_RULES.perWord[kind];
}

export interface XpAnswer {
  cardId: string;
  isCorrect: boolean;
  kind: XpKind;
  /** Thẻ đã có lịch ôn và đã tới hạn khi trả lời. */
  wasDue: boolean;
  /** Thời gian trả lời, chỉ dùng để chặn tự chấm quá nhanh. */
  timeMs?: number;
}

export interface XpScore {
  /** XP được cộng sau khi áp trần ngày. */
  xp: number;
  /** Số câu đúng liên tiếp sau lô này, dùng cho lô kế tiếp. */
  combo: number;
}

export interface XpContext {
  /** Số câu đúng liên tiếp ở cuối các lô trước của cùng phiên. */
  comboBefore: number;
  /** XP đã nhận trong ngày học hiện tại. */
  earnedToday: number;
  /** XP gốc cao nhất từng trả cho mỗi thẻ trong ngày học hiện tại. Hàm không sửa map này. */
  paidToday: ReadonlyMap<string, number>;
}

/**
 * Tính XP cho một lô đáp án theo thứ tự trả lời. XP tính theo từ: mỗi thẻ chỉ được trả XP gốc
 * một lần mỗi ngày học. Học lại bằng chế độ khó hơn thì chỉ được phần chênh lệch, dễ hơn hoặc
 * bằng thì 0. Thưởng thẻ đến hạn và thưởng chuỗi chỉ đi kèm câu có XP, tự chấm không có thưởng.
 * Câu sai làm đứt chuỗi; chuỗi đếm mọi câu đúng để lô chia thế nào cũng ra cùng kết quả.
 */
export function scoreAnswers(
  answers: readonly XpAnswer[],
  { comboBefore, earnedToday, paidToday }: XpContext,
): XpScore {
  const paid = new Map(paidToday);
  let raw = 0;
  let combo = comboBefore;
  for (const answer of answers) {
    if (!answer.isCorrect) {
      combo = 0;
      continue;
    }
    combo += 1;
    const value = wordXp(answer.kind, answer.timeMs);
    const before = paid.get(answer.cardId) ?? 0;
    const gain = value - before;
    if (gain <= 0) {
      continue;
    }
    paid.set(answer.cardId, value);
    raw += gain;
    if (answer.kind !== 'selfGraded') {
      raw += answer.wasDue ? XP_RULES.dueBonus : 0;
      raw += combo % XP_RULES.comboSize === 0 ? XP_RULES.comboBonus : 0;
    }
  }
  const room = Math.max(0, XP_RULES.dailyCap - earnedToday);
  return { xp: Math.min(raw, room), combo };
}

/** XP cần để đi từ cấp `level` lên cấp kế tiếp: 100, 150, 200, ... */
export function xpForLevel(level: number): number {
  return 100 + (level - 1) * 50;
}

export interface LevelInfo {
  level: number;
  /** XP đã có trong cấp hiện tại. */
  xpIntoLevel: number;
  /** XP cần để lên cấp kế tiếp. */
  xpForNextLevel: number;
}

export function levelFromXp(totalXp: number): LevelInfo {
  let level = 1;
  let remaining = Math.max(0, Math.floor(totalXp));
  while (remaining >= xpForLevel(level)) {
    remaining -= xpForLevel(level);
    level += 1;
  }
  return { level, xpIntoLevel: remaining, xpForNextLevel: xpForLevel(level) };
}

/** Số câu đúng liên tiếp ở cuối danh sách đáp án (thứ tự cũ trước). */
export function trailingCombo(results: readonly boolean[]): number {
  let combo = 0;
  for (let index = results.length - 1; index >= 0 && results[index]; index -= 1) {
    combo += 1;
  }
  return combo;
}
