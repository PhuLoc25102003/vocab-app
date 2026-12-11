import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getClassReport, getMemberInsights } from '../api';
import { reportFixture } from '../report-fixture';
import { ClassReportView } from './class-report';
import { StudentReportView } from './student-report';

const navigation = vi.hoisted(() => ({ params: new URLSearchParams() }));
vi.mock('next/navigation', () => ({ useSearchParams: () => navigation.params }));
vi.mock('../api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api')>()),
  getClassReport: vi.fn(),
  getMemberInsights: vi.fn(),
}));

function wrap(node: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(<QueryClientProvider client={client}>{node}</QueryClientProvider>);
}

describe('báo cáo lớp và từng em (issue #501)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    navigation.params = new URLSearchParams();
    vi.mocked(getClassReport).mockResolvedValue(reportFixture);
  });

  it('hiện tên lớp, khoảng ngày, số tổng và lý do cần chú ý bằng câu', async () => {
    wrap(<ClassReportView classId="c1" />);
    expect(await screen.findByRole('heading', { level: 1, name: 'Lớp 6A' })).toBeVisible();
    expect(screen.getByText('05/12/2026 – 11/12/2026 (7 ngày)')).toBeVisible();
    expect(screen.getByText('50%')).toBeVisible();
    const attention = screen.getByRole('region', { name: /Cần chú ý/ });
    expect(within(attention).getByText('Bỏ lỡ 2/2 bài đã tới hạn')).toBeVisible();
    expect(within(attention).getByText('7 ngày gần nhất không học')).toBeVisible();
    expect(within(attention).queryByText('Nguyễn An')).not.toBeInTheDocument();
    expect(within(attention).getByRole('link', { name: 'Trần Bình' })).toHaveAttribute(
      'href',
      '/classes/c1/members/u2/report',
    );
    const rows = within(screen.getByRole('table')).getAllByRole('row');
    expect(rows[1]).toHaveTextContent('Trần Bình');
    expect(screen.getByText('Học 6 trên 7 ngày')).toBeInTheDocument();
  });

  it('nút In gọi hộp thoại in của trình duyệt', async () => {
    const print = vi.spyOn(window, 'print').mockImplementation(() => undefined);
    wrap(<ClassReportView classId="c1" />);
    await userEvent.click(await screen.findByRole('button', { name: 'In' }));
    expect(print).toHaveBeenCalled();
    // Tải PDF là nút riêng, không mở hộp thoại in.
    expect(screen.getByRole('button', { name: 'Tải PDF' })).toBeInTheDocument();
  });

  it('chọn 30 ngày qua URL thì tải báo cáo 30 ngày', async () => {
    navigation.params = new URLSearchParams('days=30');
    wrap(<ClassReportView classId="c1" />);
    await screen.findByRole('heading', { level: 1 });
    expect(getClassReport).toHaveBeenCalledWith('c1', 30);
  });

  it('lớp chưa có học sinh thì báo trống', async () => {
    vi.mocked(getClassReport).mockResolvedValue({ ...reportFixture, students: [] });
    wrap(<ClassReportView classId="c1" />);
    expect(await screen.findByText('Lớp chưa có học sinh')).toBeVisible();
  });

  it('báo cáo từng em có câu kết luận so với trung vị lớp và lịch học', async () => {
    vi.mocked(getMemberInsights).mockResolvedValue({
      words: { total: 40, mastered: 0, learning: 0, hard: 1, notStarted: 39 },
      activity: { days: [], activeDays: 0, answers: 0, minutes: 0, lastStudiedAt: null },
      scores: [],
      hardWords: [{ cardId: 'k1', term: 'apple', definition: 'quả táo', lapses: 3 }],
    });
    wrap(<StudentReportView classId="c1" userId="u2" />);
    expect(await screen.findByRole('heading', { level: 1, name: 'Trần Bình' })).toBeVisible();
    expect(
      screen.getByText(
        /Em học 0\/7 ngày, các bạn trong lớp trung vị 3\/7 ngày\. Em bỏ lỡ 2 trong 2 bài/,
      ),
    ).toBeVisible();
    expect(screen.getByRole('list', { name: 'Lịch các ngày học' }).children).toHaveLength(5 + 7);
    expect(await screen.findByText('apple')).toBeVisible();
  });
});
