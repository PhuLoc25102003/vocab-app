import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { AuthUser, SetDetail as SetDetailData } from '@vocab/shared';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useAuthStore } from '@/features/auth/store';
import { listClassOptions } from '@/features/classes/api';
import { duplicateSet } from '@/features/sets/api';
import { SetDetailScreen } from './set-detail-screen';

const page = vi.hoisted(() => ({
  set: null as unknown,
  search: '',
  push: vi.fn(),
  replace: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: page.push, replace: page.replace }),
  useSearchParams: () => new URLSearchParams(page.search),
}));
vi.mock('@/features/sets/api');
vi.mock('@/features/classes/api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/features/classes/api')>()),
  listClassOptions: vi.fn(),
}));
// Chỉ kiểm tra nút thao tác, phần nội dung bộ từ đã có test riêng.
vi.mock('@/features/sets/components/set-detail', () => ({
  SetDetail: ({ renderActions }: { renderActions: (set: SetDetailData) => ReactNode }) =>
    renderActions(page.set as SetDetailData),
}));

const set = {
  id: 's1',
  ownerId: 'me',
  title: 'Unit 1',
  visibility: 'PUBLIC',
  cards: [{ id: 'c1', term: 'apple', definition: 'quả táo', example: null }],
} as unknown as SetDetailData;

function renderScreen(role: AuthUser['role'], overrides: Partial<SetDetailData> = {}) {
  page.set = { ...set, ...overrides };
  useAuthStore.setState({ user: { id: 'me', role } as AuthUser });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <SetDetailScreen id="s1" />
    </QueryClientProvider>,
  );
}

const assignButton = () => screen.queryByRole('button', { name: 'Giao bài' });

describe('SetDetailScreen: nút Giao bài', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    page.search = '';
    vi.mocked(listClassOptions).mockResolvedValue([{ id: 'c1', name: 'Lớp 6A' }]);
  });

  it('giáo viên giao thẳng bộ của mình', async () => {
    renderScreen('TEACHER');
    await userEvent.click(screen.getByRole('button', { name: 'Giao bài' }));
    const dialog = await screen.findByRole('dialog', { name: 'Giao bài' });
    expect(await within(dialog).findByRole('combobox', { name: 'Lớp' })).toBeInTheDocument();
  });

  it('bộ công khai của người khác: sao chép rồi mở bản sao với hộp giao bài', async () => {
    vi.mocked(duplicateSet).mockResolvedValue({ id: 'copy' } as Awaited<
      ReturnType<typeof duplicateSet>
    >);
    renderScreen('TEACHER', { ownerId: 'other' });
    await userEvent.click(screen.getByRole('button', { name: 'Giao bài' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Sao chép và giao' }));
    await vi.waitFor(() => expect(page.push).toHaveBeenCalledWith('/sets/copy?assign=1'));
  });

  it('ADMIN giao thẳng bộ của người khác', async () => {
    renderScreen('ADMIN', { ownerId: 'other' });
    await userEvent.click(screen.getByRole('button', { name: 'Giao bài' }));
    expect(await screen.findByRole('dialog', { name: 'Giao bài' })).toBeInTheDocument();
  });

  it('?assign=1 mở sẵn hộp giao, đóng lại thì bỏ tham số để tải lại trang không mở nữa', async () => {
    page.search = 'assign=1';
    renderScreen('TEACHER');
    const dialog = await screen.findByRole('dialog', { name: 'Giao bài' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Huỷ' }));
    expect(page.replace).toHaveBeenCalledWith('/sets/s1', { scroll: false });
  });

  it('học sinh, bộ trống, bộ bị ẩn và bộ riêng tư của người khác không có nút', () => {
    renderScreen('STUDENT');
    expect(assignButton()).not.toBeInTheDocument();
    renderScreen('TEACHER', { cards: [] });
    expect(assignButton()).not.toBeInTheDocument();
    renderScreen('TEACHER', { hiddenAt: new Date('2026-12-01') });
    expect(assignButton()).not.toBeInTheDocument();
    renderScreen('TEACHER', { ownerId: 'other', visibility: 'CLASS' });
    expect(assignButton()).not.toBeInTheDocument();
  });
});
