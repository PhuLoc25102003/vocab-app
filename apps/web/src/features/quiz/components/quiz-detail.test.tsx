import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { QuizEntry, QuizRoomDetail } from '@vocab/shared';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HttpError } from '@/lib/http';
import { deleteQuizEntry, getQuizRoom, listQuizEntries, setQuizRoomOpen } from '../api';
import { QuizDetail } from './quiz-detail';

vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: vi.fn(), push: vi.fn() }) }));
vi.mock('../api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api')>()),
  getQuizRoom: vi.fn(),
  listQuizEntries: vi.fn(),
  setQuizRoomOpen: vi.fn(),
  deleteQuizEntry: vi.fn(),
}));

const now = new Date().toISOString();
const room: QuizRoomDetail = {
  id: 'r1',
  code: 'ABC234',
  title: 'Unit 1',
  skills: ['MCQ', 'WRITE'],
  questionCount: 2,
  timeLimitMinutes: 10,
  showAnswers: true,
  open: true,
  closesAt: now,
  createdAt: now,
  entryCount: 2,
  submittedCount: 1,
  averageScore: 50,
  termLang: 'en',
  defLang: 'vi',
  questions: [
    { id: 'q1', skill: 'MCQ', prompt: 'apple', expected: 'quả táo', term: 'apple' },
    { id: 'q2', skill: 'WRITE', prompt: 'quả cam', expected: 'orange', term: 'orange' },
  ],
};
const entries: QuizEntry[] = [
  {
    id: 'e1',
    name: 'Minh Anh',
    startedAt: now,
    submittedAt: now,
    correct: 1,
    late: false,
    answers: [
      { questionId: 'q1', value: 'quả táo', isCorrect: true },
      { questionId: 'q2', value: 'ornge', isCorrect: false },
    ],
  },
  {
    id: 'e2',
    name: 'Bảo',
    startedAt: now,
    submittedAt: null,
    correct: 0,
    late: false,
    answers: [],
  },
];

function renderDetail() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <QuizDetail id="r1" />
    </QueryClientProvider>,
  );
}

describe('QuizDetail', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getQuizRoom).mockResolvedValue(room);
    vi.mocked(listQuizEntries).mockResolvedValue(entries);
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('hiện mã, QR, điểm từng em và câu sai', async () => {
    const user = userEvent.setup();
    renderDetail();
    expect(await screen.findByText('Minh Anh')).toBeInTheDocument();
    expect(screen.getByText('ABC234')).toBeInTheDocument();
    expect(screen.getByTitle('Mã QR vào phòng ABC234')).toBeInTheDocument();
    expect(screen.getByText('Đang làm bài')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Xem câu sai của Minh Anh' }));
    expect(screen.getByText(/trả lời: ornge/)).toBeInTheDocument();
  });

  it('đóng phòng và xoá lượt làm', async () => {
    vi.mocked(setQuizRoomOpen).mockResolvedValue({ ...room, open: false });
    vi.mocked(deleteQuizEntry).mockResolvedValue();
    const user = userEvent.setup();
    renderDetail();
    await user.click(await screen.findByRole('button', { name: 'Đóng phòng' }));
    expect(setQuizRoomOpen).toHaveBeenCalledWith('r1', false);

    await user.click(await screen.findByRole('button', { name: 'Xoá lượt làm của Minh Anh' }));
    await user.click(await screen.findByRole('button', { name: 'Xoá lượt làm' }));
    expect(deleteQuizEntry).toHaveBeenCalledWith('r1', 'e1');
  });

  it('báo không tìm thấy khi phòng không phải của mình', async () => {
    vi.mocked(getQuizRoom).mockRejectedValue(new HttpError('x', 403, 'FORBIDDEN'));
    renderDetail();
    expect(await screen.findByText('Không tìm thấy phòng')).toBeInTheDocument();
    expect(listQuizEntries).not.toHaveBeenCalled();
  });

  it('tự làm mới, nhưng dừng sau 30 phút không có ai vào hay nộp', async () => {
    vi.useFakeTimers();
    renderDetail();
    await act(() => vi.advanceTimersByTimeAsync(11_000));
    expect(vi.mocked(listQuizEntries).mock.calls.length).toBeGreaterThanOrEqual(3);

    await act(() => vi.advanceTimersByTimeAsync(31 * 60_000));
    const calls = vi.mocked(listQuizEntries).mock.calls.length;
    await act(() => vi.advanceTimersByTimeAsync(10 * 60_000));
    expect(listQuizEntries).toHaveBeenCalledTimes(calls);
  });
});
