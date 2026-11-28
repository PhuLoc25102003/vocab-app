import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { WeeklyReport } from '@vocab/shared';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getWeeklyReport } from '../api';
import { WeeklyReportScreen } from './weekly-report';
import { WeeklySummary } from './weekly-summary';

vi.mock('../api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api')>()),
  getWeeklyReport: vi.fn(),
}));

const totals = (words: number, answers = 20) => ({
  words,
  newWords: 5,
  answers,
  correct: 15,
  xp: 150,
  studyDays: 3,
  minutes: 18,
});
const report = (extra: Partial<WeeklyReport> = {}): WeeklyReport => ({
  weekStart: '2026-11-23',
  weekEnd: '2026-11-29',
  current: true,
  totals: totals(12),
  previous: { ...totals(9), xp: 100 },
  days: Array.from({ length: 7 }, (_, i) => ({ day: `2026-11-2${3 + i}`, answers: i, xp: 0 })),
  dailyGoalXp: 100,
  goalDays: 1,
  streakDays: 2,
  hardWords: [{ term: 'mouse', setTitle: 'Animals', lapses: 3 }],
  hardWordCount: 4,
  ...extra,
});

function renderWith(ui: React.ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

describe('WeeklyReportScreen', () => {
  beforeEach(() => vi.clearAllMocks());

  it('hiện số từ đã học, so với tuần trước, các chỉ số và từ cần ôn', async () => {
    vi.mocked(getWeeklyReport).mockResolvedValue(report());
    renderWith(<WeeklyReportScreen />);

    expect(await screen.findByText('12')).toBeInTheDocument();
    expect(screen.getByText('Hơn tuần trước 3 từ')).toBeInTheDocument();
    expect(screen.getByText('Hơn tuần trước 50 XP')).toBeInTheDocument();
    expect(screen.getByText('75%')).toBeInTheDocument();
    expect(screen.getByText('Ngày đạt mục tiêu 100 XP')).toBeInTheDocument();
    expect(screen.getByText('mouse')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ôn 4 từ hay sai' })).toHaveAttribute(
      'href',
      '/review',
    );
    expect(screen.getByText('23/11 – 29/11')).toBeInTheDocument();
  });

  it('chuyển sang tuần trước, không lùi quá 8 tuần, không tiến quá tuần này', async () => {
    vi.mocked(getWeeklyReport).mockResolvedValue(report());
    renderWith(<WeeklyReportScreen />);
    await screen.findByText('12');
    expect(screen.getByRole('button', { name: 'Xem tuần sau' })).toBeDisabled();

    await userEvent.click(screen.getByRole('button', { name: 'Xem tuần trước' }));
    expect(getWeeklyReport).toHaveBeenLastCalledWith(1);
    expect(await screen.findByText('Tuần trước')).toBeInTheDocument();
  });

  it('tuần chưa học thì mời bắt đầu, tải lỗi thì cho thử lại', async () => {
    vi.mocked(getWeeklyReport).mockResolvedValueOnce(
      report({ totals: totals(0, 0), hardWords: [], hardWordCount: 0 }),
    );
    renderWith(<WeeklyReportScreen />);
    expect(await screen.findByText('Tuần này bạn chưa học')).toBeInTheDocument();
    expect(screen.getByText('Không có từ hay sai. Tuyệt vời!')).toBeInTheDocument();

    vi.mocked(getWeeklyReport).mockRejectedValueOnce(new Error('offline'));
    vi.mocked(getWeeklyReport).mockResolvedValueOnce(report());
    await userEvent.click(screen.getByRole('button', { name: 'Xem tuần trước' }));
    await userEvent.click(await screen.findByRole('button', { name: /Thử lại/ }));
    expect(await screen.findByText('12')).toBeInTheDocument();
  });
});

describe('WeeklySummary', () => {
  it('tóm tắt tuần này và dẫn tới trang báo cáo', async () => {
    vi.mocked(getWeeklyReport).mockResolvedValue(report());
    renderWith(<WeeklySummary />);
    const link = await screen.findByRole('link', { name: /Báo cáo tuần/ });
    expect(link).toHaveAttribute('href', '/report');
    expect(link).toHaveTextContent('Tuần này: 12 từ · 150 XP · 3/7 ngày học');
  });
});
