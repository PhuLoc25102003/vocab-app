/**
 * Link Zalo hỗ trợ giáo viên (`NEXT_PUBLIC_SUPPORT_ZALO_URL`), ví dụ `https://zalo.me/<số hoặc OA>`.
 * Chưa đặt hoặc không phải https thì trả null và giao diện ẩn mọi lối liên hệ.
 */
export function supportZaloUrl(): string | null {
  const url = process.env.NEXT_PUBLIC_SUPPORT_ZALO_URL?.trim();
  return url?.startsWith('https://') ? url : null;
}
