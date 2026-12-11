import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { AccessTokenService } from '../src/common/auth/access-token.service';
import type { CardWriter } from '../src/infrastructure/ai/card-writer';
import { PrismaService } from '../src/infrastructure/prisma/prisma.service';
import { createTestApp } from './support/app';
import { resetDatabase } from './support/database';

/** AI giả: ghi lại lời nhắc, trả lời theo hàm đặt trong từng test. */
class FakeGrader implements CardWriter {
  prompts: { system: string; user: string }[] = [];
  reply: () => Promise<unknown> = () => Promise.resolve({ results: [] });
  writeCards() {
    return Promise.resolve({ cards: [] });
  }
  gradeSentences(prompt: { system: string; user: string }) {
    this.prompts.push(prompt);
    return this.reply();
  }
}

describe('Đặt câu: AI chấm câu (issue #501)', () => {
  const grader = new FakeGrader();
  let app: NestFastifyApplication;
  let prisma: PrismaService;
  let token: string;
  let otherToken: string;
  let setId: string;
  let apple: string;
  let pear: string;

  const server = () => request(app.getHttpServer());
  const start = async (mode = 'SENTENCE') => {
    const { body } = await server()
      .post('/api/v1/study/sessions')
      .set('Authorization', `Bearer ${token}`)
      .send({ setId, mode })
      .expect(201);
    return (body as { data: { session: { id: string } } }).data.session.id;
  };
  const grade = (id: string, answers: object[], auth = token) =>
    server()
      .post(`/api/v1/study/sessions/${id}/sentences`)
      .set('Authorization', `Bearer ${auth}`)
      .send({ answers });
  const answer = (questionId: string, value: string, timeMs = 9000) => ({
    questionId,
    value,
    timeMs,
  });

  beforeAll(async () => {
    app = await createTestApp({}, {}, { ai: grader });
    prisma = app.get(PrismaService);
  });

  beforeEach(async () => {
    await resetDatabase(prisma);
    const user = await prisma.user.create({
      data: { email: `s${Date.now()}@example.com`, displayName: 'Học sinh' },
    });
    const other = await prisma.user.create({
      data: { email: `o${Date.now()}@example.com`, displayName: 'Người khác' },
    });
    token = await app.get(AccessTokenService).sign(user);
    otherToken = await app.get(AccessTokenService).sign(other);
    const set = await prisma.studySet.create({
      data: {
        ownerId: user.id,
        title: 'Trái cây',
        cardCount: 2,
        cards: {
          create: [
            { term: 'apple', definition: 'quả táo', example: 'I eat an apple.', position: 0 },
            { term: 'pear', definition: 'quả lê', position: 1 },
          ],
        },
      },
      include: { cards: { orderBy: { position: 'asc' } } },
    });
    setId = set.id;
    [apple, pear] = set.cards.map(({ id }) => id) as [string, string];
    grader.prompts = [];
    grader.reply = () => Promise.resolve({ results: [] });
  });

  afterAll(async () => {
    await app.close();
  });

  it('cần đăng nhập và đúng chủ phiên', async () => {
    const id = await start();
    await server()
      .post(`/api/v1/study/sessions/${id}/sentences`)
      .send({ answers: [answer(apple, 'x')] })
      .expect(401);
    await grade(id, [answer(apple, 'My mom bought green apples.')], otherToken).expect(403);
  });

  it('lọc bằng code trước, chỉ gửi câu hợp lệ cho AI trong một lượt và lưu nhận xét', async () => {
    grader.reply = () =>
      Promise.resolve({
        results: [
          { id: '1', score: 1, corrected: 'My mom bought green pears.', comment: 'Thiếu s.' },
        ],
      });
    const id = await start();
    const { body } = await grade(id, [
      answer(apple, 'I like bananas very much.'),
      answer(pear, 'My mom bought green pear.'),
    ]).expect(200);

    expect(grader.prompts).toHaveLength(1);
    expect(grader.prompts[0]!.user).toContain('green pear');
    expect(grader.prompts[0]!.user).not.toContain('bananas');
    const [first, second] = body.data.results;
    expect(first).toMatchObject({ isCorrect: false, problem: 'missingWord', feedback: null });
    expect(second).toMatchObject({
      isCorrect: true,
      problem: null,
      feedback: { score: 1, corrected: 'My mom bought green pears.', aiGraded: true },
    });
    expect(body.data.remainingToday).toBe(3);
    expect(body.data.xpEarned).toBeGreaterThan(0);

    const attempts = await prisma.attempt.findMany({ where: { sessionId: id } });
    expect(attempts).toHaveLength(2);
    expect(attempts.find((a) => a.cardId === pear)?.feedback).toMatchObject({ score: 1 });
  });

  it('chép câu ví dụ thì báo lỗi, không tốn lượt AI', async () => {
    const id = await start();
    const { body } = await grade(id, [answer(apple, 'I eat an apple!')]).expect(200);
    expect(body.data.results[0]).toMatchObject({ problem: 'copiedExample' });
    const again = await grade(id, [answer(apple, 'i eat an APPLE', 9100)]).expect(200);
    expect(again.body.data.results[0].problem).toBe('copiedExample');
    expect(grader.prompts).toHaveLength(0);
  });

  it('AI lỗi hoặc cho 0 điểm', async () => {
    grader.reply = () =>
      Promise.resolve({ results: [{ id: '1', score: 0, corrected: '', comment: 'Sai nghĩa.' }] });
    const id = await start();
    const zero = await grade(id, [answer(apple, 'The apple drives a car fast.')]).expect(200);
    expect(zero.body.data.results[0]).toMatchObject({ isCorrect: false, feedback: { score: 0 } });

    grader.reply = () => Promise.reject(new Error('down'));
    const failed = await grade(id, [answer(pear, 'I really like sweet pears.')]).expect(200);
    expect(failed.body.data.results[0]).toMatchObject({
      isCorrect: true,
      feedback: { score: 1, aiGraded: false },
    });
  });

  it('câu nhập bậy, lặp từ, trùng nhau trong vòng không tốn lượt AI', async () => {
    const id = await start();
    const { body } = await grade(id, [
      answer(apple, 'apple asdf qwer zxcv'),
      answer(pear, 'pear pear pear pear'),
    ]).expect(200);
    expect(body.data.results.map((r: { problem: string }) => r.problem)).toEqual([
      'gibberish',
      'repeated',
    ]);
    expect(body.data.remainingToday).toBeNull();

    const same = 'I love apples and pears so much.';
    const dup = await grade(id, [answer(apple, same, 5), answer(pear, same, 6)]).expect(200);
    expect(dup.body.data.results[1].problem).toBe('duplicate');
    expect(grader.prompts).toHaveLength(1);
    expect(JSON.parse(grader.prompts[0]!.user)).toHaveLength(1);
  });

  it('nộp lại đúng câu đã chấm thì dùng lại kết quả, không gọi AI', async () => {
    grader.reply = () =>
      Promise.resolve({ results: [{ id: '1', score: 2, corrected: '', comment: 'Tốt.' }] });
    const first = await start();
    await grade(first, [answer(pear, 'My mom bought green pears.', 1)]).expect(200);
    const second = await start();
    const { body } = await grade(second, [answer(pear, 'my mom bought green pears!', 2)]).expect(
      200,
    );
    expect(body.data.results[0].feedback).toMatchObject({ score: 2, aiGraded: true });
    expect(grader.prompts).toHaveLength(1);
  });

  it('nộp quá 2 lần mỗi phút thì phải đợi', async () => {
    const id = await start();
    await grade(id, [answer(pear, 'I ate two pears today.', 1)]).expect(200);
    await grade(id, [answer(pear, 'I ate three pears today.', 2)]).expect(200);
    await grade(id, [answer(pear, 'I ate four pears today.', 3)]).expect(429);
  });

  it('chỉ dùng cho phiên Đặt câu', async () => {
    const id = await start('WRITE');
    await grade(id, [answer(apple, 'My mom bought green apples.')]).expect(422);
  });
});
