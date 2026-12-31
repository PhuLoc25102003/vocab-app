import { z } from 'zod';
import { vm } from '../validation';
import { JOIN_CODE_ALPHABET, JOIN_CODE_LENGTH } from './class';
import { paginationMetaSchema, paginationSchema } from './pagination';

/**
 * Kỹ năng của phòng kiểm tra nhanh, là tập con của `StudyMode`. Không có Luyện nói (cần micro, lớp
 * ồn) và Đặt câu (tốn lượt AI): học sinh không đăng nhập vẫn làm được trên mọi điện thoại.
 */
export const QUIZ_SKILLS = ['MCQ', 'WRITE', 'DICTATION', 'CLOZE'] as const;
export const quizSkillSchema = z.enum(QUIZ_SKILLS);
export type QuizSkill = z.infer<typeof quizSkillSchema>;

export const QUIZ_QUESTION_COUNTS = [5, 10, 15, 20, 30, 50] as const;
export const QUIZ_MAX_QUESTIONS = 50;
export const QUIZ_DEFAULT_QUESTIONS = 15;
/** Phút làm bài, `null` là không giới hạn. */
export const QUIZ_TIME_LIMITS = [5, 10, 15, 20, 30, 45] as const;
export const QUIZ_MAX_MINUTES = 180;
/** Phòng tự đóng sau chừng này giờ kể từ lúc mở, để link cũ không dùng mãi. */
export const QUIZ_OPEN_HOURS = 24;
/** Nộp trễ trong khoảng này vẫn tính đúng giờ, bù mạng chậm và bài tự nộp khi hết giờ. */
export const QUIZ_LATE_GRACE_MS = 30_000;
/** Bằng `limit` tối đa của danh sách, giáo viên thấy cả phòng trong một trang. */
export const QUIZ_MAX_ENTRIES = 100;
export const QUIZ_TITLE_MAX_LENGTH = 200;
export const QUIZ_NAME_MAX_LENGTH = 60;
export const QUIZ_ANSWER_MAX_LENGTH = 500;

export const quizPath = (code: string) => `/quiz/${code}`;

const QUIZ_LINK = new RegExp(
  `/quiz/([${JOIN_CODE_ALPHABET}]{${JOIN_CODE_LENGTH}})(?![A-Z0-9])`,
  'i',
);

/** Học sinh hay dán cả link vào ô mã: lấy mã trong link, không phải link thì giữ nguyên. */
export function readQuizCode(value: string): string {
  return QUIZ_LINK.exec(value)?.[1]?.toUpperCase() ?? value;
}

export const quizCodeSchema = z
  .string(vm('required', { field: 'quizCode' }))
  .trim()
  .toUpperCase()
  .length(JOIN_CODE_LENGTH, vm('quizCodeInvalid', { length: JOIN_CODE_LENGTH }))
  .regex(
    new RegExp(`^[${JOIN_CODE_ALPHABET}]+$`),
    vm('quizCodeInvalid', { length: JOIN_CODE_LENGTH }),
  );
export const quizCodeFormSchema = z.object({ code: quizCodeSchema });

export const createQuizRoomSchema = z.object({
  setId: z.string().min(1, vm('setRequired')).max(64),
  title: z
    .string()
    .trim()
    .min(1, vm('required', { field: 'quizTitle' }))
    .max(QUIZ_TITLE_MAX_LENGTH, vm('tooLong', { field: 'quizTitle', max: QUIZ_TITLE_MAX_LENGTH })),
  skills: z
    .array(quizSkillSchema)
    .min(1, vm('skillsMin'))
    .max(QUIZ_SKILLS.length)
    .refine((skills) => new Set(skills).size === skills.length),
  questionCount: z.number().int().min(1).max(QUIZ_MAX_QUESTIONS),
  timeLimitMinutes: z.number().int().min(1).max(QUIZ_MAX_MINUTES).nullable(),
  /** Nộp xong xem được đáp án ngay. Tắt thì đợi tới khi phòng đóng. */
  showAnswers: z.boolean(),
});
export type CreateQuizRoomInput = z.infer<typeof createQuizRoomSchema>;

