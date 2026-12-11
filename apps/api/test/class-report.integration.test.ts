import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import type { Role } from '@vocab/shared';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { AccessTokenService } from '../src/common/auth/access-token.service';
import { PrismaService } from '../src/infrastructure/prisma/prisma.service';
import { createTestApp } from './support/app';
import { resetDatabase } from './support/database';

const DAY = 86_400_000;

describe('GET /classes/:id/report (issue #501)', () => {
  let app: NestFastifyApplication;
  let prisma: PrismaService;
  type U = { id: string; token: string };
  let teacher: U;
  let an: U;
  let binh: U;
  let classId: string;
  let setId: string;
  let cardIds: string[];

  const createUser = async (email: string, displayName: string, role: Role = 'STUDENT') => {
    const user = await prisma.user.create({ data: { email, displayName, role } });
    return { id: user.id, token: await app.get(AccessTokenService).sign(user) };
  };
  const get = (url: string, token = teacher.token) =>
    request(app.getHttpServer()).get(`/api/v1${url}`).set('Authorization', `Bearer ${token}`);
  const answer = (userId: string, at: Date, count: number) =>
    prisma.studySession.create({
      data: {
        userId,
        setId,
        mode: 'MCQ',
        startedAt: at,
        finishedAt: at,
        total: count,
        attempts: {
          create: Array.from({ length: count }, (_, index) => ({
            cardId: cardIds[index % cardIds.length] ?? '',
            answer: 'x',
            isCorrect: true,
            timeMs: 120_000,
            createdAt: at,
          })),
        },
      },
    });
  const assign = (dueAt: Date | null) =>
    prisma.assignment.create({ data: { classId, setId, mode: 'MCQ', dueAt } });

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
  });

  beforeEach(async () => {
    await resetDatabase(prisma);
    teacher = await createUser('t@example.com', 'Cô Lan', 'TEACHER');
    an = await createUser('an@example.com', 'An');
    binh = await createUser('binh@example.com', 'Bình');
    classId = (
      await prisma.class.create({ data: { teacherId: teacher.id, name: '6A', joinCode: 'R6A001' } })
    ).id;
    const set = await prisma.studySet.create({
      data: {
        ownerId: teacher.id,
        title: 'Unit 1',
        cards: {
          create: [
            { term: 'apple', definition: 'táo', position: 0 },
            { term: 'pear', definition: 'lê', position: 1 },
          ],
        },
      },
      include: { cards: true },
    });
    setId = set.id;
    cardIds = set.cards.map(({ id }) => id);
    const old = new Date(Date.now() - 60 * DAY);
    await prisma.classMember.createMany({
      data: [
        { classId, userId: an.id, joinedAt: old },
        { classId, userId: binh.id, joinedAt: old },
      ],
    });
  });

  afterAll(async () => {
    await app.close();
  });

  it('trả ngày học theo từng ngày, phút giới hạn 1 phút mỗi câu, từ đã thuộc và ô bài', async () => {
    await answer(an.id, new Date(), 3);
    await answer(an.id, new Date(Date.now() - 2 * DAY), 1);
    await answer(an.id, new Date(Date.now() - 40 * DAY), 5);
    await prisma.cardProgress.create({
      data: { userId: an.id, cardId: cardIds[0] ?? '', interval: 10, dueAt: new Date() },
    });
    const missed = await assign(new Date(Date.now() - DAY));
    const done = await assign(new Date(Date.now() - 3 * DAY));
    await assign(new Date(Date.now() - 20 * DAY)); // ngoài khoảng 7 ngày
    await prisma.assignmentSubmission.create({
      data: { assignmentId: done.id, userId: an.id, submittedAt: new Date(), score: 90 },
    });

    const { body } = await get(`/classes/${classId}/report?days=7`).expect(200);
    expect(body.data).toMatchObject({
      className: '6A',
      teacherName: 'Cô Lan',
      days: 7,
      wordTotal: 2,
    });
    expect(body.data.assignments.map((a: { id: string }) => a.id)).toEqual([done.id, missed.id]);
    const rowAn = body.data.students.find((s: { userId: string }) => s.userId === an.id);
    expect(rowAn.activity).toHaveLength(7);
    expect(rowAn.activity.at(-1)).toBe(3);
    expect(rowAn.activity.filter((n: number) => n > 0)).toHaveLength(2);
    expect(rowAn.minutes).toBe(4);
    expect(rowAn.masteredWords).toBe(1);
    expect(rowAn.cells.map((c: { status: string }) => c.status)).toEqual(['submitted', 'missed']);
  });

  it('30 ngày và em mới vào lớp có ngày null trước khi vào', async () => {
    await prisma.classMember.update({
      where: { classId_userId: { classId, userId: binh.id } },
      data: { joinedAt: new Date(Date.now() - 2 * DAY) },
    });
    const { body } = await get(`/classes/${classId}/report?days=30`).expect(200);
    const rowBinh = body.data.students.find((s: { userId: string }) => s.userId === binh.id);
    expect(rowBinh.activity).toHaveLength(30);
    expect(rowBinh.activity[0]).toBeNull();
    expect(rowBinh.activity.at(-1)).toBe(0);
  });

  it('lớp chưa có bài vẫn trả học sinh với số 0', async () => {
    const { body } = await get(`/classes/${classId}/report`).expect(200);
    expect(body.data.assignments).toEqual([]);
    expect(body.data.students).toHaveLength(2);
    expect(body.data.students[0]).toMatchObject({ cells: [], minutes: 0, masteredWords: 0 });
  });

  it('người không phải giáo viên lớp bị 403, days sai bị 400', async () => {
    await get(`/classes/${classId}/report`, an.token).expect(403);
    await get(`/classes/${classId}/report?days=14`).expect(400);
  });
});
