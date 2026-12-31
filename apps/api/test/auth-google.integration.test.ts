import type { ConfigService } from '@nestjs/config';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { ERROR_CODES } from '@vocab/shared';
import { OAuth2Client, type LoginTicket, type TokenPayload } from 'google-auth-library';
import request from 'supertest';
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
  type MockInstance,
} from 'vitest';
import type { Env } from '../src/config/env';
import { PrismaService } from '../src/infrastructure/prisma/prisma.service';
import { GoogleIdentityService } from '../src/modules/auth/google-identity.service';
import { createTestApp } from './support/app';
import { resetDatabase } from './support/database';

const GOOGLE_USER = {
  sub: 'google-sub-1',
  email: 'an@example.com',
  email_verified: true,
  name: 'An Nguyễn',
  picture: 'https://lh3.googleusercontent.com/a/anh-cu',
};

describe('POST /auth/google', () => {
  let app: NestFastifyApplication;
  let prisma: PrismaService;
  let verifyIdToken: MockInstance;
  let ipCounter = 0;
  let ip: string;

  const signInWith = (payload: Partial<TokenPayload>) => {
    verifyIdToken.mockResolvedValue({
      getPayload: () => payload,
    } as unknown as LoginTicket);
  };
  const postAuth = (path: string, body: object) =>
    request(app.getHttpServer()).post(`/api/v1/auth/${path}`).set('X-Forwarded-For', ip).send(body);
  const post = (body: object = { credential: 'google-id-token' }) => postAuth('google', body);
  const getMe = (token: string) =>
    request(app.getHttpServer()).get('/api/v1/users/me').set('Authorization', `Bearer ${token}`);

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
  });

  beforeEach(async () => {
    await resetDatabase(prisma);
    ipCounter += 1;
    ip = `10.1.0.${ipCounter}`;
    verifyIdToken = vi.spyOn(OAuth2Client.prototype, 'verifyIdToken');
    signInWith(GOOGLE_USER);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  afterAll(async () => {
    await app.close();
  });

  it('tạo tài khoản học sinh lần đầu và mở phiên đăng nhập', async () => {
    const response = await post({ credential: 'google-id-token', role: 'ADMIN' }).expect(200);

    expect(verifyIdToken).toHaveBeenCalledWith({
      idToken: 'google-id-token',
      audience: 'test-google-client-id',
    });
    expect(response.body.data.user).toMatchObject({
      email: GOOGLE_USER.email,
      displayName: GOOGLE_USER.name,
      role: 'STUDENT',
    });
    expect(response.body.data.accessToken).toEqual(expect.any(String));
    expect(response.headers['set-cookie']?.[0]).toContain('refresh_token=');

    const user = await prisma.user.findUniqueOrThrow({ where: { email: GOOGLE_USER.email } });
    expect(user).toMatchObject({ googleId: GOOGLE_USER.sub, passwordHash: null });
  });

  it('các lần sau nhận ra người dùng theo Google ID, kể cả khi đổi email', async () => {
    const first = await post().expect(200);
    signInWith({ ...GOOGLE_USER, email: 'moi@example.com', name: 'Tên mới' });

    const second = await post().expect(200);

    expect(second.body.data.user).toEqual(first.body.data.user);
    expect(await prisma.user.count()).toBe(1);
  });

  it('lưu ảnh Google, cập nhật khi ảnh đổi, ảnh tự tải vẫn được ưu tiên', async () => {
    const first = await post().expect(200);
    expect(first.body.data.user.avatarUrl).toBe(GOOGLE_USER.picture);

    const newPicture = 'https://lh3.googleusercontent.com/a/anh-moi';
    signInWith({ ...GOOGLE_USER, picture: newPicture });
    expect((await post().expect(200)).body.data.user.avatarUrl).toBe(newPicture);

    const custom = 'https://res.cloudinary.com/demo/image/upload/cards/u/anh.webp';
    await prisma.user.update({ where: { email: GOOGLE_USER.email }, data: { avatarUrl: custom } });
    signInWith({ ...GOOGLE_USER, picture: 'http://khong-an-toan.example/anh' });
    const third = await post().expect(200);

    expect(third.body.data.user.avatarUrl).toBe(custom);
    const user = await prisma.user.findUniqueOrThrow({ where: { email: GOOGLE_USER.email } });
    expect(user.googleAvatarUrl).toBeNull();
  });

  it('gộp vào tài khoản mật khẩu cùng email và huỷ mật khẩu, phiên cũ', async () => {
    const password = 'mat-khau-dai';
    const email = GOOGLE_USER.email;
    await postAuth('register', { email, password, displayName: 'Chủ cũ' }).expect(202);
    const oldLogin = await postAuth('login', { email, password }).expect(200);
    const { user: oldUser, accessToken } = oldLogin.body.data;
    const oldCookie = oldLogin.headers['set-cookie']?.[0]?.split(';')[0] ?? '';
    await prisma.studySet.create({ data: { ownerId: oldUser.id, title: 'Bộ từ cũ' } });

    const response = await post().expect(200);

    expect(response.body.data.user).toEqual({ ...oldUser, avatarUrl: GOOGLE_USER.picture });
    const user = await prisma.user.findUniqueOrThrow({ where: { id: oldUser.id } });
    expect(user).toMatchObject({ googleId: GOOGLE_USER.sub, passwordHash: null });
    expect(await prisma.studySet.count({ where: { ownerId: oldUser.id } })).toBe(1);
    expect(await prisma.user.count()).toBe(1);

    await postAuth('login', { email, password }).expect(401);
    await postAuth('refresh', {}).set('Cookie', oldCookie).expect(401);
    await getMe(accessToken).expect(401);
    await getMe(response.body.data.accessToken).expect(200);
  });

  it('từ chối khi email đã gắn với Google ID khác', async () => {
    const before = await prisma.user.create({
      data: { email: GOOGLE_USER.email, displayName: 'Chủ cũ', googleId: 'google-sub-khac' },
    });

    const response = await post().expect(409);

    expect(response.body.error.code).toBe(ERROR_CODES.GOOGLE_EMAIL_IN_USE);
    expect(response.headers['set-cookie']).toBeUndefined();
    expect(await prisma.user.findUniqueOrThrow({ where: { id: before.id } })).toEqual(before);
  });

  it('dùng phần trước @ của email khi tên Google không hợp lệ', async () => {
    signInWith({ ...GOOGLE_USER, name: 'x'.repeat(101) });

    const response = await post().expect(200);

    expect(response.body.data.user.displayName).toBe('an');
  });

  it.each([
    ['email chưa xác minh', { ...GOOGLE_USER, email_verified: false }],
    ['thiếu email', { ...GOOGLE_USER, email: undefined }],
    ['thiếu Google ID', { ...GOOGLE_USER, sub: '' }],
  ])('trả 401 khi %s', async (_name, payload) => {
    signInWith(payload);

    const response = await post().expect(401);

    expect(response.body.error.code).toBe(ERROR_CODES.GOOGLE_TOKEN_INVALID);
    expect(await prisma.user.count()).toBe(0);
  });

  it('trả 401 khi Google từ chối token', async () => {
    verifyIdToken.mockRejectedValue(
      new Error('Wrong recipient, payload audience != requiredAudience'),
    );

    const response = await post().expect(401);

    expect(response.body.error.code).toBe(ERROR_CODES.GOOGLE_TOKEN_INVALID);
  });

  it('trả 503 khi không tải được khoá của Google', async () => {
    verifyIdToken.mockRejectedValue(
      new Error('Failed to retrieve verification certificates: network'),
    );

    const response = await post().expect(503);

    expect(response.body.error.code).toBe(ERROR_CODES.SERVICE_UNAVAILABLE);
  });

  it('từ chối body sai và không gọi Google', async () => {
    await post({}).expect(400);
    await post({ credential: 'x'.repeat(4097) }).expect(400);

    expect(verifyIdToken).not.toHaveBeenCalled();
  });

  it('từ chối nguồn gửi không được phép', async () => {
    await post().set('Origin', 'https://web-la.example').expect(403);

    expect(verifyIdToken).not.toHaveBeenCalled();
  });

  it('giới hạn số lần gọi theo IP', async () => {
    for (let attempt = 0; attempt < 20; attempt += 1) {
      await post().expect(200);
    }

    await post().expect(429);
  });

  it('trả 503 khi chưa cấu hình Client ID', async () => {
    const config = { get: () => '' } as unknown as ConfigService<Env, true>;

    await expect(new GoogleIdentityService(config).verify('token')).rejects.toMatchObject({
      response: { code: ERROR_CODES.SERVICE_UNAVAILABLE },
    });
    expect(verifyIdToken).not.toHaveBeenCalled();
  });

  describe('POST /auth/google/redirect', () => {
    const redirect = (form: Record<string, string>, nonce?: string) => {
      const call = request(app.getHttpServer())
        .post('/api/v1/auth/google/redirect')
        .set('X-Forwarded-For', ip)
        .set('Origin', 'https://accounts.google.com')
        .type('form')
        .send(form);
      return nonce ? call.set('Cookie', `google_nonce=${nonce}`) : call;
    };
    const queryOf = (location: string) => new URL(location, 'http://web.test').searchParams;

    it('nonce khớp thì mở phiên, đặt cookie refresh và chuyển về trang đăng nhập để web lấy phiên', async () => {
      signInWith({ ...GOOGLE_USER, nonce: 'n-1' });

      const response = await redirect({ credential: 'google-id-token' }, 'n-1').expect(303);

      const query = queryOf(response.headers.location ?? '');
      expect(response.headers.location).toMatch(/\/login\?/);
      expect(query.get('google')).toBe('done');
      const cookies = [response.headers['set-cookie'] ?? []].flat().join(';');
      expect(cookies).toContain('refresh_token=');
      expect(cookies).toContain('google_nonce=;');
    });

    it('từ chối khi thiếu cookie nonce hoặc nonce không khớp', async () => {
      signInWith({ ...GOOGLE_USER, nonce: 'n-1' });

      for (const nonce of [undefined, 'khac']) {
        const response = await redirect({ credential: 'google-id-token' }, nonce).expect(303);
        expect(queryOf(response.headers.location ?? '').get('google_error')).toBe(
          ERROR_CODES.GOOGLE_TOKEN_INVALID,
        );
        expect([response.headers['set-cookie'] ?? []].flat().join(';')).not.toContain(
          'refresh_token=',
        );
      }
      expect(await prisma.user.count()).toBe(0);
    });

    it('body sai cũng chuyển về trang đăng nhập kèm mã lỗi', async () => {
      const response = await redirect({}, 'n-1').expect(303);

      expect(queryOf(response.headers.location ?? '').get('google_error')).toBe(
        ERROR_CODES.GOOGLE_TOKEN_INVALID,
      );
      expect(verifyIdToken).not.toHaveBeenCalled();
    });
  });
});
