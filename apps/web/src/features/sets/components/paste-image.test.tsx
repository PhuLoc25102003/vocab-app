import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { Card, SetDetail } from '@vocab/shared';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { optimizeImageUrl } from '@/lib/cloudinary';
import { getUploadConfig, uploadCardImage } from '@/lib/uploads';
import { getSet } from '../api';
import { EditSet } from './edit-set';

vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: vi.fn() }) }));
vi.mock('../api');
vi.mock('@/lib/uploads', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/uploads')>();
  return { ...actual, getUploadConfig: vi.fn(), uploadCardImage: vi.fn() };
});

const url = (name: string) => `https://res.cloudinary.com/demo/image/upload/cards/u1/${name}.webp`;
const card = (id: string, term: string, position: number): Card => ({
  id,
  position,
  term,
  definition: `nghĩa của ${term}`,
  phonetic: null,
  example: null,
  imageUrl: null,
  audioUrl: null,
});
const detail: SetDetail = {
  id: 's1',
  ownerId: 'u1',
  title: 'Trái cây',
  description: null,
  termLang: 'en',
  defLang: 'vi',
  visibility: 'PRIVATE',
  cardCount: 2,
  createdAt: '2026-11-01T00:00:00.000Z',
  updatedAt: '2026-11-18T05:00:00.000Z',
  owner: { displayName: 'An' },
  cards: [card('c1', 'apple', 0), card('c2', 'pear', 1)],
};
const png = (name = 'image.png', type = 'image/png') => new File(['x'], name, { type });
const clipboard = (files: File[], text = '') => ({
  clipboardData: { files, getData: (type: string) => (type === 'text/plain' ? text : '') },
});

async function renderEditor(images = true) {
  vi.mocked(getUploadConfig).mockResolvedValue({
    images,
    imageSearch: true,
    maxBytes: 1024 * 1024,
    contentTypes: ['image/png', 'image/jpeg', 'image/webp'],
  });
  vi.mocked(getSet).mockResolvedValue(detail);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <EditSet id="s1" />
    </QueryClientProvider>,
  );
  await screen.findByRole('button', { name: 'Tìm ảnh cho thẻ 2' });
}
const inCard = (number: number) => within(screen.getByRole('listitem', { name: `Thẻ ${number}` }));
const term = (number: number) => inCard(number).getByLabelText('Từ');

/** Bộ nhớ tạm giả cho nút "Dán ảnh"; `undefined` là trình duyệt không hỗ trợ. */
function stubClipboard(read: (() => Promise<unknown>) | undefined) {
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: read && { read } });
}

