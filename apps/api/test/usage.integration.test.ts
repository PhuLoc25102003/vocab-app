import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { AccessTokenService } from '../src/common/auth/access-token.service';
import { PrismaService } from '../src/infrastructure/prisma/prisma.service';
import { createTestApp } from './support/app';
import { resetDatabase } from './support/database';

describe('sự kiện sử dụng đợt thử giáo viên (issue #501)', () => {
  let app: NestFastifyApplication;
  let prisma: PrismaService;
  let token: string;
  let userId: string;

  const post = (body: object, auth = true) => {
    const req = request(app.getHttpServer()).post('/api/v1/usage-events').send(body);
    return auth ? req.set('Authorization', `Bearer ${token}`) : req;
  };

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
  });

  beforeEach(async () => {
    await resetDatabase(prisma);
    const user = await prisma.user.create({
      data: { email: 'hs@example.com', displayName: 'HS' },
    });
    userId = user.id;
    token = await app.get(AccessTokenService).sign(user);
  });

  afterAll(async () => {
    await app.close();
  });

  it('ghi EXPORT_XLSX trả 204, loại chỉ API được ghi thì 400, chưa đăng nhập 401', async () => {
    await post({ type: 'EXPORT_XLSX' }).expect(204);
    await post({ type: 'BECOME_TEACHER' }).expect(400);
    await post({ type: 'PRINT_REPORT' }, false).expect(401);
    expect(await prisma.usageEvent.count({ where: { userId } })).toBe(1);
  });

  it('bật tài khoản giáo viên ghi một sự kiện, bật lại không ghi thêm', async () => {
    const become = () =>
      request(app.getHttpServer())
        .post('/api/v1/users/me/teacher')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);
    await become();
    await become();
    expect(await prisma.usageEvent.count({ where: { type: 'BECOME_TEACHER' } })).toBe(1);
  });

  it('thống kê admin đếm giáo viên có từ 2 lớp và sĩ số trung vị', async () => {
    const admin = await prisma.user.create({
      data: { email: 'ad@example.com', displayName: 'AD', role: 'ADMIN' },
    });
    const teacher = await prisma.user.create({
      data: { email: 'gv@example.com', displayName: 'GV', role: 'TEACHER' },
    });
    const [a, b] = await Promise.all(
      ['U1A001', 'U1B001'].map((joinCode) =>
        prisma.class.create({ data: { teacherId: teacher.id, name: joinCode, joinCode } }),
      ),
    );
    await prisma.classMember.createMany({
      data: [
        { classId: a!.id, userId },
        { classId: a!.id, userId: admin.id },
        { classId: b!.id, userId },
      ],
    });
    await post({ type: 'PRINT_REPORT' }).expect(204);
    const { body } = await request(app.getHttpServer())
      .get('/api/v1/admin/stats')
      .set('Authorization', `Bearer ${await app.get(AccessTokenService).sign(admin)}`)
      .expect(200);
    expect(body.data.usage).toMatchObject({
      teachers: 1,
      teachersWithTwoClasses: 1,
      medianClassSize: 2,
      events30d: [{ type: 'PRINT_REPORT', count: 1, users: 1 }],
    });
  });
});
