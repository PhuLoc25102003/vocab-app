import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { MyQuizResult } from '@vocab/shared';
import { render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { HttpError } from '@/lib/http';
import { getMyQuizResult, listMyQuizResults } from '../api';
import { MyQuizResultDetail, MyQuizResults, RecentQuizResults } from './my-quiz-results';

vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams() }));
vi.mock('../api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api')>()),
  listMyQuizResults: vi.fn(),
  getMyQuizResult: vi.fn(),
}));

const result: MyQuizResult = {
  id: 'e1',
  title: 'Unit 1',
  teacherName: 'Cô Lan',
  correct: 1,
  total: 2,
  submittedAt: '2026-12-14T03:00:00.000Z',
};
const page = (data: MyQuizResult[], total = data.length) => ({
  data,
  meta: { page: 1, limit: 20, total },
});

const show = (node: ReactNode) =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      {node}
    </QueryClientProvider>,
  );

describe('bài kiểm tra đã làm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('trang Lớp học chỉ hiện khung khi đã có bài, có link xem tất cả khi nhiều', async () => {
    vi.mocked(listMyQuizResults).mockResolvedValueOnce(page([]));
    const { container, unmount } = show(<RecentQuizResults />);
    await vi.waitFor(() => expect(listMyQuizResults).toHaveBeenCalled());
    expect(container).toBeEmptyDOMElement();
    unmount();

    vi.mocked(listMyQuizResults).mockResolvedValueOnce(page([result], 5));
    show(<RecentQuizResults />);
    expect(await screen.findByRole('link', { name: /^Unit 1/ })).toHaveAttribute(
      'href',
      '/classes/quiz-results/e1',
    );
    expect(screen.getByRole('link', { name: 'Xem tất cả' })).toBeInTheDocument();
  });

  it('danh sách trống mời vào phòng, lỗi mạng có nút thử lại', async () => {
    vi.mocked(listMyQuizResults).mockResolvedValueOnce(page([]));
    const { unmount } = show(<MyQuizResults />);
    expect(await screen.findByText('Chưa có bài nào')).toBeInTheDocument();
    unmount();

    vi.mocked(listMyQuizResults).mockRejectedValueOnce(new TypeError('offline'));
    show(<MyQuizResults />);
    expect(await screen.findByText('Không tải được bài kiểm tra')).toBeInTheDocument();
  });

  it('xem lại bài: có đáp án, chưa có đáp án và bài đã bị xoá', async () => {
    const detail = { ...result, name: 'Minh Anh', termLang: 'en', defLang: 'vi', review: null };
    vi.mocked(getMyQuizResult).mockResolvedValueOnce({
      ...detail,
      review: [
        { questionId: 'q1', value: 'ornge', isCorrect: false, term: 'orange', expected: 'orange' },
      ],
    });
    const first = show(<MyQuizResultDetail id="e1" />);
    expect(await screen.findByText('Bạn trả lời: ornge')).toBeInTheDocument();
    first.unmount();

    vi.mocked(getMyQuizResult).mockResolvedValueOnce(detail);
    const second = show(<MyQuizResultDetail id="e1" />);
    expect(await screen.findByText('Đáp án sẽ hiện khi giáo viên đóng phòng.')).toBeInTheDocument();
    second.unmount();

    vi.mocked(getMyQuizResult).mockRejectedValueOnce(new HttpError('x', 404, 'NOT_FOUND'));
    show(<MyQuizResultDetail id="e1" />);
    expect(await screen.findByText('Không tìm thấy bài kiểm tra')).toBeInTheDocument();
  });
});
