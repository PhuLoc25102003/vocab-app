import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { ERROR_CODES } from '@vocab/shared';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { AccessTokenService } from '../src/common/auth/access-token.service';
import { CardWriterError, type CardWriter } from '../src/infrastructure/ai/card-writer';
import { PrismaService } from '../src/infrastructure/prisma/prisma.service';
import { createTestApp } from './support/app';
import { resetDatabase } from './support/database';

/** AI giả: trả lời theo hàm đặt trong từng test, ghi lại lời nhắc đã nhận. */
class FakeWriter implements CardWriter {
  prompts: { system: string; user: string }[] = [];
  reply: () => Promise<unknown> = () => Promise.resolve({ cards: [] });
  writeCards(prompt: { system: string; user: string }) {
    this.prompts.push(prompt);
    return this.reply();
  }
}

describe('AI fill cards', () => {
  const writer = new FakeWriter();
  let app: NestFastifyApplication;
  let disabled: NestFastifyApplication;
  let token: string;

  const fill = (target: NestFastifyApplication, body: object) =>
    request(target.getHttpServer())
      .post('/api/v1/ai/cards')
      .set('Authorization', `Bearer ${token}`)
      .send(body);
  const valid = { text: 'apple\nrun out of: hết\napple', termLang: 'en', defLang: 'vi' };

  beforeAll(async () => {
    app = await createTestApp({}, {}, { ai: writer });
    disabled = await createTestApp();
  });

  beforeEach(async () => {
    const prisma = app.get(PrismaService);
    await resetDatabase(prisma);
    const user = await prisma.user.create({
      data: { email: `ai${Date.now()}@example.com`, displayName: 'AI' },
    });
    token = await app.get(AccessTokenService).sign(user);
    writer.prompts = [];
    writer.reply = () => Promise.resolve({ cards: [] });
  });

  afterAll(async () => {
    await app.close();
    await disabled.close();
  });

  it('cần đăng nhập', async () => {
    await request(app.getHttpServer()).post('/api/v1/ai/cards').send(valid).expect(401);
  });

  it('báo tính năng đang tắt khi chưa có khoá', async () => {
    const config = await request(disabled.getHttpServer())
      .get('/api/v1/ai/config')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(config.body.data).toEqual({ fillCards: false, dailyLimit: 20, sentenceBatches: 0 });
    const { body } = await fill(disabled, valid).expect(503);
    expect(body.error.code).toBe(ERROR_CODES.AI_DISABLED);
  });

  it('trả thẻ đã làm sạch: bỏ thẻ thiếu nghĩa, trùng từ, cắt chữ quá dài', async () => {
    writer.reply = () =>
      Promise.resolve({
        cards: [
          {
            term: 'apple',
            definition: '(n) quả táo',
            phonetic: '/ˈæp.əl/',
            example: 'I eat an apple.',
          },
          { term: 'run out of', definition: 'hết', phonetic: '', example: '' },
          { term: 'Apple', definition: 'trùng', phonetic: '', example: '' },
          { term: 'empty', definition: '  ', phonetic: '', example: '' },
          { term: 'x'.repeat(300), definition: 'dài', phonetic: 1, example: null },
        ],
      });
    const { body } = await fill(app, valid).expect(200);

    expect(body.data.cards).toEqual([
      {
        term: 'apple',
        definition: '(n) quả táo',
        phonetic: '/ˈæp.əl/',
        example: 'I eat an apple.',
      },
      { term: 'run out of', definition: 'hết', phonetic: '', example: '' },
      { term: 'x'.repeat(200), definition: 'dài', phonetic: '', example: '' },
    ]);
    expect(body.data.remainingToday).toBe(19);
    expect(writer.prompts[0]!.user).toBe(valid.text);
    expect(writer.prompts[0]!.system).toContain('"vi"');
  });

  it('từ chối nội dung rỗng và AI lỗi thì báo thử lại', async () => {
    const empty = await fill(app, { ...valid, text: '   ' }).expect(400);
    expect(empty.body.error.code).toBe(ERROR_CODES.VALIDATION_ERROR);

    writer.reply = () => Promise.reject(new CardWriterError('Gemini trả 429', true));
    const { body } = await fill(app, valid).expect(503);
    expect(body.error.code).toBe(ERROR_CODES.AI_FAILED);
    expect(body.error.message).toContain('quá tải');
  });

  it('giới hạn số lần bấm mỗi phút', async () => {
    for (let i = 0; i < 4; i += 1) await fill(app, valid).expect(200);
    const { body } = await fill(app, valid).expect(429);
    expect(body.error.code).toBe(ERROR_CODES.TOO_MANY_REQUESTS);
  });
});
