import { z } from 'zod';
import { joinRequestStatusSchema } from './join-request';
import { vm } from '../validation';
import type { Role } from './auth';
import {
  SERIES_MAX_LENGTH,
  SERIES_ORDER_MAX,
  gradeSchema,
  setCategorySchema,
  setLevelSchema,
  setTopicSchema,
} from './catalog';
import { paginationMetaSchema, paginationSchema } from './pagination';

export const SET_TITLE_MAX_LENGTH = 200;
export const SET_DESCRIPTION_MAX_LENGTH = 2_000;
export const CARD_TERM_MAX_LENGTH = 200;
export const CARD_DEFINITION_MAX_LENGTH = 1_000;
export const MAX_CARDS_PER_SET = 2_000;

export const visibilitySchema = z.enum(['PRIVATE', 'CLASS', 'PUBLIC']);
export type Visibility = z.infer<typeof visibilitySchema>;

/** Học sinh chỉ có bộ riêng tư; giáo viên và ADMIN mới công khai hoặc mở cho lớp được. */
export function canShareSets(role: Role): boolean {
  return role !== 'STUDENT';
}

/** Một dòng, không có ký tự điều khiển. */
const lineSchema = (field: string, max: number) =>
  z
    .string(vm('required', { field }))
    .trim()
    .min(1, vm('required', { field }))
    .max(max, vm('tooLong', { field, max }))
    .regex(/^\P{Cc}+$/u, vm('badChars', { field }));

/** Cho phép xuống dòng. PostgreSQL không lưu được ký tự NUL. */
const textSchema = (field: string, max: number) =>
  z
    .string(vm('required', { field }))
    .trim()
    .max(max, vm('tooLong', { field, max }))
    .refine((value) => !value.includes('\u0000'), vm('badChars', { field }));

export const languageSchema = z
  .string()
  .trim()
  .max(35, vm('langTooLong'))
  .regex(/^[a-zA-Z]{2,3}(-[a-zA-Z0-9]{2,8})*$/, vm('langInvalid'));

const titleSchema = lineSchema('setTitle', SET_TITLE_MAX_LENGTH);
/** Ảnh đã tải lên qua `POST /uploads/presign` hoặc chọn từ Unsplash / Pixabay. */
const imageUrlSchema = z.url(vm('imageUrlInvalid')).max(2000, vm('imageUrlTooLong'));
const descriptionSchema = textSchema('description', SET_DESCRIPTION_MAX_LENGTH);

/** Nhãn để lọc trên trang Khám phá. `null` là bỏ nhãn. */
const catalogFields = {
  category: setCategorySchema.nullable().optional(),
  topic: setTopicSchema.nullable().optional(),
  level: setLevelSchema.nullable().optional(),
  grade: gradeSchema.nullable().optional(),
  /** Lớp cao nhất khi bộ dùng cho nhiều lớp, ví dụ sách trung tâm cho lớp 2 đến lớp 3. */
  gradeMax: gradeSchema.nullable().optional(),
  /** Tên sách hoặc bộ sưu tập, ví dụ "Tiếng Anh lớp 6". Bộ cùng chủ và cùng tên gom thành một nhóm. */
  series: lineSchema('series', SERIES_MAX_LENGTH).nullable().optional(),
  /** Số bài trong sách, dùng để xếp thứ tự trong nhóm. */
  seriesOrder: z.number().int().min(1).max(SERIES_ORDER_MAX).nullable().optional(),
};

/** Đến lớp không được nhỏ hơn từ lớp. Chỉ kiểm tra khi gửi cả hai. */
const gradeRange = {
  check: ({ grade, gradeMax }: { grade?: number | null; gradeMax?: number | null }) =>
    grade == null || gradeMax == null || gradeMax >= grade,
  params: { path: ['gradeMax'], message: vm('gradeRange') },
};

