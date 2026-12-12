import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getSetLearners, getSetTeacherInvite, requestToJoinTeacher } from '../api';
import { SetLearners } from './set-learners';
import { TeacherClassInvite } from './teacher-class-invite';

vi.mock('../api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api')>()),
  getSetLearners: vi.fn(),
  getSetTeacherInvite: vi.fn(),
  requestToJoinTeacher: vi.fn(),
}));

function wrap(node: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(<QueryClientProvider client={client}>{node}</QueryClientProvider>);
}

describe('SetLearners', () => {
  beforeEach(() => vi.clearAllMocks());

  it('hiện số người học và mời học sinh bật tài khoản giáo viên', async () => {
    vi.mocked(getSetLearners).mockResolvedValue({
      learners30d: 27,
      active7d: 9,
      inMyClasses: 4,
      notInMyClasses: 23,
    });
    wrap(<SetLearners setId="s1" isTeacher={false} />);
    expect(await screen.findByText('27 người đã học trong 30 ngày')).toBeVisible();
    expect(screen.getByText('9 người học trong 7 ngày gần nhất')).toBeVisible();
    expect(
      screen.getByRole('link', { name: 'Bật tài khoản giáo viên để xem từng em' }),
    ).toHaveAttribute('href', '/classes?teacher=1');
  });

  it('giáo viên có người ngoài lớp thì được mời tạo lớp', async () => {
    vi.mocked(getSetLearners).mockResolvedValue({
      learners30d: 3,
      active7d: 1,
      inMyClasses: 1,
      notInMyClasses: 2,
    });
    wrap(<SetLearners setId="s1" isTeacher />);
    expect(await screen.findByRole('link', { name: 'Tạo lớp để xem từng em' })).toHaveAttribute(
      'href',
      '/classes',
    );
  });

  it('chưa ai học thì nhắc gửi link, không có nút', async () => {
    vi.mocked(getSetLearners).mockResolvedValue({
      learners30d: 0,
      active7d: 0,
      inMyClasses: 0,
      notInMyClasses: 0,
    });
    wrap(<SetLearners setId="s1" isTeacher />);
    expect(await screen.findByText(/Chưa ai học bộ này trong 30 ngày/)).toBeVisible();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it('lỗi thì cho thử lại', async () => {
    vi.mocked(getSetLearners).mockRejectedValueOnce(new Error('mạng'));
    vi.mocked(getSetLearners).mockResolvedValueOnce({
      learners30d: 1,
      active7d: 1,
      inMyClasses: 1,
      notInMyClasses: 0,
    });
    wrap(<SetLearners setId="s1" isTeacher />);
    await userEvent.click(await screen.findByRole('button', { name: 'Thử lại' }));
    expect(await screen.findByText('Tất cả đều đang ở lớp của bạn.')).toBeVisible();
  });
});

describe('TeacherClassInvite', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
  });

  it('hiện lời mời có tên giáo viên, ẩn rồi thì không hiện lại', async () => {
    vi.mocked(getSetTeacherInvite).mockResolvedValue({
      teacherId: 't1',
      teacherName: 'Cô Lan',
      requestStatus: null,
    });
    wrap(<TeacherClassInvite setId="s1" />);
    expect(await screen.findByText(/Cô Lan có lớp trên app/)).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: 'Ẩn lời mời' }));
    expect(screen.queryByText(/Cô Lan có lớp trên app/)).not.toBeInTheDocument();
    expect(window.localStorage.getItem('teacher-invite-dismissed:s1')).toBe('1');
  });

  it('xin vào lớp ngay tại chỗ rồi báo đang chờ duyệt', async () => {
    const invite = { teacherId: 't1', teacherName: 'Cô Lan', requestStatus: null };
    vi.mocked(getSetTeacherInvite)
      .mockResolvedValueOnce(invite)
      .mockResolvedValue({ ...invite, requestStatus: 'pending' });
    vi.mocked(requestToJoinTeacher).mockResolvedValue();
    wrap(<TeacherClassInvite setId="s1" />);
    await userEvent.click(await screen.findByRole('button', { name: 'Xin vào lớp' }));
    expect(await screen.findByText(/Đã gửi yêu cầu tới Cô Lan/)).toBeVisible();
    expect(vi.mocked(requestToJoinTeacher).mock.calls[0]?.[0]).toBe('t1');
    expect(screen.queryByRole('button', { name: 'Xin vào lớp' })).not.toBeInTheDocument();
  });

  it('không có lời mời thì không hiện gì', async () => {
    vi.mocked(getSetTeacherInvite).mockResolvedValue(null);
    wrap(<TeacherClassInvite setId="s1" />);
    await vi.waitFor(() => expect(getSetTeacherInvite).toHaveBeenCalled());
    expect(screen.queryByRole('complementary')).not.toBeInTheDocument();
  });
});
