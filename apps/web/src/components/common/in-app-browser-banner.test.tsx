import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { InAppBrowserBanner } from './in-app-browser-banner';

describe('InAppBrowserBanner', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    window.sessionStorage.clear();
  });

  it('ẩn trên trình duyệt thông thường', () => {
    vi.stubGlobal('navigator', { ...window.navigator, userAgent: 'Mozilla/5.0 Chrome/130.0.0.0' });
    render(<InAppBrowserBanner />);

    expect(screen.queryByRole('region')).not.toBeInTheDocument();
  });

  it('hiện khi mở trong Zalo WebView, sao chép link và đóng được trong phiên', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', {
      ...window.navigator,
      userAgent: 'Mozilla/5.0 (Linux; Android 13) Zalo/24.09',
      clipboard: { writeText },
    });

    render(<InAppBrowserBanner />);

    const banner = await screen.findByRole('region');
    expect(banner).toHaveTextContent('Zalo');

    await userEvent.click(screen.getByRole('button', { name: 'Sao chép link' }));
    expect(writeText).toHaveBeenCalledWith(window.location.href);

    await userEvent.click(screen.getByRole('button', { name: 'Đóng thông báo' }));
    expect(screen.queryByRole('region')).not.toBeInTheDocument();
    expect(window.sessionStorage.getItem('vocab.inAppBannerDismissed')).toBe('1');
  });
});
