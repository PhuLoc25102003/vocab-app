import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import {
  myQuizResultDetailResponseSchema,
  myQuizResultListSchema,
  quizEntryListSchema,
  quizInviteResponseSchema,
  quizPaperResponseSchema,
  quizResultResponseSchema,
  quizRoomDetailResponseSchema,
  quizRoomListSchema,
  QUIZ_MAX_ENTRIES,
  type Role,
} from '@vocab/shared';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { AccessTokenService } from '../src/common/auth/access-token.service';
import { PrismaService } from '../src/infrastructure/prisma/prisma.service';
import { isLateEntry } from '../src/modules/quiz/quiz.service';
import { createTestApp } from './support/app';
import { resetDatabase } from './support/database';

describe('phòng kiểm tra nhanh', () => {
  let app: NestFastifyApplication;
  let prisma: PrismaService;
  type U = { id: string; token: string };
  let teacher: U;
  let other: U;
  let student: U;
  let setId: string;
  let seq = 0;

  const createUser = async (displayName: string, role: Role = 'STUDENT') => {
    seq += 1;
    const email = `quiz-${seq}@example.com`;
    const user = await prisma.user.create({ data: { email, displayName, role } });
    return { id: user.id, token: await app.get(AccessTokenService).sign(user) };
  };
  const createSet = (ownerId: string, visibility: 'PRIVATE' | 'PUBLIC', count = 6) =>
    prisma.studySet.create({
      data: {
        ownerId,
        title: 'Unit 1',
        visibility,
        cardCount: count,
        cards: {
          create: Array.from({ length: count }, (_, position) => ({
            position,
            term: `word${position}`,
            definition: `nghĩa ${position}`,
          })),
        },
      },
    });
  const call = (method: 'get' | 'post' | 'patch' | 'delete', path: string, user?: U) => {
    const req = request(app.getHttpServer())[method](`/api/v1${path}`);
    return user ? req.set('Authorization', `Bearer ${user.token}`) : req;
  };
  const input = (over: object = {}) => ({
    setId,
    title: 'Kiểm tra Unit 1',
    skills: ['MCQ', 'WRITE', 'DICTATION'],
    questionCount: 5,
    timeLimitMinutes: 10,
    showAnswers: true,
    ...over,
  });
  const createRoom = async (over: object = {}) => {
    const res = await call('post', '/quiz-rooms', teacher).send(input(over)).expect(201);
    return quizRoomDetailResponseSchema.parse(res.body).data;
  };
  const join = async (code: string, name: string) => {
    const res = await call('post', `/quiz/${code}/entries`).send({ name }).expect(201);
    return quizPaperResponseSchema.parse(res.body).data;
  };

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
  });
  beforeEach(async () => {
    await resetDatabase(prisma);
    teacher = await createUser('Cô Lan', 'TEACHER');
    other = await createUser('Thầy Nam', 'TEACHER');
    student = await createUser('Minh Anh');
    setId = (await createSet(teacher.id, 'PRIVATE')).id;
  });
  afterAll(async () => {
    await app.close();
  });

  it('chỉ giáo viên tạo phòng được; dữ liệu sai trả 400', async () => {
    await call('post', '/quiz-rooms').send(input()).expect(401);
    await call('post', '/quiz-rooms', student).send(input()).expect(403);
    await call('post', '/quiz-rooms', teacher)
      .send(input({ skills: [] }))
      .expect(400);
  });

  it('dùng được bộ riêng tư của mình và bộ công khai, không dùng bộ riêng tư của người khác', async () => {
    await createRoom();
    const hidden = await createSet(other.id, 'PRIVATE');
    const open = await createSet(other.id, 'PUBLIC');
    await call('post', '/quiz-rooms', teacher)
      .send(input({ setId: hidden.id }))
      .expect(404);
    await call('post', '/quiz-rooms', teacher)
      .send(input({ setId: open.id }))
      .expect(201);
  });

  it('kỹ năng không ra được câu nào thì báo lỗi', async () => {
    const res = await call('post', '/quiz-rooms', teacher)
      .send(input({ skills: ['CLOZE'] }))
      .expect(422);
    expect(res.body.error.code).toBe('NO_QUESTIONS_FOR_MODE');
  });

  it('khách vào bằng tên, đề không lộ đáp án, nộp xong có điểm và giáo viên thấy kết quả', async () => {
    const room = await createRoom();
    expect(room.questions).toHaveLength(5);
    const invite = await call('get', `/quiz/${room.code.toLowerCase()}`).expect(200);
    expect(quizInviteResponseSchema.parse(invite.body).data).toMatchObject({
      title: 'Kiểm tra Unit 1',
      teacherName: 'Cô Lan',
      open: true,
    });
    expect(JSON.stringify(invite.body)).not.toContain('word');

    const raw = await call('post', `/quiz/${room.code}/entries`).send({ name: 'An' }).expect(201);
    for (const question of raw.body.data.questions as object[]) {
      expect(question).not.toHaveProperty('expected');
      expect(question).not.toHaveProperty('term');
    }
    const paper = quizPaperResponseSchema.parse(raw.body).data;

    const [wrong, ...right] = room.questions;
    const answers = [
      { questionId: wrong!.id, value: 'sai' },
      ...right.map(({ id, expected }) => ({ questionId: id, value: expected })),
    ];
    const path = `/quiz/entries/${paper.entryId}/submit`;
    await call('post', path).send({ token: 'sai-token', answers }).expect(404);
    const first = await call('post', path).send({ token: paper.token, answers }).expect(200);
    const result = quizResultResponseSchema.parse(first.body).data;
    expect(result).toMatchObject({ correct: 4, total: 5 });
    expect(result.review?.find(({ questionId }) => questionId === wrong!.id)).toMatchObject({
      isCorrect: false,
      expected: wrong!.expected,
    });
    // Gửi lại không đổi được điểm.
    const again = await call('post', path).send({ token: paper.token, answers: [] }).expect(200);
    expect(again.body.data.correct).toBe(4);

    await join(room.code, 'Bình');
    const entries = quizEntryListSchema.parse(
      (await call('get', `/quiz-rooms/${room.id}/entries`, teacher).expect(200)).body,
    );
    expect(entries.data.map(({ name, correct, late }) => [name, correct, late])).toEqual([
      ['An', 4, false],
      ['Bình', 0, false],
    ]);
    expect(entries.data[1]?.submittedAt).toBeNull();
    const list = quizRoomListSchema.parse((await call('get', '/quiz-rooms', teacher)).body);
    expect(list.data[0]).toMatchObject({ entryCount: 2, submittedCount: 1, averageScore: 80 });
    expect((await call('get', '/quiz-rooms', other)).body.data).toEqual([]);
  });

  it('tắt xem đáp án ngay thì đợi phòng đóng mới có đáp án', async () => {
    const room = await createRoom({ showAnswers: false });
    const paper = await join(room.code, 'An');
    const submit = () =>
      call('post', `/quiz/entries/${paper.entryId}/submit`)
        .send({ token: paper.token, answers: [] })
        .expect(200);
    expect((await submit()).body.data).toEqual({ correct: 0, total: 5, review: null });

    await call('patch', `/quiz-rooms/${room.id}`, teacher).send({ open: false }).expect(200);
    expect((await submit()).body.data.review).toHaveLength(5);
    await call('patch', `/quiz-rooms/${room.id}`, teacher).send({ open: true }).expect(200);
    expect((await submit()).body.data.review).toBeNull();
  });

  it('vào phòng khi đang đăng nhập thì xem lại được trong tài khoản, người khác thì không', async () => {
    const room = await createRoom({ showAnswers: false });
    const joined = await call('post', `/quiz/${room.code}/entries`, student)
      .send({ name: 'Minh Anh 6A' })
      .expect(201);
    const paper = quizPaperResponseSchema.parse(joined.body).data;
    expect(paper.saved).toBe(true);
    const mine = async () =>
      myQuizResultListSchema.parse((await call('get', '/quiz-results', student).expect(200)).body);
    // Chưa nộp thì chưa có gì để xem lại.
    expect((await mine()).data).toEqual([]);
    await call('get', `/quiz-results/${paper.entryId}`, student).expect(404);
    await call('post', `/quiz/entries/${paper.entryId}/submit`)
      .send({ token: paper.token, answers: [] })
      .expect(200);
    expect((await mine()).data).toMatchObject([
      { id: paper.entryId, title: 'Kiểm tra Unit 1', teacherName: 'Cô Lan', correct: 0, total: 5 },
    ]);

    const path = `/quiz-results/${paper.entryId}`;
    const detail = async () =>
      myQuizResultDetailResponseSchema.parse((await call('get', path, student).expect(200)).body)
        .data;
    expect((await detail()).review).toBeNull();
    await call('patch', `/quiz-rooms/${room.id}`, teacher).send({ open: false }).expect(200);
    expect(await detail()).toMatchObject({ name: 'Minh Anh 6A', total: 5 });
    expect((await detail()).review).toHaveLength(5);

    await call('get', '/quiz-results').expect(401);
    await call('get', path).expect(401);
    await call('get', path, other).expect(403);
    const guestRoom = await createRoom();
    const guest = await join(guestRoom.code, 'Khách');
    expect(guest.saved).toBe(false);
    await call('get', `/quiz-results/${guest.entryId}`, student).expect(404);
    // Giáo viên không biết em nào có tài khoản.
    const entries = await call('get', `/quiz-rooms/${room.id}/entries`, teacher).expect(200);
    expect(entries.body.data[0]).not.toHaveProperty('userId');
  });

  it('trùng tên bị chặn cho tới khi giáo viên xoá lượt cũ', async () => {
    const room = await createRoom();
    const paper = await join(room.code, 'Minh Anh');
    const taken = await call('post', `/quiz/${room.code}/entries`).send({ name: ' minh  anh' });
    expect(taken.status).toBe(409);
    expect(taken.body.error.code).toBe('QUIZ_NAME_TAKEN');
    const entryPath = `/quiz-rooms/${room.id}/entries/${paper.entryId}`;
    await call('delete', entryPath, other).expect(403);
    await call('delete', entryPath, teacher).expect(204);
    await call('delete', entryPath, teacher).expect(404);
    await join(room.code, 'Minh Anh');
  });

  it('phòng đóng thì không vào thêm được, em đang làm vẫn nộp được, mở lại thì vào được', async () => {
    const room = await createRoom();
    const paper = await join(room.code, 'An');
    await call('patch', `/quiz-rooms/${room.id}`, other).send({ open: false }).expect(403);
    const closed = await call('patch', `/quiz-rooms/${room.id}`, teacher)
      .send({ open: false })
      .expect(200);
    expect(closed.body.data.open).toBe(false);
    const denied = await call('post', `/quiz/${room.code}/entries`).send({ name: 'Bình' });
    expect(denied.body.error.code).toBe('QUIZ_CLOSED');
    await call('post', `/quiz/entries/${paper.entryId}/submit`)
      .send({ token: paper.token, answers: [] })
      .expect(200);
    await call('patch', `/quiz-rooms/${room.id}`, teacher).send({ open: true }).expect(200);
    await join(room.code, 'Bình');
  });

  it('phòng đủ người thì báo đầy', async () => {
    const room = await createRoom();
    await prisma.quizEntry.createMany({
      data: Array.from({ length: QUIZ_MAX_ENTRIES }, (_, index) => ({
        roomId: room.id,
        name: `HS ${index}`,
        nameKey: `hs ${index}`,
        tokenHash: 'x',
      })),
    });
    const res = await call('post', `/quiz/${room.code}/entries`).send({ name: 'An' }).expect(409);
    expect(res.body.error.code).toBe('QUIZ_FULL');
  });

  it('chỉ chủ phòng xem và xoá; xoá phòng thì mã hết dùng được', async () => {
    const room = await createRoom();
    await call('get', `/quiz-rooms/${room.id}`).expect(401);
    await call('get', `/quiz-rooms/${room.id}`, student).expect(403);
    await call('get', `/quiz-rooms/${room.id}`, other).expect(403);
    await call('get', `/quiz-rooms/${room.id}/entries`, other).expect(403);
    await call('delete', `/quiz-rooms/${room.id}`, other).expect(403);
    await call('delete', `/quiz-rooms/${room.id}`, teacher).expect(204);
    await call('get', `/quiz-rooms/${room.id}`, teacher).expect(404);
    await call('get', `/quiz/${room.code}`).expect(404);
    await call('get', '/quiz/xx').expect(400);
  });

  it('xoá bộ từ không làm mất đề của phòng', async () => {
    const room = await createRoom();
    await prisma.studySet.delete({ where: { id: setId } });
    expect((await join(room.code, 'An')).questions).toHaveLength(5);
  });

  it('nộp quá giờ bị đánh dấu trễ, có bù 30 giây', () => {
    const start = new Date('2026-12-14T08:00:00Z');
    const after = (seconds: number) => new Date(start.getTime() + seconds * 1000);
    expect(isLateEntry(start, after(625), 10)).toBe(false);
    expect(isLateEntry(start, after(640), 10)).toBe(true);
    expect(isLateEntry(start, after(9999), null)).toBe(false);
    expect(isLateEntry(start, null, 10)).toBe(false);
  });
});
