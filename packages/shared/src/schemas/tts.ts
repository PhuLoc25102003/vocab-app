import { z } from 'zod';

export const TTS_MAX_TEXT_LENGTH = 500;
export const TTS_RATES = ['normal', 'slow'] as const;
export type TtsRate = (typeof TTS_RATES)[number];

export const ttsQuerySchema = z.object({
  text: z.string().trim().min(1).max(TTS_MAX_TEXT_LENGTH),
  lang: z.string().trim().min(2).max(20).default('en-GB'),
  rate: z.enum(TTS_RATES).default('normal'),
});

export type TtsQueryInput = z.infer<typeof ttsQuerySchema>;
