import { afterEach, describe, expect, it, vi } from 'vitest';
import { robotsRules, sitemapEntries } from './seo';
import { siteUrl } from './site';

vi.mock('next/cache', () => ({ cacheLife: vi.fn() }));

describe('SEO', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('dùng tên miền riêng khi có, bỏ dấu / cuối', () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://nhotu.vn/');
    expect(siteUrl()).toBe('https://nhotu.vn');
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', '');
    vi.stubEnv('VERCEL_PROJECT_PRODUCTION_URL', 'vocab.vercel.app');
    expect(siteUrl()).toBe('https://vocab.vercel.app');
  });

  it('robots chặn trang riêng của người dùng và trỏ tới sitemap', () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://nhotu.vn');
    const robots = robotsRules();
    const rule = Array.isArray(robots.rules) ? robots.rules[0] : robots.rules;
    expect(rule?.allow).toBe('/');
    expect(rule?.disallow).toEqual(expect.arrayContaining(['/dashboard', '/sets', '/admin']));
    expect(robots.sitemap).toBe('https://nhotu.vn/sitemap.xml');
  });

  it('sitemap có trang tĩnh và bộ từ công khai, API lỗi vẫn có trang tĩnh', async () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://nhotu.vn');
    vi.stubEnv('API_INTERNAL_URL', 'https://api.example.com/api/v1');
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            data: [{ id: 's1', updatedAt: '2026-12-01T00:00:00.000Z' }],
            meta: { totalPages: 1 },
          }),
        ),
      ),
    );
    const urls = (await sitemapEntries()).map(({ url }) => url);
    expect(urls).toContain('https://nhotu.vn');
    expect(urls).toContain('https://nhotu.vn/public/explore');
    expect(urls).toContain('https://nhotu.vn/public/sets/s1');

    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('down')));
    expect((await sitemapEntries()).length).toBeGreaterThanOrEqual(6);
  });
});
