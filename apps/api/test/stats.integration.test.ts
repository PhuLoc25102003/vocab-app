import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { MASTERED_INTERVAL_DAYS } from '@vocab/shared';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { AccessTokenService } from '../src/common/auth/access-token.service';
import { PrismaService } from '../src/infrastructure/prisma/prisma.service';
import { createTestApp } from './support/app';
import { resetDatabase } from './support/database';

const DAY_MS = 86_400_000;

describe('GET /stats/overview', () => {
  let app: NestFastifyApplication;
  let prisma: PrismaService;
  let owner: { id: string; token: string };
  let other: { id: string; token: string };
  let setId: string;
  let cardIds: string[];

  const createUser = async (email: string) => {
    const user = await prisma.user.create({ data: { email, displayName: email } });
    return { id: user.id, token: await app.get(AccessTokenService).sign(user) };
  };
  const overview = (token: string) =>
    request(app.getHttpServer())
      .get('/api/v1/stats/overview')
      .set('Authorization', `Bearer ${token}`);
  const addAttempts = async (
    userId: string,
    attempts: { cardId: string; isCorrect: boolean; daysAgo: number }[],
  ) => {
    const session = await prisma.studySession.create({
      data: { userId, setId, mode: 'WRITE' },
    });
    await prisma.attempt.createMany({
      data: attempts.map(({ cardId, isCorrect, daysAgo }) => ({
        sessionId: session.id,
        cardId,
        isCorrect,
        answer: 'x',
        timeMs: 1,
        createdAt: new Date(Date.now() - daysAgo * DAY_MS),
      })),
    });
  };

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
  });

  beforeEach(async () => {
    await resetDatabase(prisma);
    owner = await createUser('owner@example.com');
    other = await createUser('other@example.com');
    const set = await prisma.studySet.create({
      data: {
        ownerId: owner.id,
        title: 'Trái cây',
        visibility: 'PUBLIC',
        cardCount: 2,
        cards: {
          create: [
            { term: 'apple', definition: 'quả táo', position: 0 },
            { term: 'pear', definition: 'quả lê', position: 1 },
          ],
        },
      },
      include: { cards: { orderBy: { position: 'asc' } } },
    });
    setId = set.id;
    cardIds = set.cards.map(({ id }) => id);
  });

  afterAll(async () => {
    await app.close();
  });

  it('báo cáo tuần: tổng hợp tuần này, so với tuần trước, ngày đạt mục tiêu và từ hay sai', async () => {
    vi.useFakeTimers({ toFake: ['Date'], shouldAdvanceTime: true });
    // Thứ Tư 25/11/2026, 12:00 giờ Việt Nam; tuần bắt đầu thứ Hai 23/11.
    vi.setSystemTime(new Date('2026-11-25T05:00:00.000Z'));
    try {
      await addAttempts(owner.id, [
        { cardId: cardIds[1]!, isCorrect: true, daysAgo: 7 },
        { cardId: cardIds[0]!, isCorrect: true, daysAgo: 2 },
        { cardId: cardIds[0]!, isCorrect: true, daysAgo: 0 },
        { cardId: cardIds[1]!, isCorrect: false, daysAgo: 0 },
      ]);
      await prisma.xpEvent.create({ data: { userId: owner.id, amount: 60 } });
      await prisma.user.update({ where: { id: owner.id }, data: { dailyGoalXp: 50 } });
      await prisma.cardProgress.create({
        data: { userId: owner.id, cardId: cardIds[1]!, lastResult: false, lapses: 1 },
      });
      const weekly = (query = '') =>
        request(app.getHttpServer())
          .get(`/api/v1/stats/weekly${query}`)
          .set('Authorization', `Bearer ${owner.token}`);

      const { body } = await weekly().expect(200);
      expect(body.data).toMatchObject({
        weekStart: '2026-11-23',
        weekEnd: '2026-11-29',
        current: true,
        totals: { words: 2, newWords: 1, answers: 3, correct: 2, xp: 60, studyDays: 2, minutes: 0 },
        previous: { words: 1, newWords: 1, answers: 1, correct: 1, xp: 0, studyDays: 1 },
        dailyGoalXp: 50,
        goalDays: 1,
        hardWords: [{ term: 'pear', setTitle: 'Trái cây', lapses: 1 }],
        hardWordCount: 1,
      });
      expect(body.data.days).toHaveLength(7);
      expect(body.data.days[2]).toEqual({ day: '2026-11-25', answers: 2, xp: 60 });

      const last = await weekly('?weeksAgo=1').expect(200);
      expect(last.body.data).toMatchObject({ weekStart: '2026-11-16', current: false });
      expect(last.body.data.totals.words).toBe(1);
      await weekly('?weeksAgo=9').expect(400);
    } finally {
      vi.useRealTimers();
    }
  });

  it('trả 401 khi chưa đăng nhập', async () => {
    await request(app.getHttpServer()).get('/api/v1/stats/overview').expect(401);
  });

  it('trả số 0 khi chưa học', async () => {
    const { body } = await overview(owner.token).expect(200);

    expect(body.data).toMatchObject({
      streakDays: 0,
      masteredCards: 0,
      learningCards: 0,
      answersToday: 0,
      dueCards: 0,
      hardCards: [],
    });
    expect(body.data.activity).toHaveLength(7);
    expect(body.data.activity.every(({ answers }: { answers: number }) => answers === 0)).toBe(
      true,
    );
  });

  it('đếm thẻ đến hạn và tiến độ theo bộ từ của người gọi', async () => {
    const [apple, pear] = [cardIds[0]!, cardIds[1]!];
    const past = new Date(Date.now() - DAY_MS);
    await prisma.cardProgress.createMany({
      data: [
        { userId: owner.id, cardId: apple, interval: MASTERED_INTERVAL_DAYS, dueAt: past },
        { userId: other.id, cardId: pear, interval: 1, dueAt: past },
      ],
    });

    expect((await overview(owner.token).expect(200)).body.data.dueCards).toBe(1);
    const { body } = await request(app.getHttpServer())
      .get(`/api/v1/stats/sets/${setId}`)
      .set('Authorization', `Bearer ${owner.token}`)
      .expect(200);

    expect(body.data).toEqual({ total: 2, mastered: 1, learning: 0, notStarted: 1, due: 1 });
  });

  it('trả mức nhớ và ngày ôn của từng thẻ theo người gọi', async () => {
    const [apple, pear] = [cardIds[0]!, cardIds[1]!];
    const due = new Date(Date.now() + DAY_MS);
    await prisma.cardProgress.createMany({
      data: [
        { userId: owner.id, cardId: apple, interval: MASTERED_INTERVAL_DAYS, dueAt: due },
        { userId: other.id, cardId: pear, interval: 1, dueAt: due },
      ],
    });
    const cards = (token: string | null) => {
      const call = request(app.getHttpServer()).get(`/api/v1/stats/sets/${setId}/cards`);
      return token ? call.set('Authorization', `Bearer ${token}`) : call;
    };

    await cards(null).expect(401);
    const { body } = await cards(owner.token).expect(200);
    expect(body.data).toEqual([
      { cardId: apple, level: 'mastered', dueAt: due.toISOString() },
      { cardId: pear, level: 'new', dueAt: null },
    ]);
    const { body: forOther } = await cards(other.token).expect(200);
    expect(forOther.data[1]).toMatchObject({ cardId: pear, level: 'learning' });
  });

  it('trả 404 khi không xem được bộ từ', async () => {
    await prisma.studySet.update({ where: { id: setId }, data: { visibility: 'PRIVATE' } });

    await request(app.getHttpServer())
      .get(`/api/v1/stats/sets/${setId}`)
      .set('Authorization', `Bearer ${other.token}`)
      .expect(404);
  });

  it('tổng hợp đúng dữ liệu của người gọi', async () => {
    const [apple, pear] = [cardIds[0]!, cardIds[1]!];
    await addAttempts(owner.id, [
      { cardId: apple, isCorrect: false, daysAgo: 0 },
      { cardId: pear, isCorrect: false, daysAgo: 0 },
      { cardId: pear, isCorrect: false, daysAgo: 1 },
      { cardId: pear, isCorrect: true, daysAgo: 2 },
    ]);
    await addAttempts(other.id, [{ cardId: apple, isCorrect: false, daysAgo: 0 }]);
    await prisma.cardProgress.createMany({
      data: [
        { userId: owner.id, cardId: apple, interval: MASTERED_INTERVAL_DAYS },
        { userId: owner.id, cardId: pear, interval: 1 },
        { userId: other.id, cardId: pear, interval: MASTERED_INTERVAL_DAYS },
      ],
    });

    const { body } = await overview(owner.token).expect(200);

    expect(body.data.streakDays).toBe(3);
    expect(body.data.masteredCards).toBe(1);
    expect(body.data.learningCards).toBe(1);
    expect(body.data.answersToday).toBeGreaterThanOrEqual(2);
    // Ngày cũ nhất trước; tổng 7 ngày gồm đủ 4 câu của người gọi, không có của người khác.
    const counts = body.data.activity.map(({ answers }: { answers: number }) => answers);
    expect(counts).toHaveLength(7);
    expect(counts.reduce((sum: number, value: number) => sum + value, 0)).toBe(4);
    expect(counts[6]).toBe(body.data.answersToday);
    expect(body.data.hardCards).toEqual([
      { cardId: pear, setId, term: 'pear', definition: 'quả lê', wrongCount: 2 },
      { cardId: apple, setId, term: 'apple', definition: 'quả táo', wrongCount: 1 },
    ]);
  });

  it('bỏ qua thẻ của bộ từ đã xoá', async () => {
    await addAttempts(owner.id, [{ cardId: cardIds[0]!, isCorrect: false, daysAgo: 0 }]);
    await prisma.studySet.update({ where: { id: setId }, data: { deletedAt: new Date() } });

    const { body } = await overview(owner.token).expect(200);

    expect(body.data.hardCards).toEqual([]);
    expect(body.data.streakDays).toBe(1);
  });
});
