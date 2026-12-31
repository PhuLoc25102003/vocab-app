import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ERROR_CODES, type SetSummary } from '@vocab/shared';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { HttpError } from '@/lib/http';
import { createSet, fillCardsWithAi, getAiConfig } from '../api';
import { CreateSet } from './create-set';

const navigation = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => navigation }));
vi.mock('../api');

const summary = { id: 's1' } as SetSummary;
const apple = {
  term: 'apple',
  definition: '(n) quả táo',
  phonetic: '/ˈæp.əl/',
  example: 'I eat an apple.',
};
const run = { term: 'run out of', definition: 'hết', phonetic: '', example: 'We ran out of milk.' };

function renderCreate() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <CreateSet />
    </QueryClientProvider>,
  );
}

const box = () => screen.findByLabelText('Từ và cụm từ cần học');
const fill = () => userEvent.click(screen.getByRole('button', { name: 'Điền thẻ bằng AI' }));

describe('Điền bằng AI', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getAiConfig).mockResolvedValue({
      fillCards: true,
      sentenceBatches: 4,
      dailyLimit: 20,
    });
  });

  it('ẩn hẳn khi máy chủ chưa bật AI', async () => {
    vi.mocked(getAiConfig).mockResolvedValue({
      fillCards: false,
      sentenceBatches: 0,
      dailyLimit: 20,
    });
    renderCreate();
    await waitFor(() => expect(getAiConfig).toHaveBeenCalled());
    expect(screen.queryByText('Điền bằng AI')).not.toBeInTheDocument();
  });

  it('điền thẻ AI vào form thay cho dòng trống, rồi lưu cùng bộ từ', async () => {
    vi.mocked(fillCardsWithAi).mockResolvedValue({ cards: [apple, run], remainingToday: 19 });
    vi.mocked(createSet).mockResolvedValue(summary);
    renderCreate();

    await userEvent.type(await box(), 'apple{enter}run out of: hết');
    await fill();

    expect(vi.mocked(fillCardsWithAi).mock.calls[0]?.[0]).toEqual({
      text: 'apple\nrun out of: hết',
      termLang: 'en',
      defLang: 'vi',
    });
    expect(await screen.findByText('Còn 19 lượt hôm nay.')).toBeInTheDocument();
    expect(await box()).toHaveValue('');
    await userEvent.type(screen.getByLabelText('Tên bộ từ'), 'Trái cây');
    await userEvent.click(screen.getByRole('button', { name: 'Lưu bộ từ' }));

    await waitFor(() => expect(createSet).toHaveBeenCalled());
    expect(vi.mocked(createSet).mock.calls[0]?.[0].cards).toEqual([
      apple,
      { ...run, phonetic: undefined },
    ]);
  });

  it('báo lỗi khi chưa gõ gì, khi hết lượt và khi AI không tìm thấy từ', async () => {
    renderCreate();
    await box();
    await fill();
    expect(await screen.findByText('Hãy gõ ít nhất một từ hoặc cụm từ.')).toBeInTheDocument();
    expect(fillCardsWithAi).not.toHaveBeenCalled();

    vi.mocked(fillCardsWithAi).mockRejectedValueOnce(
      new HttpError(
        'Bạn đã dùng hết lượt điền bằng AI hôm nay. Mai thử lại nhé.',
        429,
        ERROR_CODES.AI_QUOTA_EXCEEDED,
      ),
    );
    await userEvent.type(await box(), 'apple');
    await fill();
    expect(await screen.findByText(/hết lượt điền bằng AI/)).toBeInTheDocument();
    expect(await box()).toHaveValue('apple');

    vi.mocked(fillCardsWithAi).mockResolvedValueOnce({ cards: [], remainingToday: 18 });
    await fill();
    expect(await screen.findByText(/AI không tìm thấy từ nào/)).toBeInTheDocument();
  });
});
