import type { MetadataRoute } from 'next';
import { cacheLife } from 'next/cache';
import { siteUrl } from './site';

/** Trang riêng của người dùng: không cho công cụ tìm kiếm vào. */
export const PRIVATE_PATHS = [
  '/account',
  '/admin',
  '/classes',
  '/dashboard',
  '/explore',
  '/leaderboard',
  '/report',
  '/review',
  '/sets',
  '/api/',
  '/reset-password',
  '/unsubscribe',
  '/public/sets/*/study/',
];

export function robotsRules(): MetadataRoute.Robots {
  const base = siteUrl();
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: PRIVATE_PATHS }],
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}

const STATIC_PAGES: {
  path: string;
  priority: number;
  changeFrequency: 'daily' | 'weekly' | 'monthly';
}[] = [
  { path: '/', priority: 1, changeFrequency: 'weekly' },
  { path: '/public/explore', priority: 0.9, changeFrequency: 'daily' },
  { path: '/teachers', priority: 0.9, changeFrequency: 'monthly' },
  { path: '/register', priority: 0.6, changeFrequency: 'monthly' },
  { path: '/login', priority: 0.4, changeFrequency: 'monthly' },
  { path: '/privacy', priority: 0.2, changeFrequency: 'monthly' },
  { path: '/terms', priority: 0.2, changeFrequency: 'monthly' },
];

const SITEMAP_SET_PAGES = 5;
const PAGE_SIZE = 100;

/** Bộ từ công khai cho sitemap. API lỗi thì trả danh sách rỗng, sitemap vẫn có trang tĩnh. */
async function publicSets(): Promise<{ id: string; updatedAt: string }[]> {
  'use cache';
  cacheLife('hours');
  const api = process.env.API_INTERNAL_URL ?? process.env.NEXT_PUBLIC_API_URL;
  if (!api || api.startsWith('/')) return [];
  const sets: { id: string; updatedAt: string }[] = [];
  try {
    for (let page = 1; page <= SITEMAP_SET_PAGES; page += 1) {
      const response = await fetch(`${api}/sets/public?page=${page}&limit=${PAGE_SIZE}`, {
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) break;
      const body = (await response.json()) as {
        data?: { id?: unknown; updatedAt?: unknown }[];
        meta?: { totalPages?: number };
      };
      for (const item of body.data ?? []) {
        if (typeof item.id === 'string' && typeof item.updatedAt === 'string') {
          sets.push({ id: item.id, updatedAt: item.updatedAt });
        }
      }
      if (!body.meta?.totalPages || page >= body.meta.totalPages) break;
    }
  } catch {
    return sets;
  }
  return sets;
}

export async function sitemapEntries(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const pages: MetadataRoute.Sitemap = STATIC_PAGES.map(({ path, priority, changeFrequency }) => ({
    url: `${base}${path === '/' ? '' : path}`,
    changeFrequency,
    priority,
  }));
  const sets = (await publicSets()).map(({ id, updatedAt }) => ({
    url: `${base}/public/sets/${encodeURIComponent(id)}`,
    lastModified: new Date(updatedAt),
    changeFrequency: 'weekly' as const,
    priority: 0.7,
  }));
  return [...pages, ...sets];
}
