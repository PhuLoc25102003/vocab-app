import { z } from 'zod';

/** Phải khớp enum `StudyMode` trong `apps/api/prisma/schema.prisma`. */
export const studyModeSchema = z.enum([
  'FLASHCARD',
  'LEARN',
  'WRITE',
  'DICTATION',
  'CLOZE',
  'MCQ',
  'MATCH',
  'TEST',
  'SPEAK',
  'WORD_RAIN',
  'SENTENCE',
]);
export type StudyMode = z.infer<typeof studyModeSchema>;

/** Thứ tự lộ trình chuẩn từ dễ đến khó (trái qua phải, trên xuống dưới). */
export const STUDY_MODE_ORDER: readonly StudyMode[] = [
  'FLASHCARD',
  'MCQ',
  'MATCH',
  'LEARN',
  'WRITE',
  'DICTATION',
  'CLOZE',
  'SPEAK',
  'SENTENCE',
  'TEST',
  'WORD_RAIN',
];

/** Tên chế độ hiện cho người dùng, ví dụ khi giáo viên giao bài. */
export const STUDY_MODE_LABELS: Record<StudyMode, string> = {
  FLASHCARD: 'Flashcard',
  LEARN: 'Học kỹ',
  WRITE: 'Luyện viết',
  DICTATION: 'Nghe viết',
  CLOZE: 'Điền từ',
  MCQ: 'Trắc nghiệm',
  MATCH: 'Ghép cặp',
  TEST: 'Kiểm tra',
  SPEAK: 'Luyện nói',
  WORD_RAIN: 'Mưa từ',
  SENTENCE: 'Đặt câu',
};

export interface StudyCard {
  id: string;
  term: string;
  definition: string;
  /** Phiên âm của từ, chỉ đưa vào các chế độ phù hợp để không lộ đáp án. */
  phonetic?: string | null;
  /** Câu ví dụ, chế độ Điền từ cần có. */
  example?: string | null;
  /** Ảnh minh hoạ, chỉ chế độ không lộ đáp án mới đưa vào câu hỏi. */
  imageUrl?: string | null;
  /**
   * Mức nhớ của người học, chế độ Learn dùng để chọn dạng câu. Không có nghĩa là chưa biết,
   * như với khách hoặc khi API dựng lại câu hỏi để chấm.
   */
  level?: LearnLevel;
}

/** `new`: chưa học hoặc lần gần nhất sai. `known`: lần gần nhất trả lời đúng. */
export type LearnLevel = 'new' | 'known';

export interface StudyOptions {
  limit?: number;
  /** Nguồn ngẫu nhiên trong khoảng [0, 1), truyền vào để strategy vẫn là hàm thuần. */
  random?: () => number;
}

export interface Question {
  id: string;
  cardId: string;
  mode: StudyMode;
  prompt: string;
  expected: string;
  choices?: string[];
  /** Gợi ý hiện kèm câu hỏi, ví dụ nghĩa của từ trong chế độ Điền từ. */
  hint?: string;
  /** Ảnh minh hoạ nghĩa của thẻ, hiện cùng nghĩa. */
  imageUrl?: string;
  /** Phiên âm của từ, hiện kèm từ hoặc trong phần giải thích sau khi chấm. */
  phonetic?: string;
}

/** Trả về `{ phonetic }` khi thẻ có phiên âm khác rỗng để tránh lặp logic ở các strategy. */
export function optionalPhonetic(phonetic: string | null | undefined): { phonetic?: string } {
  const trimmed = phonetic?.trim();
  return trimmed ? { phonetic: trimmed } : {};
}

export interface UserAnswer {
  questionId: string;
  value: string;
  timeMs: number;
}

export interface GradeResult {
  isCorrect: boolean;
  expected: string;
}

export interface StudyModeStrategy {
  readonly mode: StudyMode;
  /** Người học tự chấm đáp án (không kiểm chứng được), XP tính theo `XP_RULES.perWord.selfGraded`. */
  readonly selfGraded?: boolean;
  buildQuestions(cards: StudyCard[], options: StudyOptions): Question[];
  grade(question: Question, answer: UserAnswer): GradeResult;
}
