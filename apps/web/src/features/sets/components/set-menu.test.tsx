import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { SetSummary } from '@vocab/shared';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EyeOff } from 'lucide-react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ViewerRoleProvider } from '@/components/common/viewer-role';
import { ContextMenu, ContextMenuTrigger } from '@/components/ui/context-menu';
import { HttpError } from '@/lib/http';
import { deleteSet, duplicateSet, updateSet } from '../api';
import { SetCardMenu, SetDetailActions, type SetMenuItem } from './set-menu';

const navigation = vi.hoisted(() => ({ push: vi.fn() }));
const toasts = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: navigation.push }) }));
vi.mock('sonner', () => ({ toast: toasts }));
vi.mock('../api');

const set: SetSummary = {
  id: 's1',
  ownerId: 'u1',
  title: 'Trái cây',
  description: null,
  termLang: 'en',
  defLang: 'vi',
  visibility: 'PUBLIC',
  cardCount: 3,
  createdAt: '2026-11-20T00:00:00.000Z',
  updatedAt: '2026-11-20T00:00:00.000Z',
};

const hideItem: SetMenuItem = {
  key: 'hide',
  label: 'Ẩn bộ từ',
  icon: EyeOff,
  group: 'danger',
  danger: true,
  onSelect: vi.fn(),
};

function renderWithQuery(ui: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <ViewerRoleProvider role="TEACHER">{ui}</ViewerRoleProvider>
    </QueryClientProvider>,
  );
}

const menuItems = () => screen.getAllByRole('menuitem').map((item) => item.textContent);

async function openMenu() {
  await userEvent.click(screen.getByRole('button', { name: 'Thao tác khác' }));
  await screen.findByRole('menu');
}

describe('SetCardMenu', () => {
  beforeEach(() => vi.clearAllMocks());

  it('chủ bộ thấy thao tác quản lý theo một thứ tự, xoá luôn ở cuối', async () => {
    renderWithQuery(<SetCardMenu variant="dropdown" set={set} owner />);
    await openMenu();

    expect(menuItems()).toEqual([
      'Bắt đầu học',
      'Sửa bộ từ',
      'Nhập thêm thẻ',
      'Sao chép liên kết',
      'Tạo bản sao',
      'Chuyển thành Riêng tư',
      'Xoá bộ từ',
    ]);
    expect(screen.getByRole('menuitem', { name: 'Nhập thêm thẻ' })).toHaveAttribute(
      'href',
      '/sets/import?setId=s1',
    );
  });

  it('bộ của người khác chỉ có thao tác của người xem, không tự chép bộ của mình', async () => {
    renderWithQuery(
      <SetCardMenu variant="dropdown" set={set} owner={false} href="/sets/s1?from=explore" />,
    );
    await openMenu();

    expect(menuItems()).toEqual(['Bắt đầu học', 'Sao chép về thư viện', 'Sao chép liên kết']);
  });

  it('mục của ADMIN nằm cuối, sau đường kẻ', async () => {
    renderWithQuery(
      <SetCardMenu variant="dropdown" set={set} owner={false} extraItems={[hideItem]} />,
    );
    await openMenu();

    expect(menuItems().at(-1)).toBe('Ẩn bộ từ');
    expect(screen.getAllByRole('separator')).toHaveLength(2);
  });

  it('chủ bộ thấy mục chuyển thư mục khi có thư mục', async () => {
    renderWithQuery(
      <SetCardMenu
        variant="dropdown"
        set={set}
        owner
        folders={[{ id: 'f1', name: 'Lớp 8' }]}
        onMoveToFolder={vi.fn()}
      />,
    );
    await openMenu();
    await userEvent.click(screen.getByRole('menuitem', { name: 'Chuyển vào thư mục' }));

    expect(await screen.findByRole('dialog')).toHaveTextContent('Lớp 8');
  });

  it('khách bấm sao chép thì sang trang đăng nhập', async () => {
    renderWithQuery(
      <SetCardMenu
        variant="dropdown"
        set={set}
        owner={false}
        href="/public/sets/s1"
        audience="guest"
      />,
    );
    await openMenu();
    await userEvent.click(screen.getByRole('menuitem', { name: 'Sao chép về thư viện' }));

    expect(navigation.push).toHaveBeenCalledWith('/login');
    expect(duplicateSet).not.toHaveBeenCalled();
  });

  it('menu chuột phải có cùng danh sách', async () => {
    renderWithQuery(
      <ContextMenu>
        <ContextMenuTrigger>
          <div>Thẻ bộ từ</div>
        </ContextMenuTrigger>
        <SetCardMenu variant="context" set={set} owner={false} />
      </ContextMenu>,
    );
    await userEvent.pointer({ keys: '[MouseRight]', target: screen.getByText('Thẻ bộ từ') });

    await screen.findByRole('menu');
    expect(menuItems()).toEqual(['Bắt đầu học', 'Sao chép về thư viện', 'Sao chép liên kết']);
  });

  it('đổi phạm vi bộ từ ngay trong menu', async () => {
    vi.mocked(updateSet).mockResolvedValue({ ...set, visibility: 'PRIVATE' } as never);
    renderWithQuery(<SetCardMenu variant="dropdown" set={set} owner />);
    await openMenu();
    await userEvent.click(screen.getByRole('menuitem', { name: 'Chuyển thành Riêng tư' }));

    await waitFor(() => expect(updateSet).toHaveBeenCalledWith('s1', { visibility: 'PRIVATE' }));
  });
});

