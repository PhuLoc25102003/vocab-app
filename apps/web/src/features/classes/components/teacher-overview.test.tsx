import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { TeacherOverview as Overview } from '@vocab/shared';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getTeacherOverview, listClassOptions, listMySetsForAssigning } from '../api';
import { TeacherOverview } from './teacher-overview';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock('../api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api')>()),
  getTeacherOverview: vi.fn(),
  listClassOptions: vi.fn(),
  listMySetsForAssigning: vi.fn(),
}));

const upcoming = {
  assignmentId: 'a1',
  classId: 'c1',
  className: 'Fa1',
  setTitle: 'Unit 3',
  dueAt: '2030-01-01T16:59:00.000Z',
  submitted: 12,
  memberCount: 32,
};
const overview: Overview = {
  classCount: 4,
  studentCount: 132,
  newStudents: 5,
  openAssignmentCount: 6,
  dueSoonCount: 2,
  onTimeRate: 78,
  attention: {
    lowSubmissions: [upcoming],
    missedStreaks: [
      { userId: 'u1', displayName: 'Lan', classId: 'c1', className: 'Fa1', missed: 2 },
    ],
  },
  upcoming: [upcoming],
  recentSubmissions: [
    {
      userId: 'u2',
      displayName: 'Minh',
      classId: 'c1',
      className: 'Fa1',
      assignmentId: 'a1',
      setTitle: 'Unit 3',
      score: 92,
      late: false,
      submittedAt: '2026-11-21T03:00:00.000Z',
    },
  ],
};

function renderOverview() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <TeacherOverview />
    </QueryClientProvider>,
  );
}

describe('TeacherOverview', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(listClassOptions).mockResolvedValue([{ id: 'c1', name: 'Fa1' }]);
    vi.mocked(listMySetsForAssigning).mockResolvedValue([
      {
        id: 's1',
        ownerId: 'u1',
        title: 'Unit 1',
        description: null,
        termLang: 'en',
        defLang: 'vi',
        visibility: 'PUBLIC',
        cardCount: 10,
        createdAt: '2026-11-01T00:00:00.000Z',
        updatedAt: '2026-11-01T00:00:00.000Z',
      },
    ]);
  });

  it('hiện ô số liệu, cần chú ý, sắp đến hạn và bài vừa nộp', async () => {
    vi.mocked(getTeacherOverview).mockResolvedValue(overview);
    renderOverview();

    expect(await screen.findByText('132')).toBeInTheDocument();
    expect(screen.getByText('+5 trong 7 ngày')).toBeInTheDocument();
    expect(screen.getByText('78%')).toBeInTheDocument();
    const attention = screen.getByRole('region', { name: 'Cần chú ý' });
    expect(attention).toHaveTextContent('mới nộp 12/32');
    expect(within(attention).getByRole('link', { name: 'Lan' })).toHaveAttribute(
      'href',
      '/classes/c1/members/u1',
    );
    const soon = screen.getByRole('region', { name: 'Sắp đến hạn' });
    expect(within(soon).getByRole('link')).toHaveAttribute('href', '/classes/c1/assignments/a1');
    expect(screen.getByRole('region', { name: 'Bài vừa nộp' })).toHaveTextContent('92%');
  });

  it('không có gì cần nhắc thì ghi "Lớp đang ổn"; Giao bài mở modal có ô chọn lớp', async () => {
    vi.mocked(getTeacherOverview).mockResolvedValue({
      ...overview,
      attention: { lowSubmissions: [], missedStreaks: [] },
    });
    renderOverview();

    expect(await screen.findByText(/Lớp đang ổn/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Giao bài' }));
    const dialog = await screen.findByRole('dialog', { name: 'Giao bài' });
    expect(within(dialog).getByRole('combobox', { name: 'Lớp' })).toBeInTheDocument();
  });

  it('chưa có lớp thì hướng dẫn 3 bước và nút chính là Tạo lớp', async () => {
    vi.mocked(getTeacherOverview).mockResolvedValue({
      ...overview,
      classCount: 0,
      studentCount: 0,
      upcoming: [],
      recentSubmissions: [],
    });
    renderOverview();

    expect(await screen.findByText('Bắt đầu dạy trong 3 bước')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Tạo lớp' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Giao bài' })).not.toBeInTheDocument();
  });

  it('có lớp nhưng chưa có học sinh: bước 1 có dấu tích, khung vẫn hiện', async () => {
    vi.mocked(getTeacherOverview).mockResolvedValue({
      ...overview,
      classCount: 1,
      studentCount: 0,
      openAssignmentCount: 0,
    });
    renderOverview();

    const steps = await screen.findByRole('region', { name: 'Bắt đầu dạy trong 3 bước' });
    expect(within(steps).getAllByText('Đã xong')).toHaveLength(1);
    expect(within(steps).getByRole('link', { name: 'Lấy link mời' })).toHaveAttribute(
      'href',
      '/classes',
    );
  });

  it('đủ lớp, học sinh và bài thì không còn khung bắt đầu, có dòng thử nghiệm', async () => {
    vi.mocked(getTeacherOverview).mockResolvedValue(overview);
    renderOverview();

    expect(await screen.findByText(/Đang thử nghiệm: miễn phí toàn bộ/)).toBeVisible();
    expect(screen.queryByText('Bắt đầu dạy trong 3 bước')).not.toBeInTheDocument();
  });
});
