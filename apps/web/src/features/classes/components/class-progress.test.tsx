import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ClassProgress as Progress, ClassProgressStudent } from '@vocab/shared';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getClassProgress, sendReminders } from '../api';
import { canRemind, ClassProgress } from './class-progress';

vi.mock('../api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api')>()),
  getClassProgress: vi.fn(),
  sendReminders: vi.fn(),
}));

const student = (overrides: Partial<ClassProgressStudent>): ClassProgressStudent => ({
  userId: 'u1',
  displayName: 'Bình',
  lastStudiedAt: null,
  cells: [
    { assignmentId: 'a1', status: 'missed', score: null },
    { assignmentId: 'a2', status: null, score: null },
  ],
  openCount: 1,
  reasons: ['missed', 'inactive'],
  lastRemindedAt: null,
  ...overrides,
});

const data: Progress = {
  assignments: [
    { id: 'a1', setTitle: 'Unit 1', dueAt: '2026-12-01T00:00:00.000Z' },
    { id: 'a2', setTitle: 'Unit 2', dueAt: null },
  ],
  students: [
    student({}),
    student({ userId: 'u2', displayName: 'Chi', reasons: ['dueSoon'] }),
    student({
      userId: 'u3',
      displayName: 'An',
      openCount: 0,
      reasons: [],
      cells: [
        { assignmentId: 'a1', status: 'submitted', score: 90 },
        { assignmentId: 'a2', status: 'submitted', score: 70 },
      ],
    }),
  ],
};

function renderTab() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <ClassProgress classId="c1" />
    </QueryClientProvider>,
  );
}

describe('ClassProgress', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getClassProgress).mockResolvedValue(data);
    vi.mocked(sendReminders).mockResolvedValue({ sent: 2, skipped: 0 });
  });

  it('chỉ nhắc được khi còn bài và đã qua 12 giờ', () => {
    const now = Date.parse('2026-12-11T12:00:00.000Z');
    expect(canRemind(student({}), now)).toBe(true);
    expect(canRemind(student({ openCount: 0 }), now)).toBe(false);
    expect(canRemind(student({ lastRemindedAt: '2026-12-11T06:00:00.000Z' }), now)).toBe(false);
    expect(canRemind(student({ lastRemindedAt: '2026-12-10T23:00:00.000Z' }), now)).toBe(true);
  });

  it('hiện em cần nhắc kèm lý do bằng chữ và nhắc cả nhóm', async () => {
    renderTab();

    const needs = await screen.findByRole('region', { name: 'Cần nhắc' });
    expect(within(needs).getByText('Bỏ lỡ bài')).toBeInTheDocument();
    expect(within(needs).getByText('7 ngày chưa học')).toBeInTheDocument();
    expect(within(needs).queryByText('An')).not.toBeInTheDocument();

    await userEvent.click(within(needs).getByRole('button', { name: /Nhắc cả 2 em/ }));
    expect(sendReminders).toHaveBeenCalledWith('c1', ['u1', 'u2']);
  });

  it('bảng tiến độ có trạng thái đọc được và ô không phải làm', async () => {
    renderTab();

    const grid = await screen.findByRole('table', { name: /Trạng thái từng học sinh/ });
    const rows = within(grid).getAllByRole('row');
    expect(rows).toHaveLength(4);
    expect(rows[3]).toHaveTextContent('90%');
    expect(within(rows[1]!).getByText('Bỏ lỡ')).toBeInTheDocument();
    expect(within(rows[1]!).getByText('Không phải làm')).toBeInTheDocument();
  });

  it('lớp chưa có học sinh thì báo trống', async () => {
    vi.mocked(getClassProgress).mockResolvedValue({ assignments: [], students: [] });
    renderTab();

    expect(await screen.findByText('Lớp chưa có học sinh')).toBeInTheDocument();
  });
});
