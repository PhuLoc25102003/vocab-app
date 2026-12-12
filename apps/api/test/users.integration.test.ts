import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { ERROR_CODES } from '@vocab/shared';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../src/infrastructure/prisma/prisma.service';
import { createTestApp } from './support/app';
import { resetDatabase } from './support/database';

// ConfigModule đọc env khi nạp AppModule, nên phải đặt trước mọi import.
const { CLOUD_URL } = vi.hoisted(() => {
  process.env.CLOUDINARY_CLOUD_NAME = 'vocab-demo';
  return { CLOUD_URL: 'https://res.cloudinary.com/vocab-demo/image/upload' };
});

const account = { email: 'an@example.com', password: 'mat-khau-dai', displayName: 'An' };
const newPassword = 'mat-khau-moi-dai';

describe('tài khoản', () => {
  let app: NestFastifyApplication;
  let prisma: PrismaService;
  let ipCounter = 0;
  let ip: string;
  let accessToken: string;
  let refreshToken: string;

  const server = () => request(app.getHttpServer());
  const auth = (path: string) => server().post(`/api/v1/auth/${path}`).set('X-Forwarded-For', ip);
  const me = (method: 'get' | 'patch' | 'delete', token = accessToken) =>
    server()[method]('/api/v1/users/me').set('Authorization', `Bearer ${token}`);
  const refreshCookie = (headers: Record<string, unknown>) => {
    const cookies = (headers['set-cookie'] as string[] | undefined) ?? [];
    const cookie = cookies.find((value) => value.startsWith('refresh_token=')) ?? '';
    return cookie.slice('refresh_token='.length, cookie.indexOf(';'));
  };
  const login = async (password = account.password) => {
    const response = await auth('login').send({ email: account.email, password }).expect(200);
    return {
      accessToken: response.body.data.accessToken as string,
      refreshToken: refreshCookie(response.headers),
    };
  };
  const refresh = (token: string) => auth('refresh').set('Cookie', `refresh_token=${token}`);

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
  });

  beforeEach(async () => {
    await resetDatabase(prisma);
    ipCounter += 1;
    ip = `10.3.0.${ipCounter}`;
    await auth('register').send(account).expect(202);
    ({ accessToken, refreshToken } = await login());
  });

  afterAll(async () => {
    await app.close();
    delete process.env.CLOUDINARY_CLOUD_NAME;
  });

  it('cần đăng nhập', async () => {
    await server().get('/api/v1/users/me').expect(401);
    await server().patch('/api/v1/users/me').send({ displayName: 'B' }).expect(401);
    await server().delete('/api/v1/users/me').send({}).expect(401);
  });

  it('GET /users/me trả thông tin tài khoản, không có dữ liệu nhạy cảm', async () => {
    const response = await me('get').expect(200);

    expect(response.body).toEqual({
      data: {
        user: {
          id: expect.any(String),
          email: account.email,
          displayName: 'An',
          role: 'STUDENT',
          avatarUrl: null,
          hasPassword: true,
          hasCustomAvatar: false,
          grade: null,
        },
      },
    });
  });

  describe('PATCH /users/me', () => {
    it('sửa tên, giữ nguyên phiên và không nhận email hay role', async () => {
      const response = await me('patch')
        .send({ displayName: '  Bình  ', role: 'ADMIN', email: 'x@example.com' })
        .expect(200);

      expect(response.body.data.user).toMatchObject({
        displayName: 'Bình',
        role: 'STUDENT',
        email: account.email,
      });
      expect(response.body.data).not.toHaveProperty('accessToken');
      await me('get').expect(200);
    });

    it.each([
      ['không có thay đổi', {}],
      ['mật khẩu mới thiếu mật khẩu hiện tại', { newPassword }],
      ['mật khẩu mới quá ngắn', { currentPassword: account.password, newPassword: 'ngan' }],
    ])('trả 400 khi %s', async (_name, body) => {
      const response = await me('patch').send(body).expect(400);
      expect(response.body.error.code).toBe(ERROR_CODES.VALIDATION_ERROR);
    });

    it('trả 422 và không đổi gì khi mật khẩu hiện tại sai', async () => {
      const response = await me('patch')
        .send({ currentPassword: 'sai-mat-khau', newPassword, displayName: 'Bình' })
        .expect(422);

      expect(response.body.error.code).toBe(ERROR_CODES.WRONG_PASSWORD);
      expect((await me('get').expect(200)).body.data.user.displayName).toBe('An');
      await login();
    });

    it('đổi mật khẩu kết thúc mọi phiên cũ và cấp phiên mới', async () => {
      const otherDevice = await login();

      const response = await me('patch')
        .send({ currentPassword: account.password, newPassword })
        .expect(200);

      await me('get', accessToken).expect(401);
      await me('get', otherDevice.accessToken).expect(401);
      await refresh(refreshToken).expect(401);
      await refresh(otherDevice.refreshToken).expect(401);
      await me('get', response.body.data.accessToken as string).expect(200);
      await refresh(refreshCookie(response.headers)).expect(200);
      await auth('login').send({ email: account.email, password: account.password }).expect(401);
      await login(newPassword);
    });

    it('chọn và bỏ chọn lớp đang học', async () => {
      await me('patch').send({ grade: 6 }).expect(200);
      expect((await me('get').expect(200)).body.data.user.grade).toBe(6);

      await me('patch').send({ grade: null }).expect(200);
      expect((await me('get').expect(200)).body.data.user.grade).toBeNull();

      await me('patch').send({ grade: 13 }).expect(400);
    });

    it('đặt và gỡ ảnh đại diện tự tải, phiên làm mới cũng trả ảnh', async () => {
      const userId = (await me('get').expect(200)).body.data.user.id as string;
      const avatarUrl = `${CLOUD_URL}/cards/${userId}/anh.webp`;

      const response = await me('patch').send({ avatarUrl }).expect(200);

      expect(response.body.data.user).toMatchObject({ avatarUrl, displayName: 'An' });
      expect((await me('get').expect(200)).body.data.user).toMatchObject({
        avatarUrl,
        hasCustomAvatar: true,
      });
      const refreshed = await refresh(refreshToken).expect(200);
      expect(refreshed.body.data.user.avatarUrl).toBe(avatarUrl);

      await me('patch').send({ avatarUrl: null }).expect(200);
      expect((await me('get').expect(200)).body.data.user).toMatchObject({
        avatarUrl: null,
        hasCustomAvatar: false,
      });
    });

    it.each([
      ['ảnh của người khác', `${CLOUD_URL}/cards/nguoi-khac/anh.webp`],
      ['ảnh ngoài kho', 'https://images.unsplash.com/photo-1'],
      ['đường dẫn có ..', `${CLOUD_URL}/cards/ID/../nguoi-khac/anh.webp`],
    ])('trả 400 khi ảnh đại diện là %s', async (_name, url) => {
      const userId = (await me('get').expect(200)).body.data.user.id as string;

      const response = await me('patch')
        .send({ avatarUrl: url.replace('ID', userId) })
        .expect(400);

      expect(response.body.error.code).toBe(ERROR_CODES.CARD_IMAGE_INVALID);
      expect((await me('get').expect(200)).body.data.user.avatarUrl).toBeNull();
    });

    it('giới hạn 5 lần mỗi phút cho mỗi tài khoản', async () => {
      for (let attempt = 1; attempt <= 5; attempt += 1) {
        await me('patch')
          .send({ displayName: `Tên ${attempt}` })
          .expect(200);
      }

      const response = await me('patch').send({ displayName: 'Tên 6' }).expect(429);

      expect(response.body.error.code).toBe(ERROR_CODES.TOO_MANY_REQUESTS);
    });
  });

  describe('DELETE /users/me', () => {
    it('trả 422 và giữ tài khoản khi mật khẩu sai hoặc thiếu', async () => {
      await me('delete').send({ password: 'sai-mat-khau' }).expect(422);
      await me('delete').send({}).expect(422);

      expect(await prisma.user.count()).toBe(1);
    });

    it('xoá hẳn tài khoản và dữ liệu, không đụng người dùng khác', async () => {
      const user = await prisma.user.findUniqueOrThrow({ where: { email: account.email } });
      const other = await prisma.user.create({
        data: { email: 'b@example.com', displayName: 'B' },
      });
      const mine = await prisma.studySet.create({ data: { ownerId: user.id, title: 'Của tôi' } });
      const theirs = await prisma.studySet.create({ data: { ownerId: other.id, title: 'Khác' } });
      await prisma.studySession.create({
        data: { userId: user.id, setId: theirs.id, mode: 'FLASHCARD' },
      });

      const response = await me('delete').send({ password: account.password }).expect(204);

      expect(response.headers['set-cookie']?.[0]).toMatch(/Expires=Thu, 01 Jan 1970/i);
      expect(await prisma.user.findUnique({ where: { id: user.id } })).toBeNull();
      expect(await prisma.studySet.findUnique({ where: { id: mine.id } })).toBeNull();
      expect(await prisma.refreshSession.count()).toBe(0);
      expect(await prisma.studySession.count()).toBe(0);
      expect(await prisma.studySet.findUnique({ where: { id: theirs.id } })).not.toBeNull();
      await me('get').expect(401);
      await refresh(refreshToken).expect(401);
    });

    it('tài khoản không có mật khẩu xoá được mà không cần xác nhận', async () => {
      await prisma.user.update({ where: { email: account.email }, data: { passwordHash: null } });

      await me('delete').send({}).expect(204);

      expect(await prisma.user.count()).toBe(0);
    });
  });

  describe('tự bật tài khoản giáo viên', () => {
    const teacher = (token = accessToken) =>
      server().post('/api/v1/users/me/teacher').set('Authorization', `Bearer ${token}`);

    it('học sinh tự bật tài khoản giáo viên và tạo lớp được ngay', async () => {
      await server()
        .post('/api/v1/classes')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'Lớp 6A' })
        .expect(403);
      const { body } = await teacher().expect(200);
      expect(body.data.user).toMatchObject({ email: account.email, role: 'TEACHER' });
      await server()
        .post('/api/v1/classes')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'Lớp 6A' })
        .expect(201);
    });

    it('học sinh đang ở trong lớp thì giữ vai trò, rời lớp rồi mới bật được', async () => {
      const student = await prisma.user.findUniqueOrThrow({ where: { email: account.email } });
      const owner = await prisma.user.create({
        data: { email: 'co-lan@example.com', displayName: 'Cô Lan', role: 'TEACHER' },
      });
      const klass = await prisma.class.create({
        data: { teacherId: owner.id, name: 'Lớp 6A', joinCode: 'ABC234' },
      });
      await prisma.classMember.create({ data: { classId: klass.id, userId: student.id } });

      const { body } = await teacher().expect(409);
      expect(body.error.code).toBe('STUDENT_IN_CLASS');
      const unchanged = await prisma.user.findUniqueOrThrow({ where: { id: student.id } });
      expect(unchanged.role).toBe('STUDENT');

      await prisma.classMember.deleteMany({ where: { userId: student.id } });
      await teacher().expect(200);
    });

    it('giáo viên và ADMIN bấm lại thì giữ nguyên vai trò', async () => {
      await teacher().expect(200);
      const again = await teacher().expect(200);
      expect(again.body.data.user.role).toBe('TEACHER');
      await prisma.user.update({ where: { email: account.email }, data: { role: 'ADMIN' } });
      const admin = await teacher().expect(200);
      expect(admin.body.data.user.role).toBe('ADMIN');
    });

    it('chưa đăng nhập trả 401', async () => {
      await server().post('/api/v1/users/me/teacher').expect(401);
    });
  });
});
