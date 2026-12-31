import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { toast } from 'sonner';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { InAppBrowserBar } from './in-app-browser-bar';

vi.mock('sonner', () => ({ toast: { info: vi.fn() } }));

function useAgent(userAgent: string, writeText = vi.fn().mockResolvedValue(undefined)) {
  vi.stubGlobal('navigator', { ...window.navigator, userAgent, clipboard: { writeText } });
  return writeText;
}

describe('InAppBrowserBar', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
    window.sessionStorage.clear();
  });

  it('không hiện trên trình duyệt thông thường', () => {
    useAgent('Mozilla/5.0 Chrome/130.0.0.0');
    render(<InAppBrowserBar />);
    expect(screen.queryByRole('complementary')).not.toBeInTheDocument();
  });

  it('vào từ Facebook thì hiện dải mời, không chặn trang bằng hộp thoại, ẩn được trong phiên', async () => {
    useAgent('Mozilla/5.0 (Linux; Android 15) [FB_IAB/FB4A;FBAV/500.0]');
    const { unmount } = render(<InAppBrowserBar />);
    expect(await screen.findByRole('button', { name: 'Mở bằng Chrome' })).toBeVisible();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Đóng thông báo' }));
    expect(screen.queryByRole('complementary')).not.toBeInTheDocument();
    unmount();
    render(<InAppBrowserBar />);
    expect(screen.queryByRole('complementary')).not.toBeInTheDocument();
  });

  it('iPhone cũ không mở thẳng được thì sao chép link và chỉ cách mở', async () => {
    const writeText = useAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) Zalo/24.10');
    render(<InAppBrowserBar />);
    await userEvent.click(await screen.findByRole('button', { name: 'Mở bằng Safari' }));
    expect(writeText).toHaveBeenCalledWith(window.location.href);
    expect(toast.info).toHaveBeenCalledWith(
      expect.stringContaining('Đã sao chép link'),
      expect.anything(),
    );
  });
});
