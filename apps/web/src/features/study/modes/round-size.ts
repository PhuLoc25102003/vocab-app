import {
  LEARN_ROUND_SIZE,
  MATCH_ROUND_SIZE,
  SENTENCE_ROUND_SIZE,
  TEST_ROUND_SIZE,
  WORD_RAIN_ROUND_SIZE,
  type StudyMode,
} from '@vocab/shared';

/** Chế độ cần nhiều câu cùng lúc. View gọi `onAnswer` lần lượt cho từng câu khi xong vòng. */
export const STUDY_ROUND_SIZE: Partial<Record<StudyMode, number>> = {
  MATCH: MATCH_ROUND_SIZE,
  LEARN: LEARN_ROUND_SIZE,
  TEST: TEST_ROUND_SIZE,
  WORD_RAIN: WORD_RAIN_ROUND_SIZE,
  SENTENCE: SENTENCE_ROUND_SIZE,
};
