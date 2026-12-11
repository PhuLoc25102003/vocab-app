import { z } from 'zod';
import { wordRainStyleSchema } from '../study/modes/word-rain';
import { studyModeSchema } from '../study/types';
import { paginationMetaSchema } from './pagination';

export const STUDY_ANSWER_BATCH_MAX = 200;
const STUDY_QUESTION_LIMIT_MAX = 2000;
const STUDY_ANSWER_MAX_LENGTH = 500;
const STUDY_ANSWER_TIME_MAX_MS = 3_600_000;
const STUDY_ID_MAX_LENGTH = 64;

const idSchema = z.string().min(1).max(STUDY_ID_MAX_LENGTH);

export const startSessionSchema = z.object({
  setId: idSchema,
  mode: studyModeSchema,
  limit: z.number().int().min(1).max(STUDY_QUESTION_LIMIT_MAX).optional(),
  /** Chỉ học các thẻ đã đến hạn ôn của người gọi. */
  dueOnly: z.boolean().optional(),
  /** Chỉ học các thẻ này, dùng khi học lại thẻ sai. */
  cardIds: z.array(idSchema).min(1).max(STUDY_QUESTION_LIMIT_MAX).optional(),
  /** Phiên học làm cho bài giao này (việc 5.12). */
  assignmentId: idSchema.optional(),
});
export type StartSessionDto = z.infer<typeof startSessionSchema>;

const userAnswerSchema = z.object({
  questionId: idSchema,
  value: z.string().max(STUDY_ANSWER_MAX_LENGTH),
  timeMs: z.number().int().min(0).max(STUDY_ANSWER_TIME_MAX_MS),
});

export const submitAnswersSchema = z.object({
  answers: z.array(userAnswerSchema).min(1).max(STUDY_ANSWER_BATCH_MAX),
});
export type SubmitAnswersDto = z.infer<typeof submitAnswersSchema>;

/** Tiến độ phiên học được giữ ở trình duyệt để khôi phục khi tải lại trang. */
export const studyProgressSchema = z.object({
  position: z.number().int().min(0),
  recorded: z.number().int().min(-1),
  pending: z.array(userAnswerSchema),
});
export type StudyProgress = z.infer<typeof studyProgressSchema>;

export const studySessionSchema = z.object({
  id: z.string(),
  setId: z.string(),
  mode: studyModeSchema,
  startedAt: z.string(),
  finishedAt: z.string().nullable(),
  correct: z.number(),
  total: z.number(),
});
export type StudySession = z.infer<typeof studySessionSchema>;

export const questionSchema = z.object({
  id: z.string(),
  cardId: z.string(),
  mode: studyModeSchema,
  prompt: z.string(),
  expected: z.string(),
  choices: z.array(z.string()).optional(),
  hint: z.string().optional(),
  imageUrl: z.string().optional(),
  phonetic: z.string().optional(),
});

/** Mã BCP-47 của từ và nghĩa, dùng để phát âm. */
export const studyLanguagesSchema = z.object({ term: z.string(), definition: z.string() });
export type StudyLanguages = z.infer<typeof studyLanguagesSchema>;

export const startSessionResponseSchema = z.object({
  data: z.object({
    session: studySessionSchema,
    questions: z.array(questionSchema),
    languages: studyLanguagesSchema,
  }),
});

export const submitAnswersResponseSchema = z.object({
  data: z.object({
    results: z.array(
      z.object({ questionId: z.string(), isCorrect: z.boolean(), expected: z.string() }),
    ),
    ignored: z.number(),
    /** XP nhận được từ lô này. Bản cũ của API không có trường này. */
    xpEarned: z.number().default(0),
  }),
});

export type StartedSession = z.infer<typeof startSessionResponseSchema>['data'];

export const finishSessionResponseSchema = z.object({
  data: z.object({
    session: studySessionSchema,
    wrongCardIds: z.array(z.string()),
    /** Tổng XP của cả phiên. Khách và bản cũ của API trả 0. */
    xpEarned: z.number().default(0),
    /** Mã huy hiệu vừa nhận sau phiên này. */
    newBadges: z.array(z.string()).default([]),
  }),
});
export type SessionResult = z.infer<typeof finishSessionResponseSchema>['data'];

export const dueSetListSchema = z.object({
  data: z.array(z.object({ setId: z.string(), title: z.string(), dueCount: z.number() })),
  meta: paginationMetaSchema,
  summary: z.object({
    dueCards: z.number(),
    /** Thẻ tiếp theo đến hạn lúc nào, `null` khi chưa có thẻ nào đã học. */
    nextDueAt: z.coerce.date().nullable().default(null),
  }),
});
export type DueSetList = z.infer<typeof dueSetListSchema>;

