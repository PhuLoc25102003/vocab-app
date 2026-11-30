import { describe, expect, it, vi } from 'vitest';
import { parseCatalogArgs, runCatalog, toCatalogInput } from '../src/cli/apply-catalog';
import { tagsForTitle } from '../src/cli/catalog/existing-tags';
import { CATALOG_SETS } from '../src/cli/catalog/topic-sets';
import type { CatalogRepository } from '../src/modules/sets/catalog.repository';

describe('tagsForTitle', () => {
  it('gắn bài trong sách theo lớp, tên sách và số bài', () => {
    expect(tagsForTitle('Unit 11 Our greener world Tiếng Anh lớp 6')).toEqual({
      category: 'TEXTBOOK',
      topic: 'environment',
      level: null,
      grade: 6,
      series: 'Tiếng Anh lớp 6',
      seriesOrder: 11,
    });
  });

  it('bài Starter đứng đầu Family and Friends 1, sách cho lớp nhỏ', () => {
    expect(tagsForTitle('Starter Hello! Family and Friends 1')).toMatchObject({
      level: 'EASY',
      grade: null,
      series: 'Family and Friends 1',
      seriesOrder: 1,
    });
    expect(tagsForTitle('Unit 3 This is my nose! Family and Friends 1')).toMatchObject({
      topic: 'body',
      seriesOrder: 4,
    });
  });

  it('gắn bộ ôn thi Starters và bộ nền tảng', () => {
    expect(tagsForTitle('Animal FUN FOR STARTERS')).toMatchObject({
      category: 'EXAM',
      topic: 'animals',
      series: 'Cambridge Starters',
    });
    expect(tagsForTitle('Irregular Verbs nền tảng lớp 8')).toMatchObject({
      topic: 'basics',
      grade: 8,
      series: 'Nền tảng lớp 8',
    });
  });

  it('bỏ qua bộ ôn riêng không theo mẫu', () => {
    expect(tagsForTitle('Từ chưa thuộc ngày 25/11')).toBeNull();
  });
});

describe('bộ từ mẫu', () => {
  it('đủ 28 bộ, mỗi bộ 15 đến 20 từ, không trùng tên và không trùng từ trong một bộ', () => {
    expect(CATALOG_SETS).toHaveLength(28);
    expect(new Set(CATALOG_SETS.map(({ title }) => title)).size).toBe(28);
    for (const set of CATALOG_SETS) {
      expect(set.cards.length).toBeGreaterThanOrEqual(15);
      expect(set.cards.length).toBeLessThanOrEqual(20);
      const terms = set.cards.map(([term]) => term.toLowerCase());
      expect(new Set(terms).size, set.title).toBe(terms.length);
    }
  });

  it('ảnh bìa là ảnh của thẻ đầu tiên có ảnh', () => {
    const input = toCatalogInput(CATALOG_SETS[0]!);
    const firstImage = input.cards.find((card) => card.imageUrl)?.imageUrl ?? null;
    expect(input.coverImageUrl).toBe(firstImage);
  });
});

describe('runCatalog', () => {
  const repo = (owned: { title: string; category?: string | null }[]) => {
    const fake = {
      findOwnedSets: vi.fn().mockResolvedValue(
        owned.map((set, index) => ({
          id: `s${index}`,
          title: set.title,
          category: set.category ?? null,
          topic: null,
          level: null,
          grade: null,
          series: null,
        })),
      ),
      tagIfUntagged: vi.fn().mockResolvedValue(true),
      createPublicSet: vi.fn().mockResolvedValue({ id: 'new' }),
    };
    return fake as typeof fake & CatalogRepository;
  };

  it('chạy thử không ghi gì', async () => {
    const fake = repo([{ title: 'Unit 1 My new school Tiếng Anh lớp 6' }]);

    const report = await runCatalog(fake, 'admin', false);

    expect(report.tagged).toEqual(['Unit 1 My new school Tiếng Anh lớp 6']);
    expect(report.created).toHaveLength(28);
    expect(fake.tagIfUntagged).not.toHaveBeenCalled();
    expect(fake.createPublicSet).not.toHaveBeenCalled();
  });

  it('không đè nhãn đã có và không tạo lại bộ trùng tên', async () => {
    const fake = repo([
      { title: 'Unit 1 My new school Tiếng Anh lớp 6', category: 'TOPIC' },
      { title: 'Tết Nguyên Đán' },
    ]);

    const report = await runCatalog(fake, 'admin', true);

    expect(fake.tagIfUntagged).not.toHaveBeenCalled();
    expect(report.skipped).toEqual(['Tết Nguyên Đán']);
    expect(fake.createPublicSet).toHaveBeenCalledTimes(27);
  });
});

describe('parseCatalogArgs', () => {
  it('cần đúng một email, --write là tuỳ chọn', () => {
    expect(parseCatalogArgs(['admin@example.com', '--write'])).toEqual({
      ok: true,
      email: 'admin@example.com',
      write: true,
    });
    expect(parseCatalogArgs([]).ok).toBe(false);
    expect(parseCatalogArgs(['khong-phai-email']).ok).toBe(false);
  });
});