/** Mở lại thì phòng mở thêm `QUIZ_OPEN_HOURS` giờ. */
export const updateQuizRoomSchema = z.object({ open: z.boolean() });
export type UpdateQuizRoomInput = z.infer<typeof updateQuizRoomSchema>;

/** Câu hỏi chụp lại lúc tạo phòng, sửa hay xoá bộ từ sau đó không đổi đề. */
export const quizQuestionSchema = z.object({
  /** Id thẻ: mỗi từ chỉ hỏi một lần. */
  id: z.string(),
  skill: quizSkillSchema,
  prompt: z.string(),
  expected: z.string(),
  /** Từ vựng của câu, giáo viên xem trong thống kê từ hay sai. */
  term: z.string(),
  choices: z.array(z.string()).optional(),
  hint: z.string().optional(),
  imageUrl: z.string().optional(),
});
export type QuizQuestion = z.infer<typeof quizQuestionSchema>;

/** Câu gửi cho học sinh: không có đáp án. Riêng Nghe viết phải gửi từ để máy đọc. */
export const quizPaperQuestionSchema = quizQuestionSchema.omit({ expected: true, term: true });
export type QuizPaperQuestion = z.infer<typeof quizPaperQuestionSchema>;

export const quizRoomSchema = z.object({
  id: z.string(),
  code: z.string(),
  title: z.string(),
  skills: z.array(quizSkillSchema),
  questionCount: z.number().int(),
  timeLimitMinutes: z.number().int().nullable(),
  showAnswers: z.boolean(),
  open: z.boolean(),
  closesAt: z.string(),
  createdAt: z.string(),
  entryCount: z.number().int(),
  submittedCount: z.number().int(),
  /** Phần trăm đúng trung bình của các bài đã nộp, `null` khi chưa ai nộp. */
  averageScore: z.number().nullable(),
});
export type QuizRoom = z.infer<typeof quizRoomSchema>;
export const quizRoomListSchema = z.object({
  data: z.array(quizRoomSchema),
  meta: paginationMetaSchema,
});
export type QuizRoomList = z.infer<typeof quizRoomListSchema>;

export const quizRoomDetailSchema = quizRoomSchema.extend({
  termLang: z.string(),
  defLang: z.string(),
  questions: z.array(quizQuestionSchema),
});
export type QuizRoomDetail = z.infer<typeof quizRoomDetailSchema>;
export const quizRoomDetailResponseSchema = z.object({ data: quizRoomDetailSchema });

export const quizGradedAnswerSchema = z.object({
  questionId: z.string(),
  value: z.string(),
  isCorrect: z.boolean(),
});
export type QuizGradedAnswer = z.infer<typeof quizGradedAnswerSchema>;

/** Một học sinh trong phòng. Chưa nộp thì `submittedAt` là `null`. */
export const quizEntrySchema = z.object({
  id: z.string(),
  name: z.string(),
  startedAt: z.string(),
  submittedAt: z.string().nullable(),
  correct: z.number().int(),
  late: z.boolean(),
  answers: z.array(quizGradedAnswerSchema),
});
export type QuizEntry = z.infer<typeof quizEntrySchema>;
export const quizEntryListSchema = z.object({
  data: z.array(quizEntrySchema),
  meta: paginationMetaSchema,
});

export const quizEntryListQuerySchema = paginationSchema.extend({
  limit: z.coerce.number().int().min(1).max(100).default(QUIZ_MAX_ENTRIES),
});

