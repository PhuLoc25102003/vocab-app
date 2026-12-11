import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { ERROR_CODES } from '@vocab/shared';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { AccessTokenService } from '../src/common/auth/access-token.service';
import { PrismaService } from '../src/infrastructure/prisma/prisma.service';
import { parseSuperAdminEmails } from '../src/modules/admin/admin-users.service';
import { createTestApp } from './support/app';
import { resetDatabase } from './support/database';

// ConfigModule đọc env lúc nạp AppModule, nên phải đặt trước mọi import.
vi.hoisted(() => {
  process.env.SUPER_ADMIN_EMAILS = ' Chu@Example.com , khac@example.com';
});

describe('parseSuperAdminEmails', () => {
  it('tách dấu phẩy, bỏ khoảng trắng, chữ thường, bỏ mục rỗng', () => {
    expect([...parseSuperAdminEmails(' A@x.com, ,b@X.com ')]).toEqual(['a@x.com', 'b@x.com']);
    expect(parseSuperAdminEmails('').size).toBe(0);
  });
});

describe('super admin và xoá hẳn tài khoản', () => {
  let app: NestFastifyApplication;
  let prisma: PrismaService;
  const ids: Record<'owner' | 'admin' | 'student', string> = { owner: '', admin: '', student: '' };
  const tokens: Record<'owner' | 'admin' | 'student', string> = {
    owner: '',
    admin: '',
    student: '',
  };

  const server = () => request(app.getHttpServer());
  const call = (method: 'patch' | 'delete' | 'get', who: keyof typeof tokens, path: string) =>
    server()[method](`/api/v1/admin/users${path}`).set('Authorization', `Bearer ${tokens[who]}`);

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
  });

  beforeEach(async () => {
    await resetDatabase(prisma);
    const make = async (key: keyof typeof ids, email: string, role: 'ADMIN' | 'STUDENT') => {
      const user = await prisma.user.create({ data: { email, displayName: key, role } });
      ids[key] = user.id;
      tokens[key] = await app.get(AccessTokenService).sign(user);
    };
    // Email lưu chữ thường, cấu hình viết hoa vẫn khớp.
    await make('owner', 'chu@example.com', 'ADMIN');
    await make('admin', 'admin@example.com', 'ADMIN');
    await make('student', 'hoc@example.com', 'STUDENT');
  });

  afterAll(async () => {
    await app.close();
  });

  it('danh sách đánh dấu super admin', async () => {
    const { body } = await call('get', 'admin', '?sort=email').expect(200);
    const flags = Object.fromEntries(
      body.data.map((u: { email: string; isSuperAdmin: boolean }) => [u.email, u.isSuperAdmin]),
    );
    expect(flags).toEqual({
      'admin@example.com': false,
      'chu@example.com': true,
      'hoc@example.com': false,
    });
  });

  it('admin khác không đổi vai trò, khoá hay xoá được super admin', async () => {
    const role = await call('patch', 'admin', `/${ids.owner}/role`)
      .send({ role: 'STUDENT' })
      .expect(403);
    expect(role.body.error.code).toBe(ERROR_CODES.SUPER_ADMIN_PROTECTED);
    await call('patch', 'admin', `/${ids.owner}/lock`).send({ reason: 'thử' }).expect(403);
    await call('delete', 'admin', `/${ids.owner}`).expect(403);
    const owner = await prisma.user.findUniqueOrThrow({ where: { id: ids.owner } });
    expect(owner).toMatchObject({ role: 'ADMIN', lockedAt: null });
  });

  it('cột isSuperAdmin trong database cũng bảo vệ tài khoản', async () => {
    await prisma.user.update({ where: { id: ids.student }, data: { isSuperAdmin: true } });
    const { body } = await call('get', 'admin', '?q=hoc@').expect(200);
    expect(body.data[0]).toMatchObject({ id: ids.student, isSuperAdmin: true });
    const role = await call('patch', 'owner', `/${ids.student}/role`)
      .send({ role: 'TEACHER' })
      .expect(403);
    expect(role.body.error.code).toBe(ERROR_CODES.SUPER_ADMIN_PROTECTED);
    await call('delete', 'owner', `/${ids.student}`).expect(403);
  });

  it('admin thường đổi được vai trò của admin khác, super admin đổi được của mọi người', async () => {
    await call('patch', 'admin', `/${ids.student}/role`).send({ role: 'TEACHER' }).expect(200);
    const { body } = await call('patch', 'owner', `/${ids.admin}/role`)
      .send({ role: 'STUDENT' })
      .expect(200);
    expect(body.data).toMatchObject({ id: ids.admin, role: 'STUDENT', isSuperAdmin: false });
  });

  it('xoá hẳn tài khoản kèm dữ liệu, không tự xoá mình, học sinh không gọi được', async () => {
    await prisma.studySet.create({
      data: { ownerId: ids.student, title: 'Bộ rác', cards: { create: [] } },
    });
    await call('delete', 'student', `/${ids.admin}`).expect(403);
    const self = await call('delete', 'admin', `/${ids.admin}`).expect(422);
    expect(self.body.error.code).toBe(ERROR_CODES.CANNOT_DELETE_SELF);

    await call('delete', 'admin', `/${ids.student}`).expect(204);
    expect(await prisma.user.findUnique({ where: { id: ids.student } })).toBeNull();
    expect(await prisma.studySet.count({ where: { ownerId: ids.student } })).toBe(0);
    const again = await call('delete', 'admin', `/${ids.student}`).expect(404);
    expect(again.body.error.code).toBe(ERROR_CODES.USER_NOT_FOUND);
  });
});
