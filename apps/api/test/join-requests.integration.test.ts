import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import type { Role } from '@vocab/shared';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { AccessTokenService } from '../src/common/auth/access-token.service';
import { PrismaService } from '../src/infrastructure/prisma/prisma.service';
import { createTestApp } from './support/app';
import { resetDatabase } from './support/database';

describe('link mời và yêu cầu vào lớp', () => {
  let app: NestFastifyApplication;
  let prisma: PrismaService;
  type U = { id: string; token: string };
  let teacher: U;
  let other: U;
  let student: U;
  let classId: string;
  let seq = 0;

  const createUser = async (displayName: string, role: Role = 'STUDENT') => {
    seq += 1;
    const email = `user-${seq}@example.com`;
    const user = await prisma.user.create({ data: { email, displayName, role } });
    return { id: user.id, token: await app.get(AccessTokenService).sign(user) };
  };
  const call = (method: 'get' | 'post' | 'delete', path: string, user?: U) => {
    const req = request(app.getHttpServer())[method](`/api/v1${path}`);
    return user ? req.set('Authorization', `Bearer ${user.token}`) : req;
  };
  const ask = (user = student, teacherId = teacher.id) =>
    call('post', '/classes/join-requests', user).send({ teacherId });

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
  });

  beforeEach(async () => {
    await resetDatabase(prisma);
    teacher = await createUser('Cô Lan', 'TEACHER');
    other = await createUser('Thầy Nam', 'TEACHER');
    student = await createUser('Minh Anh');
    const klass = await prisma.class.create({
      data: { teacherId: teacher.id, name: '6A', joinCode: 'ABC234' },
    });
    classId = klass.id;
  });

  afterAll(async () => {
    await app.close();
  });

  it('khách xem được lớp từ link mời, mã sai hoặc lớp lưu trữ là 404', async () => {
    const { body } = await call('get', '/classes/invites/abc234').expect(200);
    expect(body.data).toEqual({ className: '6A', teacherName: 'Cô Lan' });
    await call('get', '/classes/invites/ABC235').expect(404);
    await call('get', '/classes/invites/xx').expect(400);
    await prisma.class.update({ where: { id: classId }, data: { archivedAt: new Date() } });
    await call('get', '/classes/invites/ABC234').expect(404);
  });

  it('tìm giáo viên theo tên, chỉ ra người có lớp và có bộ từ công khai', async () => {
    const search = (q: string) =>
      call('get', `/classes/teachers?q=${encodeURIComponent(q)}`, student);
    expect((await search('co lan').expect(200)).body.data).toEqual([]);
    for (const ownerId of [teacher.id, other.id]) {
      await prisma.studySet.create({ data: { ownerId, title: 'Unit 1', visibility: 'PUBLIC' } });
    }
    expect((await search('co lan').expect(200)).body.data).toEqual([
      { id: teacher.id, displayName: 'Cô Lan', publicSetCount: 1 },
    ]);
    expect((await search('nam').expect(200)).body.data).toEqual([]);
    await search('a').expect(400);
    await call('get', '/classes/teachers?q=lan').expect(401);
  });

  it('học sinh xin, giáo viên nhận vào lớp, hai bên đều có thông báo', async () => {
    await call('post', '/classes/join-requests').send({ teacherId: teacher.id }).expect(401);
    await ask(teacher, other.id).expect(403);
    const first = await ask().expect(201);
    expect(first.body.data).toMatchObject({ teacherName: 'Cô Lan', status: 'pending' });
    const again = await ask().expect(201);
    expect(again.body.data.id).toBe(first.body.data.id);

    await call('get', '/teacher/join-requests', student).expect(403);
    const { body } = await call('get', '/teacher/join-requests', teacher).expect(200);
    expect(body.data).toHaveLength(1);
    expect(body.data[0].studentName).toBe('Minh Anh');
    expect(JSON.stringify(body)).not.toContain('@example.com');

    const path = `/teacher/join-requests/${body.data[0].id}/accept`;
    const foreign = await prisma.class.create({
      data: { teacherId: other.id, name: '7B', joinCode: 'XYZ234' },
    });
    await call('post', path, teacher).send({ classId: foreign.id }).expect(404);
    await call('post', path, other).send({ classId: foreign.id }).expect(404);
    await call('post', path, teacher).send({ classId }).expect(204);
    await call('post', path, teacher).send({ classId }).expect(404);

    expect(await prisma.classMember.count({ where: { classId, userId: student.id } })).toBe(1);
    const notes = await prisma.notification.findMany({ orderBy: { createdAt: 'asc' } });
    expect(notes.map(({ userId, type }) => [userId, type])).toEqual([
      [teacher.id, 'JOIN_REQUEST'],
      [student.id, 'JOIN_ACCEPTED'],
    ]);
  });

  it('bị từ chối thì chưa xin lại ngay được, quá 7 ngày thì được', async () => {
    const { id } = (await ask().expect(201)).body.data;
    await call('post', `/teacher/join-requests/${id}/decline`, other).expect(404);
    await call('post', `/teacher/join-requests/${id}/decline`, teacher).expect(204);
    expect((await call('get', '/teacher/join-requests', teacher)).body.data).toEqual([]);
    const mine = await call('get', '/classes/join-requests', student).expect(200);
    expect(mine.body.data[0].status).toBe('declined');
    expect((await ask().expect(409)).body.error.code).toBe('JOIN_REQUEST_DECLINED');
    await call('delete', `/classes/join-requests/${id}`, student).expect(404);
    await prisma.classJoinRequest.update({
      where: { id },
      data: { declinedAt: new Date(Date.now() - 8 * 86_400_000) },
    });
    await ask().expect(201);
  });

  it('rút yêu cầu của mình, gửi lại trong ngày không báo giáo viên lần nữa', async () => {
    const { id } = (await ask().expect(201)).body.data;
    const stranger = await createUser('Người lạ');
    await call('delete', `/classes/join-requests/${id}`, stranger).expect(404);
    await call('delete', `/classes/join-requests/${id}`, student).expect(204);
    await ask().expect(201);
    expect(await prisma.notification.count({ where: { userId: teacher.id } })).toBe(1);
  });

  it('giáo viên không có lớp mở thì 404, quá 5 yêu cầu chờ thì 409', async () => {
    expect((await ask(student, other.id).expect(404)).body.error.code).toBe(
      'JOIN_REQUEST_TEACHER_NOT_FOUND',
    );
    for (let i = 0; i < 5; i += 1) {
      const extra = await createUser(`GV ${i}`, 'TEACHER');
      await prisma.classJoinRequest.create({ data: { teacherId: extra.id, userId: student.id } });
    }
    expect((await ask().expect(409)).body.error.code).toBe('JOIN_REQUEST_LIMIT');
  });
});
