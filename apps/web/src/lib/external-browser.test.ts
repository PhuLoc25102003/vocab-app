import { describe, expect, it } from 'vitest';
import { externalBrowser, externalBrowserUrl } from './external-browser';

const ANDROID = 'Mozilla/5.0 (Linux; Android 15; CPH2687) [FB_IAB/FB4A;FBAV/500.0]';
const IOS = (version: string) =>
  `Mozilla/5.0 (iPhone; CPU iPhone OS ${version} like Mac OS X) FBAN/FBIOS`;

describe('externalBrowserUrl', () => {
  it('Android gọi Chrome, giữ đủ đường dẫn và có địa chỉ dự phòng', () => {
    const url = externalBrowserUrl('https://vocab.test/public/explore?q=a b', ANDROID);
    expect(url).toContain('intent://vocab.test/public/explore?q=a%20b#Intent;scheme=https;');
    expect(url).toContain('package=com.android.chrome;');
    expect(url).toContain('S.browser_fallback_url=https%3A%2F%2Fvocab.test%2Fpublic%2Fexplore');
    expect(externalBrowser(ANDROID)).toBe('chrome');
  });

  it('iOS 17 trở lên mở Safari, bản cũ không có cách mở', () => {
    expect(externalBrowserUrl('https://vocab.test/teachers', IOS('18_1'))).toBe(
      'x-safari-https://vocab.test/teachers',
    );
    expect(externalBrowserUrl('https://vocab.test/teachers', IOS('16_6'))).toBeNull();
    expect(externalBrowser(IOS('18_1'))).toBe('safari');
  });
});
