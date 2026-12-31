import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { listDueSets, listHardWords } from '../api';
import { loadReviewCards, loadReviewChain, saveReviewModes } from '../review-chain';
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
const due = (dueCards: number) => ({
  data: [],
  meta: { page: 1, limit: 20, total: 0 },
  summary: { dueCards, nextDueAt: null },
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
    vi.mocked(listDueSets).mockResolvedValue(due(5));
  });

  it('ôn bằng các chế độ đã chọn ở trên, nhiều chế độ thì ôn nối tiếp trên đúng các từ hay sai', async () => {
    saveReviewModes(['WRITE', 'MCQ']);
    vi.mocked(listHardWords).mockResolvedValue(list(2));
    renderHard();

    expect(await screen.findByText('banana · apple')).toBeInTheDocument();
    expect(screen.getByText('2 từ hay sai')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Trái cây' })).toHaveAttribute(
      'href',
      '/sets/s1/study/write?review=1&next=mcq',
    );
    // Đã có ô chọn chế độ ở khối thẻ đến hạn phía trên thì không lặp lại.
    expect(screen.queryByRole('button', { name: /Trắc nghiệm/ })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Ôn lại từ hay sai của Trái cây' }));
    expect(push).toHaveBeenCalledWith('/sets/s1/study/write?review=1&next=mcq');
    expect(loadReviewCards('s1')).toEqual(['c2', 'c1']);
    expect(loadReviewChain('s1')).toEqual(['WRITE', 'MCQ']);
  });

  it('không có thẻ đến hạn thì hiện ô chọn chế độ ngay trong mục', async () => {
    vi.mocked(listDueSets).mockResolvedValue(due(0));
    vi.mocked(listHardWords).mockResolvedValue(list(2));
    renderHard();

    await userEvent.click(await screen.findByRole('button', { name: /Luyện viết/ }));
    expect(screen.getByRole('link', { name: 'Trái cây' })).toHaveAttribute(
      'href',
      '/sets/s1/study/flashcard?review=1&next=write',
    );
  });

  it('chưa có từ hay sai thì báo nhẹ, không có nút ôn', async () => {
    vi.mocked(listHardWords).mockResolvedValue(list(0));
    renderHard();

    expect(await screen.findByText(/Chưa có từ hay sai/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Ôn lại/ })).not.toBeInTheDocument();
  });

  it('tải lỗi thì cho thử lại', async () => {
    vi.mocked(listHardWords).mockRejectedValueOnce(new Error('offline'));
    vi.mocked(listHardWords).mockResolvedValueOnce(list(1));
    renderHard();

    await userEvent.click(await screen.findByRole('button', { name: /Thử lại/ }));
    expect(await screen.findByText('1 từ hay sai')).toBeInTheDocument();
  });
});
