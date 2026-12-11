import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import type { Role } from '@vocab/shared';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { AccessTokenService } from '../src/common/auth/access-token.service';
import { PrismaService } from '../src/infrastructure/prisma/prisma.service';
import { createTestApp } from './support/app';
import { resetDatabase } from './support/database';

const DAY = 24 * 60 * 60 * 1000;

describe('bảng tiến độ lớp và nhắc học sinh (issue #496)', () => {
  let app: NestFastifyApplication;
  let prisma: PrismaService;
  let teacher: { id: string; token: string };
  let otherTeacher: { id: string; token: string };
  let an: { id: string; token: string };
  let binh: { id: string; token: string };
  let chi: { id: string; token: string };
  let classId: string;
  let past: string;
  let soon: string;

  const createUser = async (email: string, displayName: string, role: Role = 'STUDENT') => {
    const user = await prisma.user.create({ data: { email, displayName, role } });
    return { id: user.id, token: await app.get(AccessTokenService).sign(user) };
  };
  const call = (method: 'get' | 'post', url: string, token = teacher.token) =>
    request(app.getHttpServer())[method](`/api/v1${url}`).set('Authorization', `Bearer ${token}`);

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
  });

  beforeEach(async () => {
    await resetDatabase(prisma);
    const now = Date.now();
    teacher = await createUser('gv@example.com', 'Cô Lan', 'TEACHER');
    otherTeacher = await createUser('gv2@example.com', 'Thầy Minh', 'TEACHER');
    an = await createUser('an@example.com', 'An');
    binh = await createUser('binh@example.com', 'Bình');
    chi = await createUser('chi@example.com', 'Chi');
    classId = (
      await prisma.class.create({ data: { teacherId: teacher.id, name: '6A', joinCode: 'ABC234' } })
    ).id;
    await prisma.classMember.createMany({
      data: [
        { classId, userId: an.id, joinedAt: new Date(now - 10 * DAY) },
        { classId, userId: binh.id, joinedAt: new Date(now - 10 * DAY) },
        { classId, userId: chi.id, joinedAt: new Date(now - DAY) },
      ],
    });
    const setId = (
      await prisma.studySet.create({
        data: { ownerId: teacher.id, title: 'Unit 1', visibility: 'CLASS' },
      })
    ).id;
    const assign = (dueAt: Date, createdAt: Date) =>
      prisma.assignment.create({ data: { classId, setId, mode: 'MCQ', dueAt, createdAt } });
    past = (await assign(new Date(now - 2 * DAY), new Date(now - 5 * DAY))).id;
    soon = (await assign(new Date(now + DAY), new Date(now - DAY))).id;
    await prisma.assignmentSubmission.createMany({
      data: [
        { assignmentId: past, userId: an.id, score: 90 },
        { assignmentId: soon, userId: an.id, score: 80 },
      ],
    });
    await prisma.studySession.create({
      data: { userId: an.id, setId, mode: 'MCQ', startedAt: new Date(), finishedAt: new Date() },
    });
  });

  afterAll(async () => {
    await app.close();
  });

  it('chỉ giáo viên của lớp xem và nhắc được', async () => {
    await call('get', `/classes/${classId}/progress`, otherTeacher.token).expect(403);
    await call('get', `/classes/${classId}/progress`, an.token).expect(403);
    await call('post', `/classes/${classId}/reminders`, otherTeacher.token)
      .send({ userIds: [binh.id] })
      .expect(403);
    await call('post', `/classes/${classId}/reminders`).send({ userIds: [] }).expect(400);
  });

  it('bảng học sinh × bài: em cần nhắc đứng trước kèm lý do, bài trước khi vào lớp là null', async () => {
    const response = await call('get', `/classes/${classId}/progress`).expect(200);
    const { assignments, students } = response.body.data;

    expect(assignments.map(({ id }: { id: string }) => id)).toEqual([past, soon]);
    expect(students.map(({ displayName }: { displayName: string }) => displayName)).toEqual([
      'Bình',
      'Chi',
      'An',
    ]);
    expect(students[0]).toMatchObject({
      openCount: 2,
      reasons: ['missed', 'dueSoon', 'inactive'],
      lastStudiedAt: null,
      cells: [
        { assignmentId: past, status: 'missed', score: null },
        { assignmentId: soon, status: 'todo', score: null },
      ],
    });
    expect(students[1]).toMatchObject({
      openCount: 1,
      reasons: ['dueSoon', 'inactive'],
      cells: [{ status: null }, { status: 'todo' }],
    });
    expect(students[2]).toMatchObject({
      openCount: 0,
      reasons: [],
      cells: [
        { status: 'submitted', score: 90 },
        { status: 'submitted', score: 80 },
      ],
    });
  });

  it('nhắc: gửi cho em còn bài, bỏ em đã xong và em vừa được nhắc', async () => {
    const first = await call('post', `/classes/${classId}/reminders`)
      .send({ userIds: [binh.id, chi.id, an.id] })
      .expect(200);
    expect(first.body.data).toEqual({ sent: 2, skipped: 1 });

    const notification = await prisma.notification.findFirstOrThrow({
      where: { userId: binh.id, type: 'TEACHER_REMINDER' },
    });
    expect(notification.data).toEqual({
      classId,
      className: '6A',
      teacherName: 'Cô Lan',
      count: 2,
    });

    const again = await call('post', `/classes/${classId}/reminders`)
      .send({ userIds: [binh.id] })
      .expect(200);
    expect(again.body.data).toEqual({ sent: 0, skipped: 1 });

    const progress = await call('get', `/classes/${classId}/progress`).expect(200);
    expect(progress.body.data.students[0].lastRemindedAt).toEqual(expect.any(String));
  });
});
