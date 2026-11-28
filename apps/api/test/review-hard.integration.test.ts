import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { HARD_WORD_RULES } from '@vocab/shared';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { AccessTokenService } from '../src/common/auth/access-token.service';
import { PrismaService } from '../src/infrastructure/prisma/prisma.service';
import { createTestApp } from './support/app';
import { resetDatabase } from './support/database';

describe('review hard words', () => {
  let app: NestFastifyApplication;
  let prisma: PrismaService;
  let owner: { id: string; token: string };
  let other: { id: string; token: string };

  const createUser = async (email: string) => {
    const user = await prisma.user.create({ data: { email, displayName: email } });
    return { id: user.id, token: await app.get(AccessTokenService).sign(user) };
  };
  const listHard = (token: string, query = '') =>
    request(app.getHttpServer())
      .get(`/api/v1/review/hard${query}`)
      .set('Authorization', `Bearer ${token}`);
  const createSet = async (title: string, terms: string[]) => {
    const set = await prisma.studySet.create({
      data: {
        ownerId: owner.id,
        title,
        cardCount: terms.length,
        cards: { create: terms.map((term, position) => ({ term, definition: term, position })) },
      },
      include: { cards: { orderBy: { position: 'asc' } } },
    });
    return { id: set.id, cardIds: set.cards.map(({ id }) => id) };
  };
  const progress = (
    userId: string,
    cardId: string,
    data: { lastResult: boolean; lapses?: number; interval?: number },
  ) => prisma.cardProgress.create({ data: { userId, cardId, dueAt: new Date(), ...data } });

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
  });

  beforeEach(async () => {
    await resetDatabase(prisma);
    owner = await createUser('owner@example.com');
    other = await createUser('other@example.com');
  });

  afterAll(async () => {
    await app.close();
  });

  it('trả 401 khi chưa đăng nhập', async () => {
    await request(app.getHttpServer()).get('/api/v1/review/hard').expect(401);
  });

  it('gom từ hay sai theo bộ, bộ nhiều từ hơn trước, từ sai nhiều nhất trước', async () => {
    const fruit = await createSet('Trái cây', ['apple', 'banana', 'cherry', 'durian']);
    const animal = await createSet('Con vật', ['cat', 'dog']);
    await progress(owner.id, fruit.cardIds[0]!, { lastResult: false, lapses: 1 });
    await progress(owner.id, fruit.cardIds[1]!, { lastResult: true, lapses: 3, interval: 1 });
    // Sai nhiều lần nhưng đã thuộc lại, và từ đang nhớ tốt: không tính.
    await progress(owner.id, fruit.cardIds[2]!, { lastResult: true, lapses: 4, interval: 10 });
    await progress(owner.id, fruit.cardIds[3]!, { lastResult: true, lapses: 0, interval: 1 });
    await progress(owner.id, animal.cardIds[0]!, { lastResult: false });
    // Tiến độ của người khác không lẫn vào.
    await progress(other.id, animal.cardIds[1]!, { lastResult: false });

    const { body } = await listHard(owner.token).expect(200);

    expect(body.summary).toEqual({ hardCards: 3 });
    expect(body.meta).toMatchObject({ page: 1, total: 2 });
    expect(body.data).toEqual([
      {
        setId: fruit.id,
        title: 'Trái cây',
        hardCount: 2,
        cardIds: [fruit.cardIds[1], fruit.cardIds[0]],
        preview: [
          { term: 'banana', lapses: 3 },
          { term: 'apple', lapses: 1 },
        ],
      },
      {
        setId: animal.id,
        title: 'Con vật',
        hardCount: 1,
        cardIds: [animal.cardIds[0]],
        preview: [{ term: 'cat', lapses: 0 }],
      },
    ]);
    await listHard(owner.token, '?limit=1&page=2')
      .expect(200)
      .expect(({ body: page }) => expect(page.data[0].setId).toBe(animal.id));
  });

  it('giới hạn số thẻ mỗi phiên và bỏ qua bộ đã xoá', async () => {
    const terms = Array.from({ length: HARD_WORD_RULES.sessionMax + 2 }, (_, i) => `w${i}`);
    const big = await createSet('Nhiều từ', terms);
    for (const cardId of big.cardIds) await progress(owner.id, cardId, { lastResult: false });
    const gone = await createSet('Đã xoá', ['x']);
    await progress(owner.id, gone.cardIds[0]!, { lastResult: false });
    await prisma.studySet.update({ where: { id: gone.id }, data: { deletedAt: new Date() } });

    const { body } = await listHard(owner.token).expect(200);

    expect(body.data).toHaveLength(1);
    expect(body.data[0].hardCount).toBe(terms.length);
    expect(body.data[0].cardIds).toHaveLength(HARD_WORD_RULES.sessionMax);
    expect(body.data[0].preview).toHaveLength(HARD_WORD_RULES.previewSize);
  });
});
