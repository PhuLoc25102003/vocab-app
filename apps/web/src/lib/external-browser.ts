export type ExternalBrowser = 'chrome' | 'safari';

const currentUserAgent = () => (typeof navigator === 'undefined' ? '' : navigator.userAgent);

export function externalBrowser(userAgent = currentUserAgent()): ExternalBrowser {
  return /iPhone|iPad|iPod/i.test(userAgent) ? 'safari' : 'chrome';
}

/**
 * Địa chỉ mở trang này bằng trình duyệt thật khi đang ở trình duyệt nhúng của Facebook, Zalo.
 * Android dùng `intent://` gọi Chrome, máy không có Chrome thì ở lại trang nhờ
 * `browser_fallback_url`; iOS 17 trở lên dùng `x-safari-https://`. Ứng dụng có quyền chặn các địa
 * chỉ này nên chỉ gọi khi người dùng bấm, không tự chuyển lúc mở trang: bị chặn giữa chừng có thể
 * ra trang lỗi và mất luôn người xem. Không có cách mở thì trả `null`.
 */
export function externalBrowserUrl(href: string, userAgent = currentUserAgent()): string | null {
  const url = new URL(href);
  const scheme = url.protocol.replace(':', '');
  if (/Android/i.test(userAgent)) {
    const path = `${url.host}${url.pathname}${url.search}`;
    return `intent://${path}#Intent;scheme=${scheme};package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(href)};end`;
  }
  const ios = /(?:iPhone|CPU) OS (\d+)_/i.exec(userAgent);
  if (ios && Number(ios[1]) >= 17 && scheme === 'https') {
    return `x-safari-${href}`;
  }
  return null;
}
