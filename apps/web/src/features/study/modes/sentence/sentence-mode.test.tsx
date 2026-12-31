import type { Question } from '@vocab/shared';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { gradeSentences } from '../../api';
import { SentenceModeView } from './sentence-mode';

vi.mock('../../api', () => ({ gradeSentences: vi.fn() }));

const card = (id: string, term: string, hint: string): Question => ({
  id,
  cardId: id,
  mode: 'SENTENCE',
  prompt: term,
  expected: term,
  hint,
});
const round = [card('c1', 'apple', 'quả táo'), card('c2', 'pear', 'quả lê')];
const languages = { term: 'en', definition: 'vi' };

describe('SentenceModeView (issue #501)', () => {
  beforeEach(() => vi.mocked(gradeSentences).mockReset());

  it('báo câu thiếu từ ngay, không gửi AI', async () => {
    const user = userEvent.setup();
    render(
      <SentenceModeView
        question={round[0]!}
        round={round}
        languages={languages}
        onAnswer={vi.fn()}
        sessionId="s1"
      />,
    );
    await user.type(screen.getByLabelText('Câu của bạn với “apple”'), 'I like bananas so much.');
    await user.type(screen.getByLabelText('Câu của bạn với “pear”'), 'I ate three pears today.');
    await user.click(screen.getByRole('button', { name: 'Nộp để chấm' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Câu chưa có từ “apple”');
    expect(gradeSentences).not.toHaveBeenCalled();
  });

  it('nộp cả vòng một lần, hiện nhận xét rồi ghi đáp án khi bấm Tiếp tục', async () => {
    vi.mocked(gradeSentences).mockResolvedValue({
      results: [
        {
          questionId: 'c1',
          isCorrect: true,
          expected: 'apple',
          problem: null,
          feedback: { score: 2, corrected: '', comment: 'Câu rất tự nhiên.', aiGraded: true },
        },
        {
          questionId: 'c2',
          isCorrect: true,
          expected: 'pear',
          problem: null,
          feedback: {
            score: 1,
            corrected: 'I ate three pears today.',
            comment: 'Danh từ số nhiều cần thêm s.',
            aiGraded: true,
          },
        },
      ],
      xpEarned: 20,
      remainingToday: 3,
    });
    const onAnswer = vi.fn();
    const user = userEvent.setup();
    render(
      <SentenceModeView
        question={round[0]!}
        round={round}
        languages={languages}
        onAnswer={onAnswer}
        sessionId="s1"
      />,
    );
    await user.type(
      screen.getByLabelText('Câu của bạn với “apple”'),
      'My mom bought green apples.',
    );
    await user.type(screen.getByLabelText('Câu của bạn với “pear”'), 'I ate three pear today.');
    await user.click(screen.getByRole('button', { name: 'Nộp để chấm' }));

    expect(gradeSentences).toHaveBeenCalledTimes(1);
    expect(await screen.findByText('2/2 câu đạt')).toBeInTheDocument();
    expect(screen.getByText('Tốt')).toBeInTheDocument();
    expect(screen.getByText('Đúng nghĩa, cần sửa ngữ pháp')).toBeInTheDocument();
    expect(screen.getByText('I ate three pears today.')).toBeInTheDocument();
    expect(screen.getByText(/Còn 3 lượt AI chấm hôm nay/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Tiếp tục' }));
    expect(onAnswer).toHaveBeenCalledTimes(2);
    expect(onAnswer.mock.calls[0]![0]).toMatchObject({
      questionId: 'c1',
      value: 'My mom bought green apples.',
    });
  });

  it('khách chỉ được kiểm tra câu, không gọi AI', async () => {
    const user = userEvent.setup();
    render(
      <SentenceModeView
        question={round[0]!}
        round={[round[0]!]}
        languages={languages}
        onAnswer={vi.fn()}
        sessionId="guest-1"
      />,
    );
    expect(screen.getByText(/Đăng nhập để AI chấm ngữ pháp/)).toBeInTheDocument();
    await user.type(
      screen.getByLabelText('Câu của bạn với “apple”'),
      'My mom bought green apples.',
    );
    await user.click(screen.getByRole('button', { name: 'Nộp để chấm' }));
    expect(screen.getByText('1/1 câu đạt')).toBeInTheDocument();
    expect(gradeSentences).not.toHaveBeenCalled();
  });
});