export const cardInputSchema = z.object({
  term: lineSchema('term', CARD_TERM_MAX_LENGTH),
  definition: textSchema('definition', CARD_DEFINITION_MAX_LENGTH).min(
    1,
    vm('required', { field: 'definition' }),
  ),
  phonetic: lineSchema('phonetic', CARD_TERM_MAX_LENGTH).optional(),
  example: textSchema('example', CARD_DEFINITION_MAX_LENGTH).optional(),
  imageUrl: imageUrlSchema.nullable().optional(),
});
export type CardInput = z.infer<typeof cardInputSchema>;

export const createSetSchema = z
  .object({
    title: titleSchema,
    description: descriptionSchema.optional(),
    /** Ảnh bìa của bộ, cùng nguồn với ảnh thẻ. */
    coverImageUrl: imageUrlSchema.nullable().optional(),
    termLang: languageSchema.default('en'),
    defLang: languageSchema.default('vi'),
    visibility: visibilitySchema.default('PRIVATE'),
    folderId: z.string().min(1).max(64).nullable().optional(),
    ...catalogFields,
    cards: z
      .array(cardInputSchema)
      .max(MAX_CARDS_PER_SET, vm('tooManyCards', { max: MAX_CARDS_PER_SET }))
      .default([]),
  })
  .refine(gradeRange.check, gradeRange.params);

/** Dữ liệu sau khi parse (đã áp default). */
export type CreateSetDto = z.infer<typeof createSetSchema>;
/** Dữ liệu đầu vào từ form/client (các trường default là tuỳ chọn). */
export type CreateSetInput = z.input<typeof createSetSchema>;

