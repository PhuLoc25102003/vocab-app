import { Controller, Get, Query, Res } from '@nestjs/common';
import { ApiOperation, ApiProduces, ApiTags } from '@nestjs/swagger';
import { ttsQuerySchema, type TtsQueryInput } from '@vocab/shared';
import type { FastifyReply } from 'fastify';
import { Public } from '../../common/decorators/public.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { TtsService } from './tts.service';

@ApiTags('tts')
@Controller('tts')
export class TtsController {
  constructor(private readonly tts: TtsService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Phát âm từ vựng hoặc câu ví dụ dưới dạng MP3' })
  @ApiProduces('audio/mpeg')
  async synthesize(
    @Query(new ZodValidationPipe(ttsQuerySchema)) query: TtsQueryInput,
    @Res() reply: FastifyReply,
  ): Promise<void> {
    const audio = await this.tts.synthesize(query);
    void reply
      .header('Content-Type', 'audio/mpeg')
      .header('Cache-Control', 'public, max-age=31536000, immutable')
      // Cho phép thẻ <audio> trên domain web khác tải trực tiếp MP3 từ API.
      .header('Cross-Origin-Resource-Policy', 'cross-origin')
      .header('X-Content-Type-Options', 'nosniff')
      .send(audio);
  }
}
