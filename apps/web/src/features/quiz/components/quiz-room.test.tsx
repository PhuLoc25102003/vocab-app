import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ERROR_CODES, type QuizInvite, type QuizPaper } from '@vocab/shared';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HttpError } from '@/lib/http';
import { getQuizInvite, joinQuiz, submitQuiz } from '../api';
import { loadAttempt, saveAttempt } from '../attempt';
import { QuizRoom, type QuizPaperProps } from './quiz-room';

vi.mock('../api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api')>()),
  getQuizInvite: vi.fn(),
  joinQuiz: vi.fn(),
  submitQuiz: vi.fn(),
}));

const CODE = 'ABC234';
const invite: QuizInvite = {
  code: CODE,
  title: 'Unit 1',
  teacherName: 'Cô Lan',
  skills: ['MCQ', 'WRITE'],
  questionCount: 1,
  timeLimitMinutes: 5,
  open: true,
};
const paper: QuizPaper = {
  entryId: 'e1',
  token: 'secret',
  name: 'Minh Anh',
  title: 'Unit 1',
  termLang: 'en',
  defLang: 'vi',
  timeLimitMinutes: 5,
  saved: false,
  questions: [{ id: 'q1', skill: 'WRITE', prompt: 'quả táo' }],
};
const answers = [{ questionId: 'q1', value: 'apple' }];

function Paper({ questions, values, onChange, onSubmit, timer, error }: QuizPaperProps) {
  return (
    <div>
      {questions.map(({ id, prompt }) => (
        <input
          key={id}
          aria-label={prompt}
          value={values[id] ?? ''}
          onChange={(event) => onChange(id, event.target.value)}
        />
      ))}
      {timer}
      {error}
      <button onClick={onSubmit}>Nộp bài</button>
    </div>
  );
}

function renderRoom(accountName: string | null = null) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <QuizRoom
        code={CODE}
        accountName={accountName}
        renderPaper={(props) => <Paper {...props} />}
      />
    </QueryClientProvider>,
  );
}

