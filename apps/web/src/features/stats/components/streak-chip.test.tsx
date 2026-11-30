import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { http } from '@/lib/http';
import { StreakChip } from './streak-chip';

vi.mock('@/lib/http', () => ({ http: vi.fn() }));
vi.mock('next/navigation', () => ({ usePathname: () => '/dashboard' }));

function renderChip(data: Record<string, unknown>) {
  vi.mocked(http).mockResolvedValue({ data });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <StreakChip />
    </QueryClientProvider>,
  );
}

describe('StreakChip', () => {
  beforeEach(() => vi.clearAllMocks());

  it('hiện chuỗi, số thẻ giữ chuỗi và cách tính khi bấm', async () => {
    renderChip({ streakDays: 5, studiedToday: true, streakFreezes: 1, maxStreakFreezes: 2 });

    await userEvent.click(
      await screen.findByRole('button', { name: 'Chuỗi 5 ngày học liên tiếp' }),
    );

    expect(await screen.findByText('5 ngày liên tiếp')).toBeInTheDocument();
    expect(screen.getByText('Hôm nay bạn đã học, chuỗi đã được tính.')).toBeInTheDocument();
    expect(screen.getByText('Thẻ giữ chuỗi: 1/2')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Còn thẻ' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Đã dùng' })).toBeInTheDocument();
    expect(screen.getByText(/Bỏ lỡ 1 ngày, app tự dùng 1 thẻ/)).toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: 'Học ngay' })).not.toBeInTheDocument();
  });

  it('chưa học hôm nay thì nhắc và có lối vào học', async () => {
    renderChip({ streakDays: 3, studiedToday: false, streakFreezes: 0, maxStreakFreezes: 2 });

    await userEvent.click(
      await screen.findByRole('button', { name: 'Chuỗi 3 ngày học liên tiếp' }),
    );

    expect(await screen.findByText(/Hôm nay bạn chưa học/)).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'Học ngay' })).toHaveAttribute('href', '/review');
  });

  it('chưa có chuỗi thì mời bắt đầu', async () => {
    renderChip({ streakDays: 0, studiedToday: false, streakFreezes: 1, maxStreakFreezes: 2 });

    await userEvent.click(
      await screen.findByRole('button', { name: 'Chuỗi 0 ngày học liên tiếp' }),
    );

    expect(await screen.findByText('Học một phiên hôm nay để bắt đầu chuỗi.')).toBeInTheDocument();
  });
});
