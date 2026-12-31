import { gradeSpokenText } from '../grading';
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

/**
 * Luyện nói: hiện từ và nghĩa, người học đọc to từ đó. Web gửi câu nhận dạng được,
 * bỏ qua thì gửi chuỗi rỗng và tính là sai.
 */
export class SpeakMode implements StudyModeStrategy {
  readonly mode = 'SPEAK' as const;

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
    return gradeSpokenText(question.expected, answer.value);
  }
}

registerMode(new SpeakMode());
