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

export type SentenceProblem =
  | 'empty'
  | 'tooShort'
  | 'tooLong'
  | 'missingWord'
  | 'copiedExample'
  | 'repeated'
  | 'gibberish'
  | 'duplicate';

/** Số từ khác nhau tối thiểu, không tính từ cần dùng, để chặn câu lặp kiểu "apple ok ok ok". */
const MIN_DISTINCT_OTHER = 3;
const KEYBOARD_ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
const VOWELS = /[aeiouy]/;

const LETTERS = /[\p{L}\p{N}']+/gu;
const words = (text: string) => text.toLocaleLowerCase().match(LETTERS) ?? [];
/** Từ thật để đếm độ dài câu: bỏ token chỉ có số. */
const realWords = (text: string) => words(text).filter((word) => !/^\p{N}+$/u.test(word));
const LATIN = /^[\p{Script=Latin}']+$/u;
const plain = (word: string) => word.normalize('NFD').replace(/\p{M}/gu, '');

/** Token gõ bừa: không có nguyên âm, một chữ lặp 3 lần liền, quá dài, hoặc dãy phím liền nhau. */
export function isJunkWord(word: string): boolean {
  const base = plain(word.toLocaleLowerCase()).replace(/'/g, '');
  if (!LATIN.test(base) || base.length < 2) return false;
  if (base.length > 20 || /(.)\1\1/.test(base)) return true;
  if (base.length >= 4 && !VOWELS.test(base)) return true;
  return base.length >= 4 && KEYBOARD_ROWS.some((row) => row.includes(base));
}

/** So câu không phân biệt hoa thường, dấu câu, khoảng trắng: dùng để bắt câu trùng. */
export function sentenceKey(text: string): string {
  return words(text).join(' ');
}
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
  const tokens = realWords(text);
  if (unspaced ? text.length < SENTENCE_RULES.minWords : tokens.length < SENTENCE_RULES.minWords) {
    return 'tooShort';
  }
  if (!usesTerm(term, text)) return 'missingWord';
  if (!unspaced) {
    const stems = words(term.replace(/\([^)]*\)/g, ' ')).map(wordStem);
    const others = tokens.filter((word) => !stems.some((stem) => word.startsWith(stem)));
    if (new Set(others).size < MIN_DISTINCT_OTHER) return 'repeated';
    const junk = others.filter(isJunkWord).length;
    if (junk >= 2 || junk * 3 >= others.length) return 'gibberish';
  }
  if (example && sentenceKey(example) === sentenceKey(text)) return 'copiedExample';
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
