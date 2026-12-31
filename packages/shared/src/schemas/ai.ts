import { z } from 'zod';
import { vm } from '../validation';
import { CARD_DEFINITION_MAX_LENGTH, CARD_TERM_MAX_LENGTH, languageSchema } from './set';

/** Học sinh gõ tự do: mỗi dòng một từ hoặc cụm từ, có thể kèm nghĩa đã biết. */
export const AI_FILL_TEXT_MAX_LENGTH = 3_000;
/** Số thẻ tối đa AI trả về một lần, đủ một bài học và vừa trong giới hạn của gói miễn phí. */
export const AI_FILL_MAX_CARDS = 40;

export const aiFillCardsSchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, vm('aiTextRequired'))
    .max(AI_FILL_TEXT_MAX_LENGTH, vm('aiTextTooLong', { max: AI_FILL_TEXT_MAX_LENGTH })),
  termLang: languageSchema,
  defLang: languageSchema,
});
export type AiFillCardsInput = z.infer<typeof aiFillCardsSchema>;

/** Một thẻ AI soạn, cắt đúng giới hạn của thẻ để đưa thẳng vào form. */
export const aiFilledCardSchema = z.object({
  term: z.string().trim().min(1).max(CARD_TERM_MAX_LENGTH),
  definition: z.string().trim().min(1).max(CARD_DEFINITION_MAX_LENGTH),
  phonetic: z.string().trim().max(CARD_TERM_MAX_LENGTH).default(''),
  example: z.string().trim().max(CARD_DEFINITION_MAX_LENGTH).default(''),
});
export type AiFilledCard = z.infer<typeof aiFilledCardSchema>;

export const aiFillCardsResponseSchema = z.object({
  data: z.object({
    cards: z.array(aiFilledCardSchema),
    /** Số lượt còn lại hôm nay của người gọi. */
    remainingToday: z.number(),
  }),
});

export const aiConfigResponseSchema = z.object({
  data: z.object({
    /** Máy chủ đã có khoá AI, web mới hiện ô "Điền bằng AI". */
    fillCards: z.boolean(),
    /** Số lượt mỗi ngày của một người. */
    dailyLimit: z.number(),
    /** Lượt AI chấm câu mỗi ngày (5 câu/lượt) ở chế độ Đặt câu, 0 khi chưa bật. */
    sentenceBatches: z.number().default(0),
  }),
});
export type AiConfig = z.infer<typeof aiConfigResponseSchema>['data'];