describe('SetDetailActions', () => {
  beforeEach(() => vi.clearAllMocks());

  const startDelete = async () => {
    await openMenu();
    await userEvent.click(screen.getByRole('menuitem', { name: 'Xoá bộ từ' }));
    return screen.findByRole('dialog', { name: 'Xoá bộ từ "Trái cây"?' });
  };

  it('chủ bộ có nút Sửa, menu bỏ những mục trang đã có', async () => {
    renderWithQuery(<SetDetailActions set={set} owner />);
    expect(screen.getByRole('link', { name: 'Sửa bộ từ' })).toHaveAttribute(
      'href',
      '/sets/s1/edit',
    );
    await openMenu();

    expect(menuItems()).toEqual([
      'Nhập thêm thẻ',
      'Sao chép liên kết',
      'Tạo bản sao',
      'Chuyển thành Riêng tư',
      'Xoá bộ từ',
    ]);
  });

  it('người xem có nút Sao chép về thư viện và mở bản sao', async () => {
    vi.mocked(duplicateSet).mockResolvedValue({ ...set, id: 's2' } as never);
    renderWithQuery(<SetDetailActions set={set} owner={false} extraItems={[hideItem]} />);
    await userEvent.click(screen.getByRole('button', { name: 'Sao chép về thư viện' }));

    await waitFor(() => expect(navigation.push).toHaveBeenCalledWith('/sets/s2'));
    expect(toasts.success).toHaveBeenCalledWith('Đã sao chép bộ từ');

    await openMenu();
    expect(menuItems()).toEqual(['Sao chép liên kết', 'Ẩn bộ từ']);
  });

  it('hỏi bằng hộp thoại, chỉ xoá sau khi xác nhận rồi về danh sách', async () => {
    vi.mocked(deleteSet).mockResolvedValue();
    renderWithQuery(<SetDetailActions set={set} owner />);
    const dialog = await startDelete();
    expect(deleteSet).not.toHaveBeenCalled();

    await userEvent.click(within(dialog).getByRole('button', { name: 'Xoá bộ từ' }));

    await waitFor(() => expect(navigation.push).toHaveBeenCalledWith('/sets'));
    expect(vi.mocked(deleteSet).mock.calls[0]?.[0]).toBe('s1');
    expect(toasts.success).toHaveBeenCalledWith('Đã xoá bộ từ');
  });

  it('báo lỗi trong hộp thoại và ở lại trang khi không xoá được', async () => {
    vi.mocked(deleteSet).mockRejectedValue(new HttpError('Bạn không có quyền', 403, 'FORBIDDEN'));
    renderWithQuery(<SetDetailActions set={set} owner />);
    const dialog = await startDelete();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Xoá bộ từ' }));

    expect(await within(dialog).findByText('Bạn không có quyền')).toBeInTheDocument();
    expect(navigation.push).not.toHaveBeenCalled();
  });
});
