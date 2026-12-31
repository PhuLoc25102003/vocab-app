/**
 * Địa chỉ gốc của web, dùng cho SEO (canonical, sitemap, Open Graph). Khi có tên miền riêng chỉ cần
 * đặt `NEXT_PUBLIC_SITE_URL`; trên Vercel chưa đặt thì dùng tên miền production của dự án.
 */
export function siteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) return explicit.replace(/\/+$/, '');
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercel) return `https://${vercel}`;
  return 'http://localhost:3000';
}

export const SITE_DESCRIPTION =
  'Ôn từ vựng tiếng Anh bằng flashcard, trắc nghiệm, nghe viết, đặt câu có AI chấm và lịch ôn đúng lúc. Miễn phí cho học sinh, có lớp học và báo cáo cho giáo viên.';

export const SITE_KEYWORDS = [
  'học từ vựng',
  'flashcard',
  'từ vựng tiếng Anh',
  'ôn từ vựng',
  'lặp lại ngắt quãng',
  'từ vựng lớp 6',
  'từ vựng lớp 9',
  'luyện thi vào 10',
  'giáo viên tiếng Anh',
  'lớp học trực tuyến',
];
