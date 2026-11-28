import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { listHardWords } from '../api';
import { loadReviewCards } from '../review-chain';
import { HardWords } from './hard-words';

const push = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));
vi.mock('../api');

const list = (hardCards: number) => ({
  data: hardCards
    ? [
        {
          setId: 's1',
          title: 'Trái cây',
          hardCount: hardCards,
          cardIds: ['c2', 'c1'],
          preview: [
            { term: 'banana', lapses: 3 },
            { term: 'apple', lapses: 1 },
          ],
        },
      ]
    : [],
  meta: { page: 1, limit: 12, total: hardCards ? 1 : 0 },
  summary: { hardCards },
});

function renderHard() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <HardWords />
    </QueryClientProvider>,
  );
}

describe('HardWords', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.sessionStorage.clear();
    window.localStorage.clear();
  });

  it('liệt kê bộ có từ hay sai và ôn lại bằng Luyện viết, không có ô chọn chế độ riêng', async () => {
    vi.mocked(listHardWords).mockResolvedValue(list(2));
    renderHard();

    expect(await screen.findByText('banana · apple')).toBeInTheDocument();
    expect(screen.getByText('2 từ hay sai')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Trái cây' })).toHaveAttribute(
      'href',
      '/sets/s1/study/write?review=1',
    );

    expect(screen.queryByRole('radio')).not.toBeInTheDocument();
    await userEvent.click(
      screen.getByRole('button', { name: 'Ôn từ hay sai của Trái cây bằng Luyện viết' }),
    );
    expect(push).toHaveBeenCalledWith('/sets/s1/study/write?review=1');
    expect(loadReviewCards('s1')).toEqual(['c2', 'c1']);
  });

  it('chưa có từ hay sai thì báo nhẹ, không có nút ôn', async () => {
    vi.mocked(listHardWords).mockResolvedValue(list(0));
    renderHard();

    expect(await screen.findByText(/Chưa có từ hay sai/)).toBeInTheDocument();
    expect(screen.queryByRole('radio')).not.toBeInTheDocument();
  });

  it('tải lỗi thì cho thử lại', async () => {
    vi.mocked(listHardWords).mockRejectedValueOnce(new Error('offline'));
    vi.mocked(listHardWords).mockResolvedValueOnce(list(1));
    renderHard();

    await userEvent.click(await screen.findByRole('button', { name: /Thử lại/ }));
    expect(await screen.findByText('1 từ hay sai')).toBeInTheDocument();
  });
});
