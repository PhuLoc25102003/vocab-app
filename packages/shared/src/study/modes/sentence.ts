import { registerMode } from '../registry';
import {
  optionalPhonetic,
  type GradeResult,
  type Question,
  type StudyCard,
  type StudyModeStrategy,
  type StudyOptions,
  type UserAnswer,
} from '../types';

/** Giới hạn của chế độ Đặt câu (issue #501). */
export const SENTENCE_RULES = {
  /** Số từ mỗi vòng, cũng là số câu tối đa AI chấm trong một lần gọi. */
  roundSize: 5,
  minWords: 4,
  maxLength: 200,
} as const;
export const SENTENCE_ROUND_SIZE = SENTENCE_RULES.roundSize;

export type SentenceProblem = 'empty' | 'tooShort' | 'tooLong' | 'missingWord' | 'copiedExample';

const LETTERS = /[\p{L}\p{N}']+/gu;
const words = (text: string) => text.toLocaleLowerCase().match(LETTERS) ?? [];
/** Ngôn ngữ viết liền (Trung, Nhật, Hàn, Thái) không tách được từ bằng dấu cách. */
const UNSPACED =
  /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Script=Thai}]/u;

/** Gốc từ để chấp nhận dạng biến đổi: bỏ `e` cuối, từ dài cắt thêm 2–3 chữ cuối. */
export function wordStem(word: string): string {
  let stem = word.toLocaleLowerCase();
  if (stem.length >= 4 && stem.endsWith('e')) stem = stem.slice(0, -1);
  if (stem.length >= 8) return stem.slice(0, -3);
  if (stem.length >= 5) return stem.slice(0, -2);
  return stem;
}

/** Câu có dùng từ (hoặc dạng biến đổi của từ) không. Cụm từ thì mọi từ trong cụm đều phải có. */
export function usesTerm(term: string, sentence: string): boolean {
  const cleanTerm = term.replace(/\([^)]*\)/g, ' ').trim();
  if (UNSPACED.test(cleanTerm)) return sentence.includes(cleanTerm);
  const parts = words(cleanTerm);
  if (parts.length === 0) return false;
  const present = words(sentence);
  return parts.every((part) => {
    const stem = wordStem(part);
    return present.some((word) => word === part || word.startsWith(stem));
  });
}

/**
 * Lọc bằng code trước khi gọi AI, câu không qua thì báo ngay và không tốn lượt: phải có từ cần
 * dùng, đủ `minWords` từ, không quá `maxLength` ký tự, không chép lại câu ví dụ của thẻ.
 */
export function checkSentence(
  term: string,
  sentence: string,
  example?: string | null,
): SentenceProblem | null {
  const text = sentence.trim();
  if (!text) return 'empty';
  if (text.length > SENTENCE_RULES.maxLength) return 'tooLong';
  const unspaced = UNSPACED.test(text);
  if (
    unspaced ? text.length < SENTENCE_RULES.minWords : words(text).length < SENTENCE_RULES.minWords
  ) {
    return 'tooShort';
  }
  if (!usesTerm(term, text)) return 'missingWord';
  if (example && words(example).join(' ') === words(text).join(' ')) return 'copiedExample';
  return null;
}

/**
 * Đặt câu: hiện từ và nghĩa, người học tự viết một câu có dùng từ. AI chấm ở API theo lô; hàm
 * `grade` ở đây chỉ là bước lọc bằng code (dùng khi không có AI hoặc hết lượt).
 */
export class SentenceMode implements StudyModeStrategy {
  readonly mode = 'SENTENCE' as const;

  buildQuestions(cards: StudyCard[], { limit }: StudyOptions): Question[] {
    return cards
      .slice(0, limit ?? cards.length)
      .map(({ id, term, definition, phonetic, imageUrl }) => ({
        id,
        cardId: id,
        mode: this.mode,
        prompt: term,
        expected: term,
        hint: definition,
        ...optionalPhonetic(phonetic),
        ...(imageUrl ? { imageUrl } : {}),
      }));
  }

  grade(question: Question, answer: UserAnswer): GradeResult {
    return {
      isCorrect: checkSentence(question.expected, answer.value) === null,
      expected: question.expected,
    };
  }
}

registerMode(new SentenceMode());
