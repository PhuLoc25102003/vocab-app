import type { MetadataRoute } from 'next';
import { sitemapEntries } from '@/lib/seo';

export default function sitemap(): Promise<MetadataRoute.Sitemap> {
  return sitemapEntries();
}
