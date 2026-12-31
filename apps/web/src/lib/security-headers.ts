const GOOGLE_IDENTITY_URL = 'https://accounts.google.com/gsi';
const DEFAULT_API_URL = 'http://localhost:4000/api/v1';
/** Kho ảnh Cloudinary: trình duyệt gửi ảnh tới `api`, hiện ảnh từ `res`. */
const CLOUDINARY_UPLOAD_ORIGIN = 'https://api.cloudinary.com';
const CLOUDINARY_IMAGE_ORIGIN = 'https://res.cloudinary.com';

interface SecurityHeaderOptions {
  apiUrl?: string;
  /** `NEXT_PUBLIC_WS_URL`: WebSocket đi thẳng tới API vì Vercel không chuyển tiếp (ADR 0005). */
  wsUrl?: string;
  isDev: boolean;
}

/**
 * Trang dùng prerender một phần nên không gắn được nonce vào script của phần tĩnh.
 * Vì vậy `script-src` phải có `'unsafe-inline'`, các nguồn ngoài vẫn bị giới hạn.
 */
export function buildContentSecurityPolicy({
  apiUrl,
  wsUrl,
  isDev,
}: SecurityHeaderOptions): string {
  // Đường dẫn tương đối là API được chuyển tiếp qua chính web, đã nằm trong 'self'.
  const apiOrigin = apiUrl?.startsWith('/') ? '' : new URL(apiUrl || DEFAULT_API_URL).origin;
  const wsOrigin = wsUrl ? new URL(wsUrl).origin : '';
  const directives = [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline' ${GOOGLE_IDENTITY_URL}/client${isDev ? " 'unsafe-eval'" : ''}`,
    `style-src 'self' 'unsafe-inline' ${GOOGLE_IDENTITY_URL}/style`,
    // Ảnh của thẻ nằm ở Cloudinary (`res.cloudinary.com`) hoặc các nguồn ảnh trực tuyến (Unsplash, Pixabay).
    `img-src 'self' data: blob: ${CLOUDINARY_IMAGE_ORIGIN} https://images.unsplash.com https://pixabay.com https://cdn.pixabay.com https://lh3.googleusercontent.com`,
    // Âm thanh phát âm tải từ endpoint `/tts` của API (hoặc `blob:`).
    ['media-src', "'self'", 'blob:', apiOrigin].filter(Boolean).join(' '),
    "font-src 'self'",
    [
      'connect-src',
      "'self'",
      apiOrigin,
      wsOrigin,
      `${GOOGLE_IDENTITY_URL}/`,
      CLOUDINARY_UPLOAD_ORIGIN,
      isDev ? 'ws:' : '',
    ]
      .filter(Boolean)
      .join(' '),
    // `read-excel-file` đọc file Excel trong worker tạo từ `blob:` (ADR 0002).
    "worker-src 'self' blob:",
    `frame-src ${GOOGLE_IDENTITY_URL}/`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ];
  return directives.join('; ');
}

export function buildSecurityHeaders(options: SecurityHeaderOptions) {
  const headers = [
    { key: 'Content-Security-Policy', value: buildContentSecurityPolicy(options) },
    { key: 'X-Content-Type-Options', value: 'nosniff' },
    { key: 'X-Frame-Options', value: 'DENY' },
    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    // Chế độ Luyện nói cần micro của chính trang, không cho iframe hay trang khác.
    { key: 'Permissions-Policy', value: 'camera=(), microphone=(self), geolocation=()' },
    // Popup đăng nhập Google cần giữ liên lạc với trang mở nó.
    { key: 'Cross-Origin-Opener-Policy', value: 'same-origin-allow-popups' },
  ];
  if (!options.isDev) {
    headers.push({ key: 'Strict-Transport-Security', value: 'max-age=31536000' });
  }
  return headers;
}
