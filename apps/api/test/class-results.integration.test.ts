import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { ERROR_CODES, type Role, type StudyMode } from '@vocab/shared';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { AccessTokenService } from '../src/common/auth/access-token.service';
import { PrismaService } from '../src/infrastructure/prisma/prisma.service';
import { createTestApp } from './support/app';
import { resetDatabase } from './support/database';

const DAY = 24 * 60 * 60 * 1000;

describe('kết quả lớp', () => {
  let app: NestFastifyApplication;
  let prisma: PrismaService;
  let teacher: { id: string; token: string };
  let otherTeacher: { id: string; token: string };
  let admin: { id: string; token: string };
  let an: { id: string; token: string };
  let binh: { id: string; token: string };
  let chi: { id: string; token: string };
  let classId: string;
  let setId: string;
  let cardIds: string[];
  let assignmentId: string;

  const createUser = async (email: string, displayName: string, role: Role = 'STUDENT') => {
    const user = await prisma.user.create({ data: { email, displayName, role } });
    return { id: user.id, token: await app.get(AccessTokenService).sign(user) };
  };
  const join = (userId: string, joinedAt: Date) =>
    prisma.classMember.create({ data: { classId, userId, joinedAt } });
  /** Phiên học xong kèm câu trả lời: `answers[i]` đúng hay sai cho thẻ thứ i. */
  const finish = async (
    userId: string,
    finishedAt: Date,
    answers: boolean[],
    mode: StudyMode = 'MCQ',
    linkedTo: string | null = assignmentId,
  ) =>
    prisma.studySession.create({
      data: {
        userId,
        setId,
        mode,
        assignmentId: linkedTo,
        startedAt: finishedAt,
        finishedAt,
        correct: answers.filter(Boolean).length,
        total: answers.length,
        attempts: {
          create: answers.map((isCorrect, index) => ({
            cardId: cardIds[index] ?? '',
            answer: isCorrect ? 'đúng' : 'sai',
            isCorrect,
            timeMs: 1000,
          })),
        },
      },
    });
  const submit = (
    userId: string,
    submittedAt: Date,
    score: number | null,
    late = false,
    id = assignmentId,
  ) =>
    prisma.assignmentSubmission.create({
      data: { assignmentId: id, userId, submittedAt, score, late },
    });
  const get = (url: string, token = teacher.token) =>
    request(app.getHttpServer()).get(`/api/v1${url}`).set('Authorization', `Bearer ${token}`);
  const summaryUrl = () => `/classes/${classId}/assignments/${assignmentId}/summary`;
  const resultsUrl = () => `/classes/${classId}/assignments/${assignmentId}/results`;

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
  });

  beforeEach(async () => {
    await resetDatabase(prisma);
    const now = Date.now();
    teacher = await createUser('gv@example.com', 'Cô Lan', 'TEACHER');
    otherTeacher = await createUser('gv2@example.com', 'Thầy Minh', 'TEACHER');
    admin = await createUser('admin@example.com', 'Quản trị', 'ADMIN');
    an = await createUser('an@example.com', 'An');
    binh = await createUser('binh@example.com', 'Bình');
    chi = await createUser('chi@example.com', 'Chi');
    classId = (
      await prisma.class.create({
        data: { teacherId: teacher.id, name: '10A1', joinCode: 'ABC234' },
      })
    ).id;
    await join(an.id, new Date(now - 10 * DAY));
    await join(binh.id, new Date(now - 9 * DAY));
    await join(chi.id, new Date(now - 8 * DAY));
    const set = await prisma.studySet.create({
      data: {
        ownerId: teacher.id,
        title: 'Unit 1',
        visibility: 'CLASS',
        cards: {
          create: [
            { position: 0, term: 'apple', definition: 'quả táo' },
            { position: 1, term: 'banana', definition: 'quả chuối' },
          ],
        },
      },
      include: { cards: { orderBy: { position: 'asc' } } },
    });
    setId = set.id;
    cardIds = set.cards.map(({ id }) => id);
    assignmentId = (
      await prisma.assignment.create({
        data: {
          classId,
          setId,
          mode: 'MCQ',
          dueAt: new Date(now - DAY),
          createdAt: new Date(now - 5 * DAY),
        },
      })
    ).id;
  });

  afterAll(async () => {
    await app.close();
  });

  it('cần đăng nhập, học sinh và giáo viên khác không xem được', async () => {
    await request(app.getHttpServer()).get(`/api/v1${summaryUrl()}`).expect(401);
    await get(summaryUrl(), an.token).expect(403);
    await get(resultsUrl(), otherTeacher.token).expect(403);
    await get(`/classes/${classId}/members/${an.id}/results`, otherTeacher.token).expect(403);
  });

  it('tổng hợp cả lớp theo bài nộp: chỉ học sinh phải làm, tự học ngoài bài không tính', async () => {
    const now = Date.now();
    await finish(an.id, new Date(now - 4 * DAY), [true, false]);
    await finish(an.id, new Date(now - 3 * DAY), [true, true]);
    await submit(an.id, new Date(now - 3 * DAY), 100);
    await finish(binh.id, new Date(now - 12 * 60 * 60 * 1000), [false, false]);
    await submit(binh.id, new Date(now - 12 * 60 * 60 * 1000), 0, true);
    // Chi tự học bộ này (không qua bài giao) và không nộp: vẫn là bỏ lỡ, không vào từ hay sai.
    await finish(chi.id, new Date(now - 2 * DAY), [false, false], 'MCQ', null);
    // Dũng vào lớp sau hạn và không nộp: không phải làm bài này.
    const dung = await createUser('dung@example.com', 'Dũng');
    await join(dung.id, new Date(now - 12 * 60 * 60 * 1000));

    const response = await get(summaryUrl()).expect(200);

    expect(response.body.data).toEqual({
      assignment: expect.objectContaining({ id: assignmentId, classId, setId, mode: 'MCQ' }),
      memberCount: 3,
      doneCount: 2,
      overdueCount: 1,
      submittedCount: 1,
      lateCount: 1,
      missedCount: 1,
      averageScore: 50,
      hardCards: [
        {
          cardId: cardIds[1],
          term: 'banana',
          definition: 'quả chuối',
          wrongCount: 2,
          attemptCount: 3,
        },
        {
          cardId: cardIds[0],
          term: 'apple',
          definition: 'quả táo',
          wrongCount: 1,
          attemptCount: 3,
        },
      ],
    });
  });

  it('giáo viên xem câu Đặt câu của học sinh trong bài giao (issue #501)', async () => {
    const session = await finish(an.id, new Date(), [true], 'SENTENCE');
    await prisma.attempt.updateMany({
      where: { sessionId: session.id },
      data: {
        answer: 'My mom bought green apples.',
        feedback: { score: 2, corrected: '', comment: 'Tốt.', aiGraded: true },
      },
    });
    await finish(binh.id, new Date(), [false]);
    const url = `/classes/${classId}/assignments/${assignmentId}/sentences`;
    await get(url, an.token).expect(403);
    await get(url, otherTeacher.token).expect(403);
    const { body } = await get(url).expect(200);
    expect(body.data).toHaveLength(1);
    expect(body.data[0]).toMatchObject({
      displayName: 'An',
      term: 'apple',
      sentence: 'My mom bought green apples.',
      isCorrect: true,
      feedback: { score: 2, aiGraded: true },
    });
  });

  it('chưa ai làm thì điểm trung bình là null và không có từ hay sai', async () => {
    const response = await get(summaryUrl(), admin.token).expect(200);

    expect(response.body.data).toMatchObject({
      memberCount: 3,
      doneCount: 0,
      overdueCount: 3,
      averageScore: null,
      hardCards: [],
    });
  });

  it('kết quả từng học sinh theo thứ tự vào lớp, trường cũ suy ra từ bài nộp', async () => {
    const now = Date.now();
    const submittedAt = new Date(now - 3 * DAY);
    await finish(an.id, new Date(now - 4 * DAY), [true, false]);
    await finish(an.id, submittedAt, [true, true]);
    await submit(an.id, submittedAt, 100);
    await finish(binh.id, new Date(now - 2 * DAY), [true, true], 'MCQ', null);

    const response = await get(`${resultsUrl()}?limit=2`).expect(200);

    expect(response.body.meta).toMatchObject({ total: 3, limit: 2 });
    expect(response.body.data).toEqual([
      expect.objectContaining({
        userId: an.id,
        displayName: 'An',
        status: 'done',
        completedAt: submittedAt.toISOString(),
        correct: null,
        total: null,
        progressStatus: 'submitted',
        submission: { submittedAt: submittedAt.toISOString(), score: 100, late: false },
      }),
      expect.objectContaining({
        userId: binh.id,
        displayName: 'Bình',
        status: 'overdue',
        completedAt: null,
        correct: null,
        total: null,
        progressStatus: 'missed',
        submission: null,
      }),
    ]);
    expect(response.body.data[0].modeScores.length).toBeGreaterThan(0);

    // Lọc theo trạng thái bài nộp (việc 5.17).
    const missed = await get(`${resultsUrl()}?status=missed`).expect(200);
    expect(missed.body.meta.total).toBe(2);
    const submitted = await get(`${resultsUrl()}?status=submitted`).expect(200);
    expect(submitted.body).toMatchObject({ meta: { total: 1 } });
    await get(`${resultsUrl()}?status=abc`).expect(400);
  });

  it('học sinh đã rời lớp không còn trong kết quả', async () => {
    await finish(binh.id, new Date(), [false, false]);
    await prisma.classMember.delete({ where: { classId_userId: { classId, userId: binh.id } } });

    const summary = await get(summaryUrl()).expect(200);
    const results = await get(resultsUrl()).expect(200);

    expect(summary.body.data).toMatchObject({ memberCount: 2, doneCount: 0, hardCards: [] });
    expect(results.body.data.map((row: { userId: string }) => row.userId)).toEqual([an.id, chi.id]);
  });

  it('bài giao không thuộc lớp hoặc bộ đã xoá trả 404', async () => {
    const otherClass = await prisma.class.create({
      data: { teacherId: teacher.id, name: '10A2', joinCode: 'XYZ567' },
    });
    const response = await get(
      `/classes/${otherClass.id}/assignments/${assignmentId}/summary`,
    ).expect(404);
    expect(response.body.error.code).toBe(ERROR_CODES.ASSIGNMENT_NOT_FOUND);

    await prisma.studySet.update({ where: { id: setId }, data: { deletedAt: new Date() } });
    await get(resultsUrl()).expect(404);
  });

  it('kết quả một học sinh: chỉ bài em phải làm, trạng thái theo bài nộp', async () => {
    const now = Date.now();
    const write = await prisma.assignment.create({
      data: { classId, setId, mode: 'WRITE', createdAt: new Date(now - 2 * DAY) },
    });
    // Hết hạn trước khi An vào lớp và An không nộp: không có trong danh sách.
    await prisma.assignment.create({
      data: {
        classId,
        setId,
        mode: 'MATCH',
        dueAt: new Date(now - 11 * DAY),
        createdAt: new Date(now - 12 * DAY),
      },
    });
    const submittedAt = new Date(now - DAY);
    await finish(an.id, submittedAt, [true, false], 'WRITE', write.id);
    await submit(an.id, submittedAt, 50, false, write.id);
    // Tự học bài MCQ ngoài bài giao không làm bài thành đã làm.
    await finish(an.id, new Date(now - 2 * DAY), [true, true], 'MCQ', null);

    const response = await get(`/classes/${classId}/members/${an.id}/results`).expect(200);

    expect(response.body.meta).toMatchObject({ total: 2 });
    expect(response.body.data).toEqual([
      expect.objectContaining({
        id: assignmentId,
        mode: 'MCQ',
        status: 'overdue',
        progressStatus: 'missed',
        submission: null,
      }),
      expect.objectContaining({
        id: write.id,
        setTitle: 'Unit 1',
        mode: 'WRITE',
        status: 'done',
        progressStatus: 'submitted',
        completedAt: submittedAt.toISOString(),
        submission: { submittedAt: submittedAt.toISOString(), score: 50, late: false },
      }),
    ]);
  });

  it('hồ sơ học sinh: từ của bộ đã giao, hoạt động, điểm; chỉ giáo viên của lớp', async () => {
    await prisma.cardProgress.create({
      data: { userId: an.id, cardId: cardIds[0] ?? '', interval: 8, lastResult: true },
    });
    await finish(an.id, new Date(), [true, false]);
    await submit(an.id, new Date(Date.now() - 2 * DAY), 75);

    const response = await get(`/classes/${classId}/members/${an.id}/insights`).expect(200);

    expect(response.body.data.words).toEqual({
      total: 2,
      mastered: 1,
      learning: 0,
      hard: 0,
      notStarted: 1,
    });
    expect(response.body.data.activity).toMatchObject({ activeDays: 1, answers: 2 });
    expect(response.body.data.scores).toEqual([expect.objectContaining({ score: 75 })]);
    const month = await get(`/classes/${classId}/members/${an.id}/insights?days=30`).expect(200);
    expect(month.body.data.activity.days).toHaveLength(30);
    await get(`/classes/${classId}/members/${an.id}/insights?days=14`).expect(400);
    await get(`/classes/${classId}/members/${an.id}/insights`, otherTeacher.token).expect(403);
    await get(`/classes/${classId}/members/${an.id}/insights`, an.token).expect(403);
    const outsider = await get(`/classes/${classId}/members/${teacher.id}/insights`).expect(404);
    expect(outsider.body.error.code).toBe(ERROR_CODES.CLASS_MEMBER_NOT_FOUND);
  });

  it('người không ở trong lớp trả 404, tham số sai trả 400', async () => {
    const outsider = await createUser('ngoai@example.com', 'Người ngoài');

    const response = await get(`/classes/${classId}/members/${outsider.id}/results`).expect(404);

    expect(response.body.error.code).toBe(ERROR_CODES.CLASS_MEMBER_NOT_FOUND);
    await get(`${resultsUrl()}?page=0`).expect(400);
  });

  it('xem một học sinh trong lớp: tên, ngày vào lớp và số liệu, không lộ email', async () => {
    const response = await get(`/classes/${classId}/members/${an.id}`).expect(200);

    expect(response.body.data).toEqual({
      userId: an.id,
      displayName: 'An',
      avatarUrl: null,
      joinedAt: expect.any(String),
      stats: expect.objectContaining({ onTime: expect.any(Number), missed: expect.any(Number) }),
    });
    await get(`/classes/${classId}/members/${an.id}`, otherTeacher.token).expect(403);
    await get(`/classes/${classId}/members/${teacher.id}`).expect(404);
  });
});
