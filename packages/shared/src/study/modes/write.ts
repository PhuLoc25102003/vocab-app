import { gradeText } from '../grading';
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

export class WriteMode implements StudyModeStrategy {
  readonly mode = 'WRITE' as const;

  buildQuestions(cards: StudyCard[], { limit }: StudyOptions): Question[] {
    return cards
      .slice(0, limit ?? cards.length)
      .map(({ id, term, definition, phonetic, imageUrl }) => ({
        id,
        cardId: id,
        mode: this.mode,
        prompt: definition,
        expected: term,
        ...optionalPhonetic(phonetic),
        ...(imageUrl ? { imageUrl } : {}),
      }));
  }

  grade(question: Question, answer: UserAnswer): GradeResult {
    return gradeText(question.expected, answer.value);
  }
}

registerMode(new WriteMode());