describe('QuizRoom', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
    window.scrollTo = vi.fn();
    vi.mocked(getQuizInvite).mockResolvedValue(invite);
    vi.mocked(joinQuiz).mockResolvedValue(paper);
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('điền tên, làm bài, nộp và xem điểm mà không cần đăng nhập', async () => {
    vi.mocked(submitQuiz).mockResolvedValue({
      correct: 0,
      total: 1,
      review: [{ ...answers[0]!, isCorrect: false, term: 'orange', expected: 'orange' }],
    });
    const user = userEvent.setup();
    renderRoom();

    await user.type(await screen.findByLabelText(/Họ tên/), 'Minh Anh');
    await user.click(screen.getByRole('button', { name: 'Bắt đầu làm bài' }));
    await user.type(await screen.findByLabelText('quả táo'), 'apple');
    await user.click(screen.getByRole('button', { name: 'Nộp bài' }));

    expect(await screen.findByText('Đúng 0/1 câu')).toBeInTheDocument();
    expect(joinQuiz).toHaveBeenCalledWith(CODE, { name: 'Minh Anh' }, true);
    expect(submitQuiz).toHaveBeenCalledWith('e1', { token: 'secret', answers });
    expect(screen.getByText('Bạn trả lời: apple')).toBeInTheDocument();
  });

  it('đã đăng nhập thì điền sẵn tên và sửa được, bạn khác dùng chung máy thì để trống', async () => {
    vi.mocked(submitQuiz).mockResolvedValue({ correct: 1, total: 1, review: null });
    const user = userEvent.setup();
    renderRoom('bong_bong');

    const name = await screen.findByLabelText(/Họ tên/);
    expect(name).toHaveValue('bong_bong');
    await user.clear(name);
    await user.type(name, 'Minh Anh');
    await user.click(screen.getByRole('button', { name: 'Bắt đầu làm bài' }));
    expect(joinQuiz).toHaveBeenCalledWith(CODE, { name: 'Minh Anh' }, true);

    await user.click(await screen.findByRole('button', { name: 'Nộp bài' }));
    await user.click(await screen.findByRole('button', { name: 'Bạn khác làm trên máy này' }));
    const next = await screen.findByLabelText(/Họ tên/);
    expect(next).toHaveValue('');
    await user.type(next, 'Gia Bảo');
    await user.click(screen.getByRole('button', { name: 'Bắt đầu làm bài' }));
    // Không gắn bài của bạn khác vào tài khoản của chủ máy.
    expect(joinQuiz).toHaveBeenLastCalledWith(CODE, { name: 'Gia Bảo' }, false);
  });

  it('bắt điền tên và báo khi tên đã có người dùng', async () => {
    vi.mocked(joinQuiz).mockRejectedValue(
      new HttpError('Tên này đã có trong phòng.', 409, ERROR_CODES.QUIZ_NAME_TAKEN),
    );
    const user = userEvent.setup();
    renderRoom();

    const start = await screen.findByRole('button', { name: 'Bắt đầu làm bài' });
    await user.click(start);
    expect(joinQuiz).not.toHaveBeenCalled();
    expect(screen.getByLabelText(/Họ tên/)).toBeInvalid();

    await user.type(screen.getByLabelText(/Họ tên/), 'Minh Anh');
    await user.click(start);
    expect(await screen.findByText(/Tên này đã có trong phòng/)).toBeInTheDocument();
    expect(loadAttempt(CODE)).toBeNull();
  });

  it('báo phòng đã đóng và mã sai', async () => {
    vi.mocked(getQuizInvite).mockResolvedValueOnce({ ...invite, open: false });
    const { unmount } = renderRoom();
    expect(await screen.findByText('Phòng đã đóng')).toBeInTheDocument();
    unmount();

    vi.mocked(getQuizInvite).mockRejectedValueOnce(
      new HttpError('x', 404, ERROR_CODES.QUIZ_NOT_FOUND),
    );
    renderRoom();
    expect(await screen.findByText('Không tìm thấy phòng')).toBeInTheDocument();
  });

  it('tải lại trang thì làm tiếp, nộp lỗi vẫn giữ bài', async () => {
    saveAttempt(CODE, { paper, startedAt: Date.now(), values: { q1: 'apple' }, result: null });
    vi.mocked(submitQuiz).mockRejectedValue(new TypeError('offline'));
    const user = userEvent.setup();
    renderRoom();

    expect(screen.getByLabelText('quả táo')).toHaveValue('apple');
    await user.click(screen.getByRole('button', { name: 'Nộp bài' }));
    expect(await screen.findByText(/Chưa nộp được/)).toBeInTheDocument();
    expect(loadAttempt(CODE)?.values).toEqual({ q1: 'apple' });
  });

  it('chưa có đáp án thì hỏi lại được, phòng đóng xong là hiện', async () => {
    const hidden = { correct: 0, total: 1, review: null };
    vi.mocked(submitQuiz)
      .mockResolvedValueOnce(hidden)
      .mockResolvedValueOnce({
        ...hidden,
        review: [{ ...answers[0]!, isCorrect: false, term: 'orange', expected: 'orange' }],
      });
    saveAttempt(CODE, { paper, startedAt: Date.now(), values: {}, result: hidden });
    const user = userEvent.setup();
    renderRoom();

    expect(screen.getByText('Đáp án sẽ hiện khi giáo viên đóng phòng.')).toBeInTheDocument();
    await vi.waitFor(() => expect(submitQuiz).toHaveBeenCalledTimes(1));
    await user.click(await screen.findByRole('button', { name: 'Xem đã có đáp án chưa' }));
    expect(await screen.findByText('orange')).toBeInTheDocument();
    expect(submitQuiz).toHaveBeenLastCalledWith('e1', { token: 'secret', answers: [] });
  });

  it('hết giờ thì tự nộp đúng một lần', async () => {
    vi.useFakeTimers();
    vi.mocked(submitQuiz).mockRejectedValue(new TypeError('offline'));
    saveAttempt(CODE, {
      paper,
      startedAt: Date.now() - 5 * 60_000 + 2000,
      values: { q1: 'apple' },
      result: null,
    });
    renderRoom();
    expect(submitQuiz).not.toHaveBeenCalled();
    await act(() => vi.advanceTimersByTimeAsync(6000));
    expect(submitQuiz).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Nộp bài' }));
    await act(() => vi.advanceTimersByTimeAsync(100));
    expect(submitQuiz).toHaveBeenCalledTimes(2);
  });
});