export const setSummarySchema = z.object({
  id: z.string(),
  ownerId: z.string(),
  title: z.string(),
  description: z.string().nullable(),
  coverImageUrl: z.string().nullable().optional(),
  termLang: z.string(),
  defLang: z.string(),
  visibility: visibilitySchema,
  /** Thư mục của chủ bộ từ, chỉ có trong dữ liệu trả cho chủ. */
  folderId: z.string().nullable().optional(),
  category: setCategorySchema.nullable().optional(),
  /** Chuỗi thay vì enum để bản web cũ không lỗi khi có chủ đề mới. */
  topic: z.string().nullable().optional(),
  level: setLevelSchema.nullable().optional(),
  grade: z.number().nullable().optional(),
  gradeMax: z.number().nullable().optional(),
  series: z.string().nullable().optional(),
  seriesOrder: z.number().nullable().optional(),
  cardCount: z.number(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type SetSummary = z.infer<typeof setSummarySchema>;

export const setListSchema = z.object({
  data: z.array(setSummarySchema),
  meta: paginationMetaSchema,
});
export type SetList = z.infer<typeof setListSchema>;

export const publicSetSummarySchema = setSummarySchema.extend({
  owner: z.object({ displayName: z.string(), avatarUrl: z.string().nullable().optional() }),
});
export type PublicSetSummary = z.infer<typeof publicSetSummarySchema>;

export const publicSetListSchema = setListSchema.extend({
  data: z.array(publicSetSummarySchema),
});
export type PublicSetList = z.infer<typeof publicSetListSchema>;

/** Thẻ có `id` là thẻ đang có, thẻ không có `id` là thẻ mới. Thứ tự trong mảng là thứ tự thẻ. */
export const replaceCardsSchema = z.object({
  cards: z
    .array(cardInputSchema.extend({ id: z.string().min(1).max(64).optional() }))
    .max(MAX_CARDS_PER_SET, vm('tooManyCards', { max: MAX_CARDS_PER_SET }))
    .superRefine((cards, context) => {
      const seen = new Set<string>();
      cards.forEach(({ id }, index) => {
        if (id && seen.has(id)) {
          context.addIssue({
            code: 'custom',
            path: [index, 'id'],
            message: vm('duplicateCard'),
          });
        }
        if (id) {
          seen.add(id);
        }
      });
    }),
});
export type ReplaceCardsDto = z.infer<typeof replaceCardsSchema>;

const searchQuerySchema = paginationSchema.extend({
  q: z
    .string()
    .trim()
    .max(100, vm('keywordTooLong', { max: 100 }))
    .optional(),
});

/**
 * `grade` lấy bộ gắn đúng lớp đó và bộ không gắn lớp có mức độ hợp với lớp (`levelForGrade`).
 * `series` kèm `ownerId` mở một sách: các bài của cùng một chủ.
 */
export const publicSetQuerySchema = searchQuerySchema.extend({
  grade: z.coerce.number().pipe(gradeSchema).optional(),
  topic: setTopicSchema.optional(),
  category: setCategorySchema.optional(),
  level: setLevelSchema.optional(),
  series: z.string().trim().min(1).max(SERIES_MAX_LENGTH).optional(),
  ownerId: z.string().min(1).max(64).optional(),
});
export type PublicSetQuery = z.infer<typeof publicSetQuerySchema>;

export const publicSeriesQuerySchema = paginationSchema.extend({
  grade: z.coerce.number().pipe(gradeSchema).optional(),
});
export type PublicSeriesQuery = z.infer<typeof publicSeriesQuerySchema>;

/** Một sách hoặc bộ sưu tập: các bộ công khai cùng chủ và cùng `series`. */
export const publicSeriesSchema = z.object({
  ownerId: z.string(),
  ownerName: z.string(),
  name: z.string(),
  setCount: z.number(),
  /** Lớp nhỏ nhất và lớn nhất của các bài, `null` khi không bài nào gắn lớp. */
  grade: z.number().nullable(),
  gradeMax: z.number().nullable(),
  /** Loại xuất hiện nhiều nhất trong sách, ví dụ `CENTER` cho giáo trình trung tâm. */
  category: z.string().nullable(),
  coverImageUrl: z.string().nullable(),
});
export type PublicSeries = z.infer<typeof publicSeriesSchema>;

export const publicSeriesListSchema = z.object({
  data: z.array(publicSeriesSchema),
  meta: paginationMetaSchema,
});
export type PublicSeriesList = z.infer<typeof publicSeriesListSchema>;

/** `folderId` là id thư mục, hoặc `none` để lấy bộ chưa vào thư mục nào. */
export const mySetQuerySchema = searchQuerySchema.extend({
  folderId: z.string().min(1).max(64).optional(),
  visibility: visibilitySchema.optional(),
});
export type MySetQuery = z.infer<typeof mySetQuerySchema>;

export const NO_FOLDER = 'none';

export const updateSetSchema = z
  .object({
    title: titleSchema.optional(),
    description: descriptionSchema.nullable().optional(),
    /** `null` để gỡ ảnh bìa. */
    coverImageUrl: imageUrlSchema.nullable().optional(),
    termLang: languageSchema.optional(),
    defLang: languageSchema.optional(),
    visibility: visibilitySchema.optional(),
    /** `null` để đưa bộ từ ra khỏi thư mục. */
    folderId: z.string().min(1).max(64).nullable().optional(),
    ...catalogFields,
  })
  .refine((value) => Object.values(value).some((field) => field !== undefined), {
    message: vm('noChanges'),
  })
  .refine(gradeRange.check, gradeRange.params);
export type UpdateSetDto = z.infer<typeof updateSetSchema>;

/**
 * Một dòng thẻ trong form. Dòng mới để trống hoàn toàn được bỏ qua.
 * Thẻ đã có không được để trống, vì bỏ qua đồng nghĩa với xoá cả tiến độ học.
 */
const cardDraftSchema = z
  .object({
    id: z.string().optional(),
    term: z.string(),
    definition: z.string(),
    phonetic: z.string(),
    example: z.string(),
    /** `null` là đã gỡ ảnh, bỏ trống là thẻ chưa từng có ảnh. */
    imageUrl: z.string().nullable().optional(),
  })
  .transform(({ id, term, definition, phonetic, example, imageUrl }, context) => {
    const optional = {
      phonetic: phonetic.trim() || undefined,
      example: example.trim() || undefined,
    };
    const isBlank =
      !term.trim() && !definition.trim() && !optional.phonetic && !optional.example && !imageUrl;
    if (!id && isBlank) {
      return null;
    }
    const card = cardInputSchema.safeParse({
      term,
      definition,
      ...optional,
      ...(imageUrl === undefined ? {} : { imageUrl }),
    });
    if (!card.success) {
      card.error.issues.forEach(({ path, message }) =>
        context.addIssue({ code: 'custom', path, message }),
      );
      return z.NEVER;
    }
    return { ...card.data, ...(id ? { id } : {}) };
  });

/** Dữ liệu của form bộ từ. Mô tả để trống nghĩa là không có mô tả. */
export const setFormSchema = z
  .object({
    title: titleSchema,
    description: descriptionSchema,
    /** `null` là bộ không có ảnh bìa. */
    coverImageUrl: imageUrlSchema.nullable().optional(),
    termLang: languageSchema,
    defLang: languageSchema,
    visibility: visibilitySchema,
    ...catalogFields,
    cards: z
      .array(cardDraftSchema)
      .transform((cards) => cards.filter((card) => card !== null))
      .pipe(replaceCardsSchema.shape.cards),
  })
  .refine(gradeRange.check, gradeRange.params);
export type SetFormInput = z.input<typeof setFormSchema>;
export type SetFormValues = z.output<typeof setFormSchema>;
export type CardDraft = SetFormInput['cards'][number];

export const cardSchema = z.object({
  id: z.string(),
  position: z.number(),
  term: z.string(),
  definition: z.string(),
  phonetic: z.string().nullable(),
  example: z.string().nullable(),
  imageUrl: z.string().nullable(),
  audioUrl: z.string().nullable(),
});
export type Card = z.infer<typeof cardSchema>;

export const setDetailSchema = setSummarySchema.extend({
  owner: z.object({ displayName: z.string(), avatarUrl: z.string().nullable().optional() }),
  cards: z.array(cardSchema),
  /** ADMIN đã ẩn bộ vi phạm. Chỉ chủ bộ và ADMIN xem được bộ đang bị ẩn. */
  hiddenAt: z.coerce.date().nullable().optional(),
  hiddenReason: z.string().nullable().optional(),
});
export type SetDetail = z.infer<typeof setDetailSchema>;

export const setResponseSchema = z.object({ data: setSummarySchema });
export const setDetailResponseSchema = z.object({ data: setDetailSchema });

/** Tóm tắt gọn để chọn bộ từ trong ô tìm kiếm / dropdown (không phân trang). */
export const setOptionSchema = z.object({
  id: z.string(),
  title: z.string(),
  visibility: visibilitySchema,
  cardCount: z.number(),
});
export type SetOption = z.infer<typeof setOptionSchema>;
export const setOptionListResponseSchema = z.object({ data: z.array(setOptionSchema) });

/** Người đã học một bộ từ chia sẻ, chỉ đếm, không có tên (issue #501). Chủ bộ từ không tính. */
export const SET_LEARNER_WINDOW_DAYS = 30;
export const setLearnersSchema = z.object({
  /** Người có tài khoản đã học bộ này trong 30 ngày. */
  learners30d: z.number().int(),
  /** Trong số đó, người có học trong 7 ngày gần nhất. */
  active7d: z.number().int(),
  /** Đang là học sinh một lớp của chủ bộ từ. */
  inMyClasses: z.number().int(),
  notInMyClasses: z.number().int(),
});
export type SetLearners = z.infer<typeof setLearnersSchema>;
export const setLearnersResponseSchema = z.object({ data: setLearnersSchema });

/** Lời mời vào lớp khi học bộ từ của một giáo viên có lớp. Không bao giờ chứa mã lớp. */
export const setTeacherInviteSchema = z
  .object({
    teacherId: z.string(),
    teacherName: z.string(),
    /** Yêu cầu vào lớp đã gửi cho giáo viên này, `null` khi chưa gửi. */
    requestStatus: joinRequestStatusSchema.nullable(),
  })
  .nullable();
export type SetTeacherInvite = z.infer<typeof setTeacherInviteSchema>;
export const setTeacherInviteResponseSchema = z.object({ data: setTeacherInviteSchema });
