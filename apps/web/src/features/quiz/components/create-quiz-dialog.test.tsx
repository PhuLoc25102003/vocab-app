import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { QUIZ_SKILLS, type QuizRoomDetail } from '@vocab/shared';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createQuizRoom } from '../api';
import { QuickQuizButton } from './create-quiz-dialog';

const push = vi.hoisted(() => vi.fn());
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));
vi.mock('../api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api')>()),
  createQuizRoom: vi.fn(),
}));

async function openDialog(canCloze: boolean) {
  const user = userEvent.setup();
  render(
    <QueryClientProvider client={new QueryClient()}>
      <QuickQuizButton set={{ id: 's1', title: 'Unit 1', cardCount: 8, canCloze }} />
    </QueryClientProvider>,
  );
  await user.click(screen.getByRole('button', { name: 'Kiểm tra nhanh' }));
  return user;
}

describe('QuickQuizButton', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(createQuizRoom).mockResolvedValue({ id: 'r1' } as QuizRoomDetail);
  });

  it('mặc định ra đề tổng hợp rồi chuyển tới phòng', async () => {
    const user = await openDialog(true);
    await user.click(screen.getByRole('button', { name: 'Tạo phòng' }));
    expect(vi.mocked(createQuizRoom).mock.calls[0]?.[0]).toEqual({
      setId: 's1',
      title: 'Unit 1',
      skills: [...QUIZ_SKILLS],
      questionCount: 8,
      timeLimitMinutes: 10,
      showAnswers: true,
    });
    await vi.waitFor(() => expect(push).toHaveBeenCalledWith('/classes/quizzes/r1'));
  });

  it('khoá Điền vào câu khi không có ví dụ và chặn khi bỏ hết kỹ năng', async () => {
    const user = await openDialog(false);
    expect(screen.getByRole('checkbox', { name: /Điền vào câu/ })).toBeDisabled();
    await user.click(screen.getByRole('checkbox', { name: /Gõ từ/ }));
    await user.click(screen.getByRole('checkbox', { name: /Nghe viết/ }));
    expect(screen.getByText(/Chỉ kiểm tra Trắc nghiệm/)).toBeInTheDocument();
    await user.click(screen.getByRole('checkbox', { name: /Trắc nghiệm/ }));
    await user.click(screen.getByRole('button', { name: 'Tạo phòng' }));
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(createQuizRoom).not.toHaveBeenCalled();
  });
});
