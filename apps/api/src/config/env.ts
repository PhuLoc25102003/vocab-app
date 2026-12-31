import { z } from 'zod';

const DURATION_UNIT_SECONDS = { s: 1, m: 60, h: 3_600, d: 86_400 } as const;
const durationSchema = z.string().regex(/^[1-9]\d*[smhd]$/, 'Dùng dạng 15m, 12h hoặc 30d');

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  DATABASE_URL: z.string().min(1),
  JWT_ACCESS_SECRET: z.string().min(32),
  JWT_REFRESH_SECRET: z.string().min(32),
  JWT_ACCESS_TTL: durationSchema.default('15m'),
  JWT_REFRESH_TTL: durationSchema.default('30d'),
  CORS_ORIGINS: z.string().min(1).default('http://localhost:3000'),
  /**
   * IP hoặc CIDR của proxy đứng trước API, hoặc số tầng proxy khi IP của proxy thay đổi liên tục.
   * Thiếu thì rate limit gộp mọi người vào IP của proxy.
   */
  TRUSTED_PROXIES: z.string().default(''),
  REFRESH_COOKIE_SAME_SITE: z.enum(['lax', 'strict', 'none']).default('lax'),
  REFRESH_COOKIE_DOMAIN: z.string().optional(),
  /** Để trống thì tắt đăng nhập Google. */
  GOOGLE_CLIENT_ID: z.string().trim().default(''),
  /** Số request mỗi phút cho một người dùng và cho một IP chưa đăng nhập. */
  RATE_LIMIT_USER_PER_MINUTE: z.coerce.number().int().min(1).default(100),
  RATE_LIMIT_GUEST_PER_MINUTE: z.coerce.number().int().min(1).default(300),
  /** Số lần đăng ký mỗi phút cho một IP. */
  RATE_LIMIT_REGISTER_PER_MINUTE: z.coerce.number().int().min(1).default(3),
  /** Số lần gọi `/auth/refresh` mỗi phút cho một IP. */
  RATE_LIMIT_REFRESH_PER_MINUTE: z.coerce.number().int().min(1).default(60),
  /** Để trống thì không gửi thư thật, thư được ghi log và giữ trong bộ nhớ (docs/08-deploy.md). */
  BREVO_API_KEY: z.string().trim().default(''),
  /** Số mail tối đa mỗi ngày của gói Brevo; mail nhắc học chừa lại 50 cho quên mật khẩu. */
  MAIL_DAILY_LIMIT: z.coerce.number().int().min(60).default(300),
  /** Địa chỉ gửi đã xác minh trong Brevo. */
  EMAIL_FROM: z.string().trim().default(''),
  /** Địa chỉ web để tạo liên kết trong thư. Để trống thì lấy origin đầu tiên của CORS_ORIGINS. */
  WEB_ORIGIN: z.string().trim().default(''),
  /**
   * Khoá bí mật cho `POST /internal/jobs/*` (GitHub Actions gọi theo lịch). Để trống thì tắt các
   * endpoint job. Tạo bằng `openssl rand -hex 32`.
   */
  JOBS_SECRET: z
    .string()
    .trim()
    .refine((value) => value === '' || value.length >= 32, 'JOBS_SECRET cần ít nhất 32 ký tự')
    .default(''),
  /**
   * Khoá VAPID cho Web Push, tạo bằng `npx web-push generate-vapid-keys`. Thiếu một biến thì tắt
   * thông báo đẩy, nhắc học vẫn có trong chuông. `VAPID_SUBJECT` là `mailto:` hoặc địa chỉ web.
   */
  VAPID_PUBLIC_KEY: z.string().trim().default(''),
  VAPID_PRIVATE_KEY: z.string().trim().default(''),
  VAPID_SUBJECT: z.string().trim().default(''),
  /** Upstash Redis REST, dùng chung bộ đếm rate limit giữa các instance. Để trống thì đếm trong bộ nhớ. */
  UPSTASH_REDIS_REST_URL: z
    .string()
    .trim()
    .pipe(z.union([z.literal(''), z.url()]))
    .default(''),
  UPSTASH_REDIS_REST_TOKEN: z.string().trim().default(''),
  /** Kho ảnh Cloudinary (gói Free, không cần thẻ). Thiếu một biến thì tắt tải ảnh (docs/08-deploy.md). */
  CLOUDINARY_CLOUD_NAME: z
    .string()
    .trim()
    .regex(/^[a-z0-9_-]*$/i, 'Chỉ gồm chữ, số, - và _')
    .default(''),
  CLOUDINARY_API_KEY: z.string().trim().default(''),
  CLOUDINARY_API_SECRET: z.string().trim().default(''),
  /** Khoá API Unsplash để tìm ảnh trực tuyến cho thẻ. */
  UNSPLASH_ACCESS_KEY: z.string().trim().default(''),
  /**
   * Khoá Gemini API gói miễn phí (Google AI Studio), dùng cho "Điền bằng AI" khi soạn bộ từ.
   * Để trống thì tắt tính năng này.
   */
  GEMINI_API_KEY: z.string().trim().default(''),
  /**
   * Bí danh "latest" luôn trỏ tới bản đang có của gói miễn phí, nên không hỏng khi Google ngừng
   * một bản cũ (tài khoản mới không dùng được `gemini-2.5-flash` nữa).
   */
  GEMINI_MODEL: z.string().trim().min(1).default('gemini-flash-lite-latest'),
  /** URL gốc của Gemini API; điền URL Cloudflare Worker nếu IP server bị chặn vùng. */
  GEMINI_BASE_URL: z
    .string()
    .trim()
    .pipe(z.union([z.literal(''), z.url()]))
    .default(''),
  /** Số lượt "Điền bằng AI" mỗi ngày của một người, để gói miễn phí đủ cho mọi người. */
  AI_DAILY_LIMIT_PER_USER: z.coerce.number().int().min(1).default(20),
  /** Số lượt AI chấm câu (mỗi lượt tối đa 5 câu) mỗi ngày của một người, chế độ Đặt câu. */
  AI_SENTENCE_BATCHES_PER_USER: z.coerce.number().int().min(0).default(4),
  /** Tổng lượt AI chấm câu mỗi ngày của cả app, chừa phần còn lại của gói miễn phí cho điền thẻ. */
  AI_SENTENCE_DAILY_LIMIT: z.coerce.number().int().min(0).default(600),
  /** Khoá API Pixabay để tìm ảnh trực tuyến cho thẻ. */
  PIXABAY_API_KEY: z.string().trim().default(''),
  /**
   * Email của super admin, cách nhau bằng dấu phẩy. Không ai đổi vai trò, khoá hay xoá được các
   * tài khoản này qua trang quản trị. Để trống thì không có super admin.
   */
  SUPER_ADMIN_EMAILS: z.string().trim().default(''),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
});

