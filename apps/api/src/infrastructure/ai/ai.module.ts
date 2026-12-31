import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../../config/env';
import { CARD_WRITER, GeminiCardWriter } from './card-writer';

/** Không có `GEMINI_API_KEY` thì `CARD_WRITER` là `null` và tính năng AI tắt. */
@Global()
@Module({
  providers: [
    {
      provide: CARD_WRITER,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => {
        const apiKey = config.get('GEMINI_API_KEY', { infer: true });
        const model = config.get('GEMINI_MODEL', { infer: true });
        const baseUrl = config.get('GEMINI_BASE_URL', { infer: true });
        return apiKey ? new GeminiCardWriter(apiKey, model, baseUrl || undefined) : null;
      },
    },
  ],
  exports: [CARD_WRITER],
})
export class AiInfraModule {}
