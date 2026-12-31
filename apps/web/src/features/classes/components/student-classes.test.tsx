import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { JoinedClass, MyAssignment } from '@vocab/shared';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { HttpError } from '@/lib/http';
import {
  createJoinRequest,
  getClassInvite,
  joinClass,
  leaveClass,
  listJoinedClasses,
  listJoinedClassOptions,
  listMyAssignments,
  listMyJoinRequests,
  searchTeachers,
  withdrawJoinRequest,
} from '../api';
import { StudentClasses } from './student-classes';

const navigation = vi.hoisted(() => ({
  params: new URLSearchParams(),
  push: vi.fn(),
  replace: vi.fn(),
}));
vi.mock('next/navigation', () => ({
  useSearchParams: () => navigation.params,
  useRouter: () => ({ push: navigation.push, replace: navigation.replace }),
}));
vi.mock('../api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api')>();
  const listJoinedClassOptions = vi.fn();
  const listMyJoinRequests = vi.fn(async () => []);
  return {
    ...actual,
    joinClass: vi.fn(),
    createJoinRequest: vi.fn(),
    getClassInvite: vi.fn(async () => ({ className: '10A1', teacherName: 'Cô Lan' })),
    listMyJoinRequests,
    searchTeachers: vi.fn(),
    withdrawJoinRequest: vi.fn(),
    myJoinRequestsQuery: { ...actual.myJoinRequestsQuery, queryFn: () => listMyJoinRequests() },
    leaveClass: vi.fn(),
    listJoinedClasses: vi.fn(),
    listJoinedClassOptions,
    listMyAssignments: vi.fn(),
    joinedClassOptionsQuery: {
      ...actual.joinedClassOptionsQuery,
      queryFn: () => listJoinedClassOptions(),
    },
  };
});

const joined: JoinedClass = {
  id: 'c1',
  name: '10A1',
  description: null,
  teacherName: 'Cô Lan',
  joinedAt: '2026-11-10T00:00:00.000Z',
};
const assignment = (overrides: Partial<MyAssignment>): MyAssignment => ({
  id: 'a1',
  classId: 'c1',
  className: '10A1',
  setId: 's1',
  setTitle: 'Unit 1',
  mode: 'MCQ',
  dueAt: null,
  createdAt: '2026-11-01T00:00:00.000Z',
  status: 'pending',
  completedAt: null,
  modes: ['MCQ'],
  progressStatus: 'todo',
  doneModes: 0,
  ...overrides,
});
const page = <T,>(data: T[]) => ({
  data,
  meta: { page: 1, limit: 100, total: data.length },
  counts: { todo: 0, done: 0, all: data.length },
});

function renderPage(intro?: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <StudentClasses intro={intro} />
    </QueryClientProvider>,
  );
}

