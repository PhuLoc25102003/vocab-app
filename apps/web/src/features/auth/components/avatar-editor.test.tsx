import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { Account } from '@vocab/shared';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getUploadConfig, uploadCardImage } from '@/lib/uploads';
import { changeAvatar } from '../api';
import { AvatarEditor } from './avatar-editor';

vi.mock('../api');
vi.mock('@/lib/uploads', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/uploads')>()),
  getUploadConfig: vi.fn(),
  uploadCardImage: vi.fn(),
}));

const CUSTOM = 'https://res.cloudinary.com/demo/image/upload/cards/u1/anh.webp';
const GOOGLE = 'https://lh3.googleusercontent.com/a/anh';
const account: Account = {
  id: 'u1',
  email: 'an@example.com',
  displayName: 'An',
  role: 'STUDENT',
  hasPassword: false,
  avatarUrl: GOOGLE,
  hasCustomAvatar: false,
};

function renderEditor(value: Account = account, images = true) {
  vi.mocked(getUploadConfig).mockResolvedValue({
    images,
    imageSearch: false,
    maxBytes: 1_048_576,
    contentTypes: ['image/png', 'image/jpeg', 'image/webp'],
  });
  const onSaved = vi.fn();
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const view = render(
    <QueryClientProvider client={client}>
      <AvatarEditor account={value} onSaved={onSaved} />
    </QueryClientProvider>,
  );
  return { onSaved, view };
}

describe('AvatarEditor', () => {
  beforeEach(() => vi.clearAllMocks());

  it('hiện ảnh Google và tải ảnh mới từ máy', async () => {
    vi.mocked(uploadCardImage).mockResolvedValue(CUSTOM);
    vi.mocked(changeAvatar).mockResolvedValue({ user: { ...account, avatarUrl: CUSTOM } });
    const { onSaved, view } = renderEditor();

    expect(screen.getByText('Đang dùng ảnh Google')).toBeInTheDocument();
    expect(view.container.querySelector('img')).toHaveAttribute('src', GOOGLE);
    await screen.findByRole('button', { name: 'Đổi ảnh' });
    expect(screen.queryByRole('button', { name: 'Gỡ ảnh' })).not.toBeInTheDocument();

    const file = new File(['x'], 'anh.png', { type: 'image/png' });
    fireEvent.change(view.container.querySelector('input[type="file"]')!, {
      target: { files: [file] },
    });

    await waitFor(() => expect(changeAvatar).toHaveBeenCalledWith(CUSTOM));
    expect(onSaved).toHaveBeenCalledWith(expect.objectContaining({ avatarUrl: CUSTOM }), true);
  });

  it('báo lỗi khi chọn tệp không phải ảnh và không tải lên', async () => {
    const { view } = renderEditor();
    await screen.findByRole('button', { name: 'Đổi ảnh' });

    fireEvent.change(view.container.querySelector('input[type="file"]')!, {
      target: { files: [new File(['x'], 'a.gif', { type: 'image/gif' })] },
    });

    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(uploadCardImage).not.toHaveBeenCalled();
  });

  it('gỡ ảnh tự tải để quay về ảnh Google', async () => {
    vi.mocked(changeAvatar).mockResolvedValue({ user: { ...account, avatarUrl: GOOGLE } });
    const { onSaved } = renderEditor({ ...account, avatarUrl: CUSTOM, hasCustomAvatar: true });

    await userEvent.click(await screen.findByRole('button', { name: 'Gỡ ảnh' }));

    await waitFor(() => expect(changeAvatar).toHaveBeenCalledWith(null));
    expect(onSaved).toHaveBeenCalledWith(expect.objectContaining({ avatarUrl: GOOGLE }), false);
  });

  it('kho ảnh chưa bật thì chỉ hiện chữ cái đầu, không có nút', async () => {
    renderEditor({ ...account, avatarUrl: null }, false);

    expect(await screen.findByText('A')).toBeInTheDocument();
    await waitFor(() => expect(getUploadConfig).toHaveBeenCalled());
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
