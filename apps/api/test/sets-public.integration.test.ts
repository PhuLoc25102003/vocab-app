import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { ERROR_CODES, type Role } from '@vocab/shared';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { AccessTokenService } from '../src/common/auth/access-token.service';
import { PrismaService } from '../src/infrastructure/prisma/prisma.service';
import { createTestApp } from './support/app';
import { resetDatabase } from './support/database';

const BASE = '/api/v1/sets';

describe('xem bộ từ', () => {
  let app: NestFastifyApplication;
  let prisma: PrismaService;
  let owner: { id: string; token: string };
  let other: { id: string; token: string };
  let admin: { id: string; token: string };

  const createUser = async (email: string, role: Role = 'STUDENT') => {
    const user = await prisma.user.create({ data: { email, displayName: email, role } });
    return { id: user.id, token: await app.get(AccessTokenService).sign(user) };
  };
  const get = (path: string, token?: string) => {
    const call = request(app.getHttpServer()).get(`${BASE}${path}`);
    return token ? call.set('Authorization', `Bearer ${token}`) : call;
  };
  const seedSet = (title: string, extra: object = {}) =>
    prisma.studySet.create({ data: { ownerId: owner.id, title, ...extra } });
  const titles = (body: { data: { title: string }[] }) => body.data.map(({ title }) => title);

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
  });

  beforeEach(async () => {
    await resetDatabase(prisma);
    owner = await createUser('owner@example.com');
    other = await createUser('other@example.com');
    admin = await createUser('admin@example.com', 'ADMIN');
  });

  afterAll(async () => {
    await app.close();
  });

  describe('GET /sets/public', () => {
    it('khách chỉ thấy bộ công khai còn hoạt động, kèm tên chủ', async () => {
      await seedSet('Công khai', { visibility: 'PUBLIC' });
      await seedSet('Riêng tư');
      await seedSet('Lớp học', { visibility: 'CLASS' });
      await seedSet('Đã xoá', { visibility: 'PUBLIC', deletedAt: new Date() });

      const response = await get('/public').expect(200);

      expect(titles(response.body)).toEqual(['Công khai']);
      expect(response.body.meta.total).toBe(1);
      expect(response.body.data[0].owner).toEqual({
        displayName: 'owner@example.com',
        avatarUrl: null,
      });
      expect(JSON.stringify(response.body)).not.toContain('passwordHash');
    });

    it('ẩn bộ từ của tài khoản đã xoá', async () => {
      await seedSet('Công khai', { visibility: 'PUBLIC' });
      await prisma.user.update({ where: { id: owner.id }, data: { deletedAt: new Date() } });

      expect((await get('/public').expect(200)).body.data).toEqual([]);
    });

    it('tìm theo tên, không phân biệt hoa thường', async () => {
      await seedSet('Trái cây', { visibility: 'PUBLIC' });
      await seedSet('Động vật', { visibility: 'PUBLIC' });

      const response = await get(`/public?q=${encodeURIComponent('TRÁI')}`).expect(200);

      expect(titles(response.body)).toEqual(['Trái cây']);
    });

    it('tìm không dấu: "lop 6" ra "Lớp 6", đổi tên thì cột tìm theo kịp', async () => {
      const set = await seedSet('Lớp 6', { visibility: 'PUBLIC' });
      await seedSet('Lớp 7', { visibility: 'PUBLIC' });

      const found = await get(`/public?q=${encodeURIComponent('lop 6')}`).expect(200);
      expect(titles(found.body)).toEqual(['Lớp 6']);

      await prisma.studySet.update({ where: { id: set.id }, data: { title: 'Đề ôn tập' } });
      const renamed = await get(`/public?q=${encodeURIComponent('de on')}`).expect(200);
      expect(titles(renamed.body)).toEqual(['Đề ôn tập']);
    });

    it('từ chối từ khoá quá dài và sort không cho phép', async () => {
      await get(`/public?q=${'a'.repeat(101)}`).expect(400);
      await get('/public?sort=ownerId').expect(400);
    });

    it('lọc theo chủ đề và loại, trả kèm nhãn', async () => {
      await seedSet('Đồ ăn dễ', {
        visibility: 'PUBLIC',
        category: 'TOPIC',
        topic: 'food',
        level: 'EASY',
      });
      await seedSet('Tết', { visibility: 'PUBLIC', category: 'OCCASION', topic: 'holidays' });

      const food = await get('/public?topic=food').expect(200);
      expect(titles(food.body)).toEqual(['Đồ ăn dễ']);
      expect(food.body.data[0]).toMatchObject({ category: 'TOPIC', topic: 'food', level: 'EASY' });

      expect(titles((await get('/public?category=OCCASION').expect(200)).body)).toEqual(['Tết']);
    });

    it('lọc theo lớp lấy bộ đúng lớp và bộ chung có mức độ hợp lớp', async () => {
      await seedSet('Unit 1 lớp 6', { visibility: 'PUBLIC', grade: 6 });
      await seedSet('Unit 1 lớp 8', { visibility: 'PUBLIC', grade: 8 });
      await seedSet('Động vật vừa', { visibility: 'PUBLIC', level: 'MEDIUM' });
      await seedSet('Động vật khó', { visibility: 'PUBLIC', level: 'HARD' });

      const response = await get('/public?grade=6&sort=title').expect(200);

      expect(titles(response.body)).toEqual(['Động vật vừa', 'Unit 1 lớp 6']);
    });

    it('giáo trình trung tâm có khoảng lớp hiện ở mọi lớp trong khoảng', async () => {
      await seedSet('Fun for Starters 1', {
        visibility: 'PUBLIC',
        category: 'CENTER',
        grade: 2,
        gradeMax: 4,
        series: 'Fun for Starters',
      });

      expect(titles((await get('/public?grade=4').expect(200)).body)).toEqual([
        'Fun for Starters 1',
      ]);
      expect(titles((await get('/public?grade=5').expect(200)).body)).toEqual([]);
      const books = (await get('/public/series?grade=3').expect(200)).body.data;
      expect(books).toMatchObject([
        { name: 'Fun for Starters', grade: 2, gradeMax: 4, category: 'CENTER' },
      ]);
    });

    it('mở một sách: các bài cùng chủ, xếp theo số bài', async () => {
      const book = { visibility: 'PUBLIC', series: 'Tiếng Anh lớp 6', grade: 6 } as const;
      await seedSet('Unit 2', { ...book, seriesOrder: 2 });
      await seedSet('Unit 1', { ...book, seriesOrder: 1 });
      await prisma.studySet.create({
        data: { ownerId: other.id, title: 'Sách khác', ...book, seriesOrder: 1 },
      });

      const response = await get(
        `/public?series=${encodeURIComponent(book.series)}&ownerId=${owner.id}&sort=seriesOrder`,
      ).expect(200);

      expect(titles(response.body)).toEqual(['Unit 1', 'Unit 2']);
    });

    it('từ chối lớp, chủ đề, loại không hợp lệ', async () => {
      await get('/public?grade=13').expect(400);
      await get('/public?topic=spaceships').expect(400);
      await get('/public?category=BOOK').expect(400);
    });
  });

  describe('GET /sets/public/series', () => {
    it('gom bộ công khai theo chủ và tên sách, bỏ bộ riêng tư và bộ đã ẩn', async () => {
      const book = { series: 'Tiếng Anh lớp 6', grade: 6 } as const;
      await seedSet('Unit 1', {
        ...book,
        visibility: 'PUBLIC',
        seriesOrder: 1,
        coverImageUrl: 'https://example.com/1.webp',
      });
      await seedSet('Unit 2', { ...book, visibility: 'PUBLIC', seriesOrder: 2 });
      await seedSet('Nháp', { ...book, seriesOrder: 3 });
      await seedSet('Bị ẩn', {
        ...book,
        visibility: 'PUBLIC',
        seriesOrder: 4,
        hiddenAt: new Date(),
      });
      await seedSet('Starters', { visibility: 'PUBLIC', series: 'Cambridge Starters' });
      await seedSet('Lẻ', { visibility: 'PUBLIC' });

      const response = await get('/public/series').expect(200);

      expect(response.body).toEqual({
        data: [
          {
            ownerId: owner.id,
            ownerName: 'owner@example.com',
            name: 'Tiếng Anh lớp 6',
            setCount: 2,
            grade: 6,
            gradeMax: 6,
            category: null,
            coverImageUrl: 'https://example.com/1.webp',
          },
          {
            ownerId: owner.id,
            ownerName: 'owner@example.com',
            name: 'Cambridge Starters',
            setCount: 1,
            grade: null,
            gradeMax: null,
            category: null,
            coverImageUrl: null,
          },
        ],
        meta: { page: 1, limit: 20, total: 2 },
      });
      expect(
        (await get('/public/series?grade=6').expect(200)).body.data.map(
          ({ name }: { name: string }) => name,
        ),
      ).toEqual(['Tiếng Anh lớp 6']);
    });

    it('từ chối lớp không hợp lệ', async () => {
      await get('/public/series?grade=0').expect(400);
    });
  });

  describe('GET /sets/:id', () => {
    it('khách xem được bộ công khai kèm thẻ theo thứ tự', async () => {
      const { id } = await seedSet('Công khai', {
        visibility: 'PUBLIC',
        cardCount: 2,
        cards: {
          create: [
            { term: 'b', definition: 'hai', position: 1 },
            { term: 'a', definition: 'một', position: 0 },
          ],
        },
      });

      const response = await get(`/${id}`).expect(200);

      expect(response.body.data.owner).toEqual({
        displayName: 'owner@example.com',
        avatarUrl: null,
      });
      expect(response.body.data.cards.map(({ term }: { term: string }) => term)).toEqual([
        'a',
        'b',
      ]);
    });

    it.each(['PRIVATE', 'CLASS'])('bộ %s chỉ chủ và ADMIN xem được', async (visibility) => {
      const { id } = await seedSet('Riêng', { visibility });

      await get(`/${id}`, owner.token).expect(200);
      await get(`/${id}`, admin.token).expect(200);
      for (const token of [undefined, other.token]) {
        const response = await get(`/${id}`, token).expect(404);
        expect(response.body.error.code).toBe(ERROR_CODES.SET_NOT_FOUND);
      }
    });

    it('trả 404 khi bộ từ đã xoá, kể cả với chủ', async () => {
      const { id } = await seedSet('Đã xoá', { visibility: 'PUBLIC', deletedAt: new Date() });

      await get(`/${id}`, owner.token).expect(404);
      await get('/khong-co').expect(404);
    });

    it('trả 401 khi gửi token sai, để client refresh thay vì xem như khách', async () => {
      const { id } = await seedSet('Công khai', { visibility: 'PUBLIC' });

      await get(`/${id}`, 'token-sai').expect(401);
    });
  });
});