export type Env = z.infer<typeof envSchema>;

/** Chạy khi khởi động: thiếu hoặc sai biến môi trường thì app dừng ngay. */
export function validateEnv(config: Record<string, unknown>): Env {
  const result = envSchema.safeParse(config);
  if (!result.success) {
    const problems = result.error.issues
      .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    throw new Error(`Biến môi trường không hợp lệ:\n${problems}`);
  }
  return result.data;
}

/** Đổi giá trị đã qua `durationSchema` thành số giây. */
export function durationToSeconds(value: string): number {
  const unit = value.slice(-1) as keyof typeof DURATION_UNIT_SECONDS;
  return Number(value.slice(0, -1)) * DURATION_UNIT_SECONDS[unit];
}

function parseList(value: string): string[] {
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

export function parseCorsOrigins(value: string): string[] {
  return parseList(value);
}

/** Địa chỉ web cho liên kết và chuyển hướng: `WEB_ORIGIN`, thiếu thì lấy origin đầu của CORS. */
export function resolveWebOrigin(webOrigin: string, corsOrigins: string): string {
  const [first] = parseCorsOrigins(corsOrigins);
  return (webOrigin || first || '').replace(/\/$/, '');
}

/**
 * Không có proxy thì trả `false`, để Fastify bỏ qua header `X-Forwarded-For`.
 * Một số nguyên dương là số tầng proxy, ví dụ `2` cho Vercel rồi Render.
 */
export type TrustProxy = string[] | ((address: string, hop: number) => boolean) | false;

export function parseTrustedProxies(value: string): TrustProxy {
  if (/^\s*[1-9]\d*\s*$/.test(value)) {
    // Giống cách proxy-addr hiểu một con số: tin các tầng gần API nhất.
    const hops = Number(value);
    return (_address, hop) => hop < hops;
  }
  const proxies = parseList(value);
  return proxies.length > 0 ? proxies : false;
}
