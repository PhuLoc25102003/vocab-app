import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { InAppBrowserDialog } from './in-app-browser-dialog';

describe('InAppBrowserDialog', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    window.sessionStorage.clear();
  });

  it('không mở hộp thoại trên trình duyệt thông thường', () => {
    vi.stubGlobal('navigator', { ...window.navigator, userAgent: 'Mozilla/5.0 Chrome/130.0.0.0' });
    render(<InAppBrowserDialog />);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('tự mở hộp thoại khi vào từ Zalo WebView, sao chép link và đóng được trong phiên', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', {
      ...window.navigator,
      userAgent: 'Mozilla/5.0 (Linux; Android 13) Zalo/24.09',
      clipboard: { writeText },
    });

    render(<InAppBrowserDialog />);

    const dialog = await screen.findByRole('dialog', { name: 'Mở bằng Chrome hoặc Safari' });
    expect(dialog).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Sao chép link' }));
    expect(writeText).toHaveBeenCalledWith(window.location.href);

    await userEvent.click(screen.getByRole('button', { name: 'Tiếp tục dùng ở đây' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(window.sessionStorage.getItem('vocab.inAppDialogDismissed')).toBe('1');
  });
});