describe('StudentClasses', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(listJoinedClasses).mockResolvedValue(page([joined]));
    vi.mocked(listJoinedClassOptions).mockResolvedValue([{ id: joined.id, name: joined.name }]);
    vi.mocked(listMyAssignments).mockResolvedValue(
      page([
        assignment({ id: 'a3', setTitle: 'Trễ', progressStatus: 'missed', setId: 's3' }),
        assignment({
          id: 'a2',
          setTitle: 'Viết lại',
          mode: 'WRITE',
          modes: ['WRITE', 'MCQ'],
          doneModes: 1,
          progressStatus: 'in_progress',
          setId: 's2',
        }),
        assignment({ id: 'a1', setTitle: 'Đã xong', progressStatus: 'submitted' }),
      ]),
    );
  });

  it('chỉ người chưa vào lớp nào hoặc mở từ link giáo viên mới thấy lời mời giáo viên', async () => {
    renderPage(<p>Lời mời giáo viên</p>);
    expect(await screen.findByRole('option', { name: '10A1' })).toBeInTheDocument();
    expect(screen.queryByText('Lời mời giáo viên')).not.toBeInTheDocument();
    cleanup();

    vi.mocked(listJoinedClassOptions).mockResolvedValue([]);
    renderPage(<p>Lời mời giáo viên</p>);
    expect(await screen.findByText('Lời mời giáo viên')).toBeInTheDocument();
    cleanup();

    vi.mocked(listJoinedClassOptions).mockResolvedValue([{ id: joined.id, name: joined.name }]);
    navigation.params = new URLSearchParams('teacher=1');
    renderPage(<p>Lời mời giáo viên</p>);
    expect(screen.getByText('Lời mời giáo viên')).toBeInTheDocument();
    navigation.params = new URLSearchParams();
  });

  it('giữ thứ tự máy chủ, hiện trạng thái bài nộp và số chế độ đã xong', async () => {
    renderPage();

    const links = within(
      await screen.findByRole('list', { name: 'Bài tập: Cần làm' }),
    ).getAllByRole('link');
    expect(links.map((link) => link.textContent)).toEqual([
      expect.stringContaining('Bỏ lỡ'),
      expect.stringContaining('Đang làm'),
      expect.stringContaining('Đã nộp'),
    ]);
    expect(links[1]).toHaveTextContent('1/2 chế độ');
    expect(links[1]).toHaveAttribute('href', '/classes/assignments/a2');
    expect(links[1]).toHaveTextContent('Luyện viết');
    expect(links[1]).toHaveTextContent('10A1');
  });

  it('tham gia lớp bằng mã, mã chữ thường vẫn được', async () => {
    vi.mocked(joinClass).mockResolvedValue({ ...joined, id: 'c2', name: '11B2' });
    renderPage();

    await userEvent.click(screen.getByRole('button', { name: 'Tham gia lớp' }));
    const dialog = screen.getByRole('dialog', { name: 'Tham gia lớp' });
    await userEvent.type(within(dialog).getByLabelText('Mã lớp'), ' abc234 ');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Tham gia' }));

    await waitFor(() => expect(joinClass).toHaveBeenCalledWith({ joinCode: 'ABC234' }));
    await waitFor(() => expect(screen.queryByLabelText('Mã lớp')).not.toBeInTheDocument());
  });

  it('mở từ link mời: mã điền sẵn, hiện tên lớp, bấm là vào', async () => {
    navigation.params = new URLSearchParams('join=ABC234');
    vi.mocked(getClassInvite).mockResolvedValue({ className: '6A', teacherName: 'Cô Lan' });
    vi.mocked(joinClass).mockResolvedValue({ ...joined, id: 'c2', name: '6A' });
    renderPage();

    const dialog = await screen.findByRole('dialog', { name: 'Tham gia lớp' });
    expect(await within(dialog).findByText('6A, giáo viên Cô Lan')).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Tham gia' }));
    await waitFor(() => expect(joinClass).toHaveBeenCalledWith({ joinCode: 'ABC234' }));
    await waitFor(() => expect(navigation.replace).toHaveBeenCalledWith('/classes'));
    navigation.params = new URLSearchParams();
  });

  it('dán cả link mời vào ô mã lớp thì lấy đúng mã', async () => {
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: 'Tham gia lớp' }));
    const input = screen.getByLabelText('Mã lớp');
    await userEvent.click(input);
    await userEvent.paste('https://nhotu.vn/join/ABC234');
    expect(input).toHaveValue('ABC234');
  });

  it('không có mã: tìm giáo viên theo tên, xin vào lớp, rút lại được', async () => {
    const request = {
      id: 'r1',
      teacherId: 't1',
      teacherName: 'Cô Lan',
      status: 'pending' as const,
      createdAt: '2026-12-13T00:00:00.000Z',
    };
    vi.mocked(searchTeachers).mockResolvedValue([
      { id: 't1', displayName: 'Cô Lan', publicSetCount: 3 },
    ]);
    vi.mocked(createJoinRequest).mockImplementation(async () => {
      vi.mocked(listMyJoinRequests).mockResolvedValue([request]);
      return request;
    });
    vi.mocked(withdrawJoinRequest).mockResolvedValue();
    renderPage();

    await userEvent.click(screen.getByRole('button', { name: 'Tham gia lớp' }));
    await userEvent.click(screen.getByRole('button', { name: 'Tìm giáo viên của bạn' }));
    const dialog = screen.getByRole('dialog', { name: 'Tìm giáo viên' });
    await userEvent.type(within(dialog).getByLabelText('Tên giáo viên'), 'lan');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Tìm' }));
    await userEvent.click(
      await within(dialog).findByRole('button', { name: 'Xin vào lớp của Cô Lan' }),
    );
    expect(await within(dialog).findByText('Đã gửi')).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Đóng' }));

    expect(screen.getByText('Đang chờ Cô Lan duyệt')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Rút yêu cầu gửi Cô Lan' }));
    expect(vi.mocked(withdrawJoinRequest).mock.calls[0]?.[0]).toBe('r1');
  });

  it('báo lỗi mã sai định dạng và mã không có lớp', async () => {
    vi.mocked(joinClass).mockRejectedValue(
      new HttpError('Không tìm thấy lớp', 404, 'CLASS_NOT_FOUND'),
    );
    renderPage();

    await userEvent.click(screen.getByRole('button', { name: 'Tham gia lớp' }));
    const dialog = screen.getByRole('dialog', { name: 'Tham gia lớp' });
    await userEvent.type(within(dialog).getByLabelText('Mã lớp'), 'AB');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Tham gia' }));
    expect(await screen.findByText('Mã lớp gồm 6 ký tự')).toBeInTheDocument();
    expect(joinClass).not.toHaveBeenCalled();

    await userEvent.clear(within(dialog).getByLabelText('Mã lớp'));
    await userEvent.type(within(dialog).getByLabelText('Mã lớp'), 'XYZ567');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Tham gia' }));
    expect(
      await screen.findByText('Không có lớp nào dùng mã này. Hỏi lại giáo viên mã mới nhất.'),
    ).toBeInTheDocument();
  });

  it('rời lớp sau khi xác nhận', async () => {
    vi.mocked(leaveClass).mockResolvedValue();
    renderPage();

    const list = await screen.findByRole('list', { name: 'Lớp đã tham gia' });
    expect(within(list).getByText('Giáo viên Cô Lan')).toBeInTheDocument();
    await userEvent.click(within(list).getByRole('button', { name: 'Rời lớp 10A1' }));
    const dialog = screen.getByRole('dialog', { name: 'Rời lớp 10A1?' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Rời lớp' }));

    await waitFor(() => expect(leaveClass).toHaveBeenCalledWith('c1'));
  });

  it('chưa vào lớp nào và chưa có bài thì hướng dẫn nhập mã', async () => {
    vi.mocked(listJoinedClasses).mockResolvedValue(page([]));
    vi.mocked(listMyAssignments).mockResolvedValue(page([]));
    renderPage();

    expect(await screen.findByText('Bạn chưa vào lớp nào')).toBeInTheDocument();
    expect(screen.getByText('Không còn bài cần làm')).toBeInTheDocument();
  });

  it('lớp đã tham gia đọc số trang từ cpage và có nút chuyển trang', async () => {
    navigation.params = new URLSearchParams('cpage=2');
    vi.mocked(listJoinedClasses).mockResolvedValue({
      data: [joined],
      meta: { page: 2, limit: 20, total: 25 },
    });
    vi.mocked(listMyAssignments).mockResolvedValue(page([]));
    renderPage();

    expect(await screen.findByText('Trang 2/2')).toBeInTheDocument();
    expect(listJoinedClasses).toHaveBeenCalledWith(2, { q: undefined });
    expect(screen.getByRole('link', { name: 'Trang trước' })).toHaveAttribute('href', '/classes');
    navigation.params = new URLSearchParams();
  });

  it('đọc tab, lớp, từ khoá và sắp xếp từ URL, tab có số bài và giữ bộ lọc', async () => {
    navigation.params = new URLSearchParams('group=done&class=c1&q=unit&sort=-createdAt');
    vi.mocked(listMyAssignments).mockResolvedValue({
      ...page([assignment({ progressStatus: 'submitted' })]),
      counts: { todo: 3, done: 1, all: 4 },
    });
    renderPage();

    await screen.findByRole('list', { name: 'Bài tập: Đã nộp' });
    expect(listMyAssignments).toHaveBeenCalledWith(1, {
      group: 'done',
      classId: 'c1',
      q: 'unit',
      sort: '-createdAt',
    });
    const tabs = screen.getByRole('navigation', { name: 'Lọc theo trạng thái' });
    expect(within(tabs).getByRole('link', { name: 'Cần làm (3)' })).toHaveAttribute(
      'href',
      '/classes?class=c1&q=unit&sort=-createdAt',
    );
    expect(within(tabs).getByRole('link', { name: 'Đã nộp (1)' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(await screen.findByRole('option', { name: '10A1' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Lọc theo lớp' })).toHaveValue('c1');
    navigation.params = new URLSearchParams();
  });

  it('tìm và lọc lớp đưa bộ lọc vào URL, về trang 1', async () => {
    navigation.params = new URLSearchParams('bpage=3');
    renderPage();

    await userEvent.type(
      screen.getByRole('searchbox', { name: 'Tìm theo tên bộ từ' }),
      'unit{Enter}',
    );
    expect(navigation.push).toHaveBeenLastCalledWith('/classes?q=unit', { scroll: false });
    await screen.findByRole('option', { name: '10A1' });
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Lọc theo lớp' }), 'c1');
    expect(navigation.push).toHaveBeenLastCalledWith('/classes?class=c1', { scroll: false });
    await userEvent.type(screen.getByRole('searchbox', { name: 'Tìm lớp theo tên' }), '10a{Enter}');
    expect(navigation.push).toHaveBeenLastCalledWith('/classes?bpage=3&cq=10a', { scroll: false });
    navigation.params = new URLSearchParams();
  });

  it('lọc không ra bài nào thì cho xoá bộ lọc, giữ tab', async () => {
    navigation.params = new URLSearchParams('group=all&q=zzz');
    vi.mocked(listMyAssignments).mockResolvedValue(page([]));
    renderPage();

    expect(await screen.findByText('Không có bài nào khớp bộ lọc.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Xoá bộ lọc' })).toHaveAttribute(
      'href',
      '/classes?group=all',
    );
    navigation.params = new URLSearchParams();
  });
});