describe('dán ảnh vào bộ từ', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    stubClipboard(undefined);
    vi.mocked(uploadCardImage).mockResolvedValue(url('dan'));
  });
  afterEach(() => stubClipboard(undefined));

  it('Ctrl+V ở ô Từ đưa ảnh vào đúng thẻ đó', async () => {
    await renderEditor();

    fireEvent.paste(term(2), clipboard([png()]));

    expect(await inCard(2).findByRole('img', { name: 'Ảnh của thẻ 2' })).toHaveAttribute(
      'src',
      optimizeImageUrl(url('dan'), 320),
    );
    expect(inCard(1).queryByRole('img')).not.toBeInTheDocument();
    expect(screen.queryByRole('img', { name: 'Ảnh bìa của bộ từ' })).not.toBeInTheDocument();
  });

  it('Ctrl+V ở tên bộ từ hoặc khung ảnh bìa đặt ảnh bìa', async () => {
    await renderEditor();

    fireEvent.paste(screen.getByLabelText('Tên bộ từ'), clipboard([png()]));
    expect(await screen.findByRole('img', { name: 'Ảnh bìa của bộ từ' })).toBeInTheDocument();

    const frame = screen.getByRole('group', { name: /Khung ảnh bìa/ });
    frame.focus();
    expect(frame).toHaveFocus();
    fireEvent.paste(frame, clipboard([png()]));
    await waitFor(() => expect(uploadCardImage).toHaveBeenCalledTimes(2));
    expect(inCard(1).queryByRole('img')).not.toBeInTheDocument();
  });

  it('có chữ trong bộ nhớ tạm thì để trình duyệt dán chữ, không tải ảnh', async () => {
    await renderEditor();

    // `fireEvent` trả false khi sự kiện bị chặn.
    expect(fireEvent.paste(term(1), clipboard([png()], 'apple'))).toBe(true);
    expect(fireEvent.paste(term(1), clipboard([], 'apple'))).toBe(true);
    expect(uploadCardImage).not.toHaveBeenCalled();
  });

  it('chưa bật kho ảnh thì không nhận ảnh dán và không có nút', async () => {
    stubClipboard(() => Promise.resolve([]));
    await renderEditor(false);

    expect(fireEvent.paste(term(1), clipboard([png()]))).toBe(true);
    expect(uploadCardImage).not.toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: /Dán ảnh/ })).not.toBeInTheDocument();
  });

  it('dán loại ảnh không nhận thì báo lỗi tại thẻ', async () => {
    await renderEditor();

    fireEvent.paste(term(1), clipboard([png('a.gif', 'image/gif')]));

    expect(await inCard(1).findByRole('alert')).toHaveTextContent('Chỉ nhận ảnh PNG');
    expect(uploadCardImage).not.toHaveBeenCalled();
  });

  it('đổi chỗ thẻ trong lúc tải thì ảnh vẫn theo đúng thẻ', async () => {
    let finish: (value: string) => void = () => undefined;
    vi.mocked(uploadCardImage).mockReturnValue(new Promise((resolve) => (finish = resolve)));
    await renderEditor();

    fireEvent.paste(term(2), clipboard([png()]));
    await userEvent.click(inCard(2).getByRole('button', { name: 'Đưa thẻ 2 lên' }));
    expect(term(1)).toHaveValue('pear');
    await act(async () => finish(url('le')));

    expect(await inCard(1).findByRole('img', { name: 'Ảnh của thẻ 1' })).toBeInTheDocument();
    expect(inCard(2).queryByRole('img')).not.toBeInTheDocument();
  });

  it('dán hai lần liên tiếp thì giữ ảnh dán sau', async () => {
    const finish: ((value: string) => void)[] = [];
    vi.mocked(uploadCardImage).mockImplementation(
      () => new Promise((resolve) => finish.push(resolve)),
    );
    await renderEditor();

    fireEvent.paste(term(1), clipboard([png()]));
    fireEvent.paste(term(1), clipboard([png()]));
    await act(async () => finish[1]?.(url('sau')));
    await act(async () => finish[0]?.(url('truoc')));

    expect(inCard(1).getByRole('img')).toHaveAttribute('src', optimizeImageUrl(url('sau'), 320));
  });

  it('nút Dán ảnh đọc bộ nhớ tạm rồi tải ảnh lên', async () => {
    stubClipboard(() =>
      Promise.resolve([
        { types: ['text/html', 'image/png'], getType: () => Promise.resolve(png()) },
      ]),
    );
    await renderEditor();

    fireEvent.click(inCard(1).getByRole('button', { name: 'Dán ảnh cho thẻ 1' }));

    expect(await inCard(1).findByRole('img', { name: 'Ảnh của thẻ 1' })).toBeInTheDocument();
    expect(vi.mocked(uploadCardImage).mock.calls[0]?.[0].type).toBe('image/png');
  });

  it('nút Dán ảnh báo rõ khi chưa có ảnh hoặc bị chặn quyền', async () => {
    const read = vi.fn().mockResolvedValue([{ types: ['text/plain'] }]);
    stubClipboard(read);
    await renderEditor();
    const paste = () =>
      fireEvent.click(inCard(1).getByRole('button', { name: 'Dán ảnh cho thẻ 1' }));

    paste();
    expect(await inCard(1).findByText(/Chưa có ảnh nào được sao chép/)).toBeInTheDocument();
    read.mockRejectedValue(new DOMException('denied', 'NotAllowedError'));
    paste();
    expect(await inCard(1).findByText(/không cho đọc ảnh đã sao chép/)).toBeInTheDocument();
  });

  it('màn hình cảm ứng có hướng dẫn riêng, không nhắc Ctrl+V', async () => {
    stubClipboard(() => Promise.resolve([]));
    await renderEditor();

    const hint = inCard(1).getByText(/nhấn giữ ảnh/i);
    expect(hint).toHaveClass('pointer-coarse:inline');
    expect(hint).not.toHaveTextContent('Ctrl+V');
    expect(inCard(1).getByText(/Ctrl\+V/)).toHaveClass('pointer-coarse:hidden');
  });

  it('trình duyệt không hỗ trợ đọc bộ nhớ tạm thì ẩn nút', async () => {
    await renderEditor();

    expect(screen.queryByRole('button', { name: /Dán ảnh/ })).not.toBeInTheDocument();
  });
});