/** Học sinh thấy gì trước khi vào phòng. */
export const quizInviteSchema = z.object({
  code: z.string(),
  title: z.string(),
  teacherName: z.string(),
  skills: z.array(quizSkillSchema),
  questionCount: z.number().int(),
  timeLimitMinutes: z.number().int().nullable(),
  open: z.boolean(),
});
export type QuizInvite = z.infer<typeof quizInviteSchema>;
export const quizInviteResponseSchema = z.object({ data: quizInviteSchema });

export const joinQuizSchema = z.object({
  name: z
    .string(vm('required', { field: 'studentName' }))
    .trim()
    .min(1, vm('required', { field: 'studentName' }))
    .max(QUIZ_NAME_MAX_LENGTH, vm('tooLong', { field: 'studentName', max: QUIZ_NAME_MAX_LENGTH }))
    .transform((name) => name.replace(/\s+/g, ' ')),
});
export type JoinQuizInput = z.infer<typeof joinQuizSchema>;

/** `token` là chìa khoá nộp bài của riêng học sinh này, chỉ trả về một lần. */
export const quizPaperSchema = z.object({
  entryId: z.string(),
  token: z.string(),
  name: z.string(),
  title: z.string(),
  termLang: z.string(),
  defLang: z.string(),
  timeLimitMinutes: z.number().int().nullable(),
  questions: z.array(quizPaperQuestionSchema),
  /** Bài được lưu vào tài khoản, học sinh xem lại được ở trang Lớp học. */
  saved: z.boolean().default(false),
});
export type QuizPaper = z.infer<typeof quizPaperSchema>;
export const quizPaperResponseSchema = z.object({ data: quizPaperSchema });

export const submitQuizSchema = z.object({
  token: z.string().min(1).max(100),
  answers: z
    .array(
      z.object({
        questionId: z.string().min(1).max(64),
        value: z.string().trim().max(QUIZ_ANSWER_MAX_LENGTH),
      }),
    )
    .max(QUIZ_MAX_QUESTIONS),
});
export type SubmitQuizInput = z.infer<typeof submitQuizSchema>;

export const quizResultSchema = z.object({
  correct: z.number().int(),
  total: z.number().int(),
  /** `null` khi giáo viên tắt xem đáp án ngay và phòng chưa đóng. */
  review: z
    .array(quizGradedAnswerSchema.extend({ term: z.string(), expected: z.string() }))
    .nullable(),
});
export type QuizResult = z.infer<typeof quizResultSchema>;
export const quizResultResponseSchema = z.object({ data: quizResultSchema });

/** Bài kiểm tra nhanh đã nộp khi đang đăng nhập. */
export const myQuizResultSchema = z.object({
  id: z.string(),
  title: z.string(),
  teacherName: z.string(),
  correct: z.number().int(),
  total: z.number().int(),
  submittedAt: z.string(),
});
export type MyQuizResult = z.infer<typeof myQuizResultSchema>;
export const myQuizResultListSchema = z.object({
  data: z.array(myQuizResultSchema),
  meta: paginationMetaSchema,
});
export type MyQuizResultList = z.infer<typeof myQuizResultListSchema>;

export const myQuizResultDetailSchema = myQuizResultSchema.extend({
  name: z.string(),
  termLang: z.string(),
  defLang: z.string(),
  review: quizResultSchema.shape.review,
});
export type MyQuizResultDetail = z.infer<typeof myQuizResultDetailSchema>;
export const myQuizResultDetailResponseSchema = z.object({ data: myQuizResultDetailSchema });

/** Bài đang làm lưu trên máy học sinh: lỡ tải lại trang hay rớt mạng thì làm tiếp, không mất chữ. */
export const quizAttemptSchema = z.object({
  paper: quizPaperSchema,
  /** Mốc theo đồng hồ của máy này, để đồng hồ lệch giờ không làm sai thời gian còn lại. */
  startedAt: z.number(),
  values: z.record(z.string(), z.string()),
  result: quizResultSchema.nullable(),
});
export type QuizAttempt = z.infer<typeof quizAttemptSchema>;
