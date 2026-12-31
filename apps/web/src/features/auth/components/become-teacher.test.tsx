import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { AuthUser } from '@vocab/shared';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { HttpError } from '@/lib/http';
import { becomeTeacher } from '../api';
import { useAuthStore } from '../store';
import { BecomeTeacherCard } from './become-teacher';

const navigation = vi.hoisted(() => ({ params: new URLSearchParams(), push: vi.fn() }));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: navigation.push }),
  useSearchParams: () => navigation.params,
}));
vi.mock('../api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api')>()),
  becomeTeacher: vi.fn(),
}));

const student: AuthUser = { id: 'u1', email: 'an@example.com', displayName: 'An', role: 'STUDENT' };

function renderCard(autoOpen = false) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <BecomeTeacherCard autoOpen={autoOpen} />
    </QueryClientProvider>,
  );
}

describe('BecomeTeacherCard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    navigation.params = new URLSearchParams();
    useAuthStore.setState({ status: 'authenticated', user: student, accessToken: 't' });
  });

  it('học sinh bấm, xác nhận thì thành giáo viên', async () => {
    vi.mocked(becomeTeacher).mockResolvedValue({ ...student, role: 'TEACHER' });
    renderCard();
    expect(screen.getByRole('heading', { name: 'Bạn là giáo viên?' })).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: 'Bật tài khoản giáo viên' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Tôi là giáo viên' }));
    await waitFor(() => expect(useAuthStore.getState().user?.role).toBe('TEACHER'));
    expect(becomeTeacher).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(navigation.push).toHaveBeenCalledWith('/dashboard'));
    // Đã là giáo viên thì khung tự ẩn.
    expect(screen.queryByRole('heading', { name: 'Bạn là giáo viên?' })).not.toBeInTheDocument();
  });

  it('huỷ thì không gọi API', async () => {
    renderCard();
    await userEvent.click(screen.getByRole('button', { name: 'Bật tài khoản giáo viên' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Huỷ' }));
    expect(becomeTeacher).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('lỗi thì hộp vẫn mở, hiện lỗi, vai trò không đổi', async () => {
    vi.mocked(becomeTeacher).mockRejectedValue(new HttpError('Máy chủ lỗi', 500, 'INTERNAL'));
    renderCard();
    await userEvent.click(screen.getByRole('button', { name: 'Bật tài khoản giáo viên' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Tôi là giáo viên' }));
    expect(await screen.findByRole('dialog')).toHaveTextContent(/lỗi/i);
    expect(useAuthStore.getState().user?.role).toBe('STUDENT');
  });

  it('giáo viên không thấy khung', () => {
    useAuthStore.setState({ user: { ...student, role: 'TEACHER' } });
    renderCard(true);
    expect(screen.queryByRole('heading', { name: 'Bạn là giáo viên?' })).not.toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('link ?teacher=1 mở sẵn hộp cho học sinh', async () => {
    navigation.params = new URLSearchParams('teacher=1');
    renderCard();
    expect(await screen.findByRole('dialog', { name: 'Bật tài khoản giáo viên?' })).toBeVisible();
  });
});