/** Bộ từ có từ hay sai, sắp theo số từ hay sai giảm dần. */
export const hardWordSetListSchema = z.object({
  data: z.array(
    z.object({
      setId: z.string(),
      title: z.string(),
      hardCount: z.number(),
      /** Thẻ cho một phiên ôn, sai nhiều nhất trước, tối đa `HARD_WORD_RULES.sessionMax`. */
      cardIds: z.array(z.string()),
      preview: z.array(z.object({ term: z.string(), lapses: z.number() })),
    }),
  ),
  meta: paginationMetaSchema,
  summary: z.object({ hardCards: z.number() }),
});
export type HardWordSetList = z.infer<typeof hardWordSetListSchema>;

/** Điểm một ván Mưa từ, gửi sau khi kết thúc phiên. */
export const wordRainScoreSchema = z.object({
  style: wordRainStyleSchema,
  score: z.number().int().min(0).max(10_000_000),
  wave: z.number().int().min(1).max(10_000),
});
export type WordRainScoreInput = z.infer<typeof wordRainScoreSchema>;

export const wordRainScoreResponseSchema = z.object({
  data: z.object({
    /** Điểm cao nhất sau khi lưu ván này. */
    best: z.object({ score: z.number(), wave: z.number() }),
    isRecord: z.boolean(),
  }),
});
export type WordRainScoreResult = z.infer<typeof wordRainScoreResponseSchema>['data'];

export const wordRainHighScoreQuerySchema = z.object({
  style: wordRainStyleSchema.default('TYPE'),
});
export type WordRainHighScoreQuery = z.infer<typeof wordRainHighScoreQuerySchema>;

export const wordRainHighScoreResponseSchema = z.object({
  data: z.object({ score: z.number(), wave: z.number() }).nullable(),
});

/** Kết quả AI chấm một câu ở chế độ Đặt câu (issue #501), lưu ở `Attempt.feedback`. */
export const SENTENCE_SCORES = [0, 1, 2] as const;
export const sentenceFeedbackSchema = z.object({
  /** 0: sai nghĩa, 1: đúng nghĩa nhưng sai ngữ pháp, 2: tốt. */
  score: z.union([z.literal(0), z.literal(1), z.literal(2)]),
  /** Câu đã sửa; rỗng khi câu đã tốt. */
  corrected: z.string(),
  comment: z.string(),
  /** `false` khi hết lượt AI hoặc AI lỗi: chỉ lọc bằng code, chưa chấm ngữ pháp. */
  aiGraded: z.boolean(),
});
export type SentenceFeedback = z.infer<typeof sentenceFeedbackSchema>;

export const SENTENCE_PROBLEMS = [
  'empty',
  'tooShort',
  'tooLong',
  'missingWord',
  'copiedExample',
  'repeated',
  'gibberish',
  'duplicate',
] as const;

/** Nộp cả vòng Đặt câu một lần để AI chấm chung một lượt. */
export const gradeSentencesSchema = z.object({
  answers: z.array(userAnswerSchema).min(1).max(5),
});
export type GradeSentencesDto = z.infer<typeof gradeSentencesSchema>;

export const gradeSentencesResponseSchema = z.object({
  data: z.object({
    results: z.array(
      z.object({
        questionId: z.string(),
        isCorrect: z.boolean(),
        expected: z.string(),
        /** Lý do câu bị loại ở bước lọc bằng code; khi đó không gọi AI. */
        problem: z.enum(SENTENCE_PROBLEMS).nullable(),
        feedback: sentenceFeedbackSchema.nullable(),
      }),
    ),
    xpEarned: z.number(),
    /** Lượt chấm AI còn lại hôm nay; `null` khi vòng này không cần gọi AI (câu bị loại hoặc chấm rồi). */
    remainingToday: z.number().int().nullable(),
  }),
});
export type GradeSentencesResult = z.infer<typeof gradeSentencesResponseSchema>['data'];

/** Số câu Đặt câu mới nhất giáo viên xem được trong một bài giao. */
export const ASSIGNMENT_SENTENCE_LIMIT = 200;

/** Câu học sinh viết trong bài giao, giáo viên đọc để biết em hiểu từ hay chưa (issue #501). */
export const assignmentSentenceSchema = z.object({
  userId: z.string(),
  displayName: z.string(),
  term: z.string(),
  sentence: z.string(),
  isCorrect: z.boolean(),
  feedback: sentenceFeedbackSchema.nullable(),
  createdAt: z.coerce.date(),
});
export type AssignmentSentence = z.infer<typeof assignmentSentenceSchema>;
export const assignmentSentencesResponseSchema = z.object({
  data: z.array(assignmentSentenceSchema),
});
