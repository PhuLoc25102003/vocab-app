import { Global, Module } from '@nestjs/common';
import { EdgeTtsSynthesizer, TTS_SYNTHESIZER } from './tts-synthesizer';

@Global()
@Module({
  providers: [{ provide: TTS_SYNTHESIZER, useClass: EdgeTtsSynthesizer }],
  exports: [TTS_SYNTHESIZER],
})
export class TtsInfraModule {}
