import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import type { Role } from '@vocab/shared';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { AccessTokenService } from '../src/common/auth/access-token.service';
import { PrismaService } from '../src/infrastructure/prisma/prisma.service';
import { createTestApp } from './support/app';
import { resetDatabase } from './support/database';

const DAY = 24 * 60 * 60 * 1000;

describe('người học bộ từ chia sẻ và lời mời vào lớp', () => {
  let app: NestFastifyApplication;
  let prisma: PrismaService;
  type U = { id: string; token: string };
  let teacher: U;
  let a: U;
  let b: U;
  let c: U;
  let setId: string;
  let classId: string;

  const createUser = async (email: string, role: Role = 'STUDENT') => {
    const user = await prisma.user.create({ data: { email, displayName: email, role } });
    return { id: user.id, token: await app.get(AccessTokenService).sign(user) };
  };
  const get = (path: string, token: string) =>
    request(app.getHttpServer())
      .get(`/api/v1/sets/${path}`)
      .set('Authorization', `Bearer ${token}`);
  const study = (userId: string, daysAgo: number) =>
    prisma.studySession.create({
      data: { userId, setId, mode: 'FLASHCARD', startedAt: new Date(Date.now() - daysAgo * DAY) },
    });

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
  });

  beforeEach(async () => {
    await resetDatabase(prisma);
    teacher = await createUser('co-lan@example.com', 'TEACHER');
    a = await createUser('a@example.com');
    b = await createUser('b@example.com');
    c = await createUser('c@example.com');
    setId = (
      await prisma.studySet.create({
        data: { ownerId: teacher.id, title: 'Unit 3', visibility: 'PUBLIC' },
      })
    ).id;
    classId = (
      await prisma.class.create({ data: { teacherId: teacher.id, name: '6A', joinCode: 'ABC123' } })
    ).id;
  });

  afterAll(async () => {
    await app.close();
  });

  it('đếm người học trong 30 ngày, bỏ chủ bộ từ và người học cũ hơn 30 ngày', async () => {
    await study(teacher.id, 1);
    await study(a.id, 1);
    await study(a.id, 3);
    await study(b.id, 10);
    await study(c.id, 40);
    const { body } = await get(`${setId}/learners`, teacher.token).expect(200);
    expect(body.data).toMatchObject({ learners30d: 2, active7d: 1 });
  });

  it('tách người trong lớp và ngoài lớp', async () => {
    await study(a.id, 1);
    await study(b.id, 2);
    await prisma.classMember.create({ data: { classId, userId: a.id } });
    const { body } = await get(`${setId}/learners`, teacher.token).expect(200);
    expect(body.data).toEqual({ learners30d: 2, active7d: 2, inMyClasses: 1, notInMyClasses: 1 });
  });

  it('người không phải chủ bộ từ bị 403', async () => {
    await get(`${setId}/learners`, a.token).expect(403);
  });

  it('lời mời trả tên giáo viên khi chủ có lớp và người xem chưa vào lớp, không có mã lớp', async () => {
    const { body } = await get(`${setId}/teacher-invite`, a.token).expect(200);
    expect(body.data).toEqual({
      teacherId: teacher.id,
      teacherName: 'co-lan@example.com',
      requestStatus: null,
    });
    expect(JSON.stringify(body)).not.toContain('ABC123');
  });

  it('lời mời là null khi đã vào lớp, là chủ bộ từ, hoặc chủ không có lớp', async () => {
    await prisma.classMember.create({ data: { classId, userId: a.id } });
    expect((await get(`${setId}/teacher-invite`, a.token).expect(200)).body.data).toBeNull();
    expect((await get(`${setId}/teacher-invite`, teacher.token).expect(200)).body.data).toBeNull();
    await prisma.class.update({ where: { id: classId }, data: { archivedAt: new Date() } });
    expect((await get(`${setId}/teacher-invite`, b.token).expect(200)).body.data).toBeNull();
  });
});
