import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { ERROR_CODES } from '@vocab/shared';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { ITtsSynthesizer, TtsSynthInput } from '../src/infrastructure/tts/tts-synthesizer';
import { createTestApp } from './support/app';

class FakeTtsSynthesizer implements ITtsSynthesizer {
  calls: TtsSynthInput[] = [];
  nextResult: () => Promise<Buffer> = () => Promise.resolve(Buffer.from('ID3mock-mp3-audio'));

  synthesize(input: TtsSynthInput): Promise<Buffer> {
    this.calls.push(input);
    return this.nextResult();
  }
}

describe('TTS endpoint', () => {
  const synthesizer = new FakeTtsSynthesizer();
  let app: NestFastifyApplication;

  const getTts = (query: Record<string, string>) =>
    request(app.getHttpServer()).get('/api/v1/tts').query(query);

  beforeAll(async () => {
    app = await createTestApp({}, {}, { tts: synthesizer });
  });

  beforeEach(() => {
    synthesizer.calls = [];
    synthesizer.nextResult = () => Promise.resolve(Buffer.from('ID3mock-mp3-audio'));
  });

  afterAll(async () => {
    await app.close();
  });

  it('trả về audio/mpeg cho khách chưa đăng nhập kèm header cache và CORP', async () => {
    const res = await getTts({ text: 'apple', lang: 'en-GB', rate: 'normal' }).expect(200);

    expect(res.headers['content-type']).toContain('audio/mpeg');
    expect(res.headers['cache-control']).toBe('public, max-age=31536000, immutable');
    expect(res.headers['cross-origin-resource-policy']).toBe('cross-origin');
    expect(Buffer.isBuffer(res.body) ? res.body.toString() : res.text).toBe('ID3mock-mp3-audio');
    expect(synthesizer.calls).toEqual([{ text: 'apple', lang: 'en-GB', rate: 'normal' }]);
  });

  it('cache kết quả trong bộ nhớ cho cùng nội dung và giọng', async () => {
    await getTts({ text: 'banana', lang: 'en-US', rate: 'slow' }).expect(200);
    await getTts({ text: 'banana', lang: 'en-US', rate: 'slow' }).expect(200);

    expect(synthesizer.calls).toHaveLength(1);
  });

  it('từ chối text rỗng hoặc rate không hợp lệ', async () => {
    const emptyRes = await getTts({ text: '   ', lang: 'en-GB' }).expect(400);
    expect(emptyRes.body.error.code).toBe(ERROR_CODES.VALIDATION_ERROR);

    const rateRes = await getTts({ text: 'hello', rate: 'fast' }).expect(400);
    expect(rateRes.body.error.code).toBe(ERROR_CODES.VALIDATION_ERROR);
  });

  it('trả 503 khi nguồn tổng hợp giọng nói gặp sự cố', async () => {
    synthesizer.nextResult = () => Promise.reject(new Error('upstream down'));

    const res = await getTts({ text: 'uncached-error-word', lang: 'en-GB' }).expect(503);
    expect(res.body.error.code).toBe(ERROR_CODES.SERVICE_UNAVAILABLE);
  });
});
