import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ERROR_CODES, type SetDetail, type SetSummary } from '@vocab/shared';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Activity, type ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ViewerRoleProvider } from '@/components/common/viewer-role';
import { HttpError } from '@/lib/http';
import { createSet, getSet, replaceCards, updateSet } from '../api';
import { CreateSet } from './create-set';
import { EditSet } from './edit-set';

const navigation = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));

vi.mock('next/navigation', () => ({ useRouter: () => navigation }));
vi.mock('../api');

const summary: SetSummary = {
  id: 's1',
  ownerId: 'u1',
  title: 'Trái cây',
  description: 'Từ cơ bản',
  termLang: 'en',
  defLang: 'vi',
  visibility: 'CLASS',
  cardCount: 0,
  createdAt: '2026-11-01T00:00:00.000Z',
  updatedAt: '2026-11-18T05:00:00.000Z',
};
const detail: SetDetail = { ...summary, owner: { displayName: 'An' }, cards: [] };

function renderWithQuery(ui: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

const save = () => userEvent.click(screen.getByRole('button', { name: 'Lưu bộ từ' }));

describe('CreateSet', () => {
  beforeEach(() => vi.clearAllMocks());

  it('báo lỗi dưới ô tên và không gửi khi thiếu tên', async () => {
    renderWithQuery(<CreateSet />);
    await save();

    expect(await screen.findByText('Hãy nhập tên bộ từ')).toBeInTheDocument();
    expect(screen.getByLabelText('Tên bộ từ')).toHaveFocus();
    expect(screen.getByLabelText('Tên bộ từ')).toHaveAttribute('aria-invalid', 'true');
    expect(createSet).not.toHaveBeenCalled();
  });

  it('tạo bộ từ, bỏ mô tả trống rồi về danh sách', async () => {
    vi.mocked(createSet).mockResolvedValue(summary);
    renderWithQuery(<CreateSet />);
    await userEvent.type(screen.getByLabelText('Tên bộ từ'), '  Trái cây ');
    await userEvent.click(screen.getByRole('radio', { name: 'Công khai' }));
    await save();

    await waitFor(() => expect(navigation.replace).toHaveBeenCalledWith('/sets/s1'));
    expect(vi.mocked(createSet).mock.calls[0]?.[0]).toEqual({
      title: 'Trái cây',
      description: undefined,
      coverImageUrl: null,
      termLang: 'en',
      defLang: 'vi',
      visibility: 'PUBLIC',
      category: null,
      topic: null,
      level: null,
      grade: null,
      gradeMax: null,
      series: null,
      seriesOrder: null,
      cards: [],
    });
  });

  it('không hiển thị trường chọn ngôn ngữ, mặc định termLang là en và defLang là vi', async () => {
    vi.mocked(createSet).mockResolvedValue(summary);
    renderWithQuery(<CreateSet />);
    expect(screen.queryByLabelText('Ngôn ngữ của từ')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Ngôn ngữ của nghĩa')).not.toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Tên bộ từ'), 'Bộ từ mới');
    await save();
    await waitFor(() =>
      expect(vi.mocked(createSet).mock.calls[0]?.[0]).toMatchObject({
        termLang: 'en',
        defLang: 'vi',
      }),
    );
  });

  it('giải thích từng lựa chọn ai xem được, mặc định riêng tư', () => {
    renderWithQuery(<CreateSet />);

    expect(screen.getByRole('group', { name: 'Ai xem được' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Riêng tư' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Riêng tư' })).toHaveAccessibleDescription(
      'Chỉ mình bạn xem và học. Không hiện ở Khám phá.',
    );
    expect(screen.getByRole('radio', { name: 'Công khai' })).toHaveAccessibleDescription(
      /kể cả người chưa đăng nhập/,
    );
    expect(screen.queryByRole('radio', { name: 'Lớp học' })).not.toBeInTheDocument();
  });

  it('học sinh chỉ tạo bộ riêng tư nên không thấy lựa chọn ai xem được', async () => {
    vi.mocked(createSet).mockResolvedValue(summary);
    renderWithQuery(
      <ViewerRoleProvider role="STUDENT">
        <CreateSet />
      </ViewerRoleProvider>,
    );

    expect(screen.queryByRole('group', { name: 'Ai xem được' })).not.toBeInTheDocument();
    expect(screen.queryByText('Phân loại')).not.toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Tên bộ từ'), 'Trái cây');
    await userEvent.click(screen.getByRole('button', { name: 'Lưu bộ từ' }));

    await waitFor(() => expect(createSet).toHaveBeenCalled());
    expect(vi.mocked(createSet).mock.calls[0]?.[0]).toMatchObject({ visibility: 'PRIVATE' });
  });

  it('giáo viên vẫn chọn được công khai', () => {
    renderWithQuery(
      <ViewerRoleProvider role="TEACHER">
        <CreateSet />
      </ViewerRoleProvider>,
    );

    expect(screen.getByRole('radio', { name: 'Công khai' })).toBeInTheDocument();
    expect(screen.getByText('Phân loại')).toBeInTheDocument();
  });

  it('trở về form trống khi quay lại trang đã ẩn', async () => {
    const client = new QueryClient();
    const page = (mode: 'visible' | 'hidden') => (
      <QueryClientProvider client={client}>
        <Activity mode={mode}>
          <CreateSet />
        </Activity>
      </QueryClientProvider>
    );
    const { rerender } = render(page('visible'));
    await userEvent.type(screen.getByLabelText('Tên bộ từ'), 'Trái cây');

    rerender(page('hidden'));
    rerender(page('visible'));

    await waitFor(() => expect(screen.getByLabelText('Tên bộ từ')).toHaveValue(''));
  });

  it('mở lại trang đã ẩn thì tên vừa gõ vẫn được lưu, không báo thiếu tên', async () => {
    vi.mocked(createSet).mockResolvedValue(summary);
    const client = new QueryClient();
    const page = (mode: 'visible' | 'hidden') => (
      <QueryClientProvider client={client}>
        <Activity mode={mode}>
          <CreateSet />
        </Activity>
      </QueryClientProvider>
    );
    const { rerender } = render(page('visible'));
    await userEvent.type(screen.getByLabelText('Tên bộ từ'), 'Unit 6');

    rerender(page('hidden'));
    rerender(page('visible'));
    await waitFor(() => expect(screen.getByLabelText('Tên bộ từ')).toHaveValue(''));
    await userEvent.type(screen.getByLabelText('Tên bộ từ'), 'Unit 7');
    await save();

    await waitFor(() => expect(createSet).toHaveBeenCalled());
    expect(vi.mocked(createSet).mock.calls[0]?.[0]).toMatchObject({ title: 'Unit 7' });
    expect(screen.queryByText('Hãy nhập tên bộ từ')).not.toBeInTheDocument();
  });

  it('gắn lỗi của API vào đúng ô và giữ nguyên trang', async () => {
    vi.mocked(createSet).mockRejectedValue(
      new HttpError('Dữ liệu không hợp lệ', 400, ERROR_CODES.VALIDATION_ERROR, [
        { path: 'title', message: 'Tên đã bị từ chối' },
      ]),
    );
    renderWithQuery(<CreateSet />);
    await userEvent.type(screen.getByLabelText('Tên bộ từ'), 'Trái cây');
    await save();

    expect(await screen.findByText('Tên đã bị từ chối')).toBeInTheDocument();
    expect(navigation.replace).not.toHaveBeenCalled();
  });
});

describe('EditSet', () => {
  beforeEach(() => vi.clearAllMocks());

  it('báo lỗi chung ở đầu form khi không lưu được', async () => {
    vi.mocked(getSet).mockResolvedValue(detail);
    vi.mocked(updateSet).mockRejectedValue(
      new HttpError('Bạn không có quyền', 403, ERROR_CODES.FORBIDDEN),
    );
    renderWithQuery(<EditSet id="s1" />);
    await screen.findByLabelText('Tên bộ từ');
    await save();

    expect(await screen.findByRole('alert')).toHaveTextContent('Bạn không có quyền');
    expect(navigation.replace).not.toHaveBeenCalled();
  });

  it('hỏi lại bằng hộp thoại của app khi rời form chưa lưu bằng liên kết', async () => {
    const confirm = vi.spyOn(window, 'confirm');
    renderWithQuery(<CreateSet />);
    await userEvent.type(screen.getByLabelText('Tên bộ từ'), 'Trái cây');

    await userEvent.click(screen.getByRole('link', { name: 'Huỷ' }));
    const dialog = await screen.findByRole('dialog', { name: 'Rời trang khi chưa lưu?' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Ở lại' }));
    expect(navigation.push).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Tên bộ từ')).toHaveValue('Trái cây');

    await userEvent.click(screen.getByRole('link', { name: 'Huỷ' }));
    await userEvent.click(
      within(await screen.findByRole('dialog')).getByRole('button', { name: 'Rời trang' }),
    );
    await waitFor(() => expect(navigation.push).toHaveBeenCalledWith('/sets'));
    expect(confirm).not.toHaveBeenCalled();
    confirm.mockRestore();
  });

  it('không hỏi khi form chưa đổi', async () => {
    renderWithQuery(<CreateSet />);
    screen.getByRole('link', { name: 'Huỷ' }).addEventListener('click', (event) => {
      event.preventDefault();
    });

    await userEvent.click(screen.getByRole('link', { name: 'Huỷ' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('không hỏi khi chỉ thêm rồi xoá dòng trống, chưa gõ nội dung', async () => {
    renderWithQuery(<CreateSet />);
    await userEvent.click(screen.getByRole('button', { name: 'Thêm thẻ' }));
    await userEvent.click(screen.getByRole('button', { name: 'Xoá thẻ 2' }));
    screen.getByRole('link', { name: 'Huỷ' }).addEventListener('click', (event) => {
      event.preventDefault();
    });

    await userEvent.click(screen.getByRole('link', { name: 'Huỷ' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('hiện trạng thái đang tải', () => {
    vi.mocked(getSet).mockReturnValue(new Promise(() => undefined));
    renderWithQuery(<EditSet id="s1" />);

    expect(screen.getByRole('status', { name: 'Đang tải bộ từ' })).toBeInTheDocument();
  });

  it('điền dữ liệu cũ, giữ chế độ lớp học và gửi null khi xoá mô tả', async () => {
    vi.mocked(getSet).mockResolvedValue(detail);
    vi.mocked(updateSet).mockResolvedValue(summary);
    vi.mocked(replaceCards).mockResolvedValue();
    renderWithQuery(<EditSet id="s1" />);

    const description = await screen.findByLabelText('Mô tả (không bắt buộc)');
    expect(screen.getByRole('radio', { name: 'Lớp học' })).toBeChecked();
    await userEvent.clear(description);
    await save();

    await waitFor(() => expect(navigation.replace).toHaveBeenCalledWith('/sets/s1'));
    expect(updateSet).toHaveBeenCalledWith('s1', {
      title: 'Trái cây',
      description: null,
      coverImageUrl: null,
      termLang: 'en',
      defLang: 'vi',
      visibility: 'CLASS',
      category: null,
      topic: null,
      level: null,
      grade: null,
      gradeMax: null,
      series: null,
      seriesOrder: null,
    });
    expect(replaceCards).toHaveBeenCalledWith('s1', { cards: [] });
  });

  it('đánh dấu sao các trường bắt buộc, trường tuỳ chọn thì không', async () => {
    vi.mocked(getSet).mockResolvedValue({
      ...detail,
      cards: [
        {
          id: 'c1',
          position: 0,
          term: 'apple',
          definition: 'quả táo',
          phonetic: null,
          example: null,
          imageUrl: null,
          audioUrl: null,
        },
      ],
    });
    renderWithQuery(<EditSet id="s1" />);

    expect(await screen.findByLabelText('Tên bộ từ')).toBeRequired();
    expect(screen.getByLabelText('Từ')).toBeRequired();
    expect(screen.getByLabelText('Nghĩa')).toBeRequired();
    expect(screen.getByLabelText('Mô tả (không bắt buộc)')).not.toBeRequired();
    expect(screen.getByLabelText('Ví dụ (không bắt buộc)')).not.toBeRequired();
    expect(screen.getAllByText('*')).toHaveLength(3);
  });

  it('hiện ảnh bìa đang có và gửi null khi gỡ ảnh bìa', async () => {
    const cover = 'https://images.unsplash.com/photo-1?w=800';
    vi.mocked(getSet).mockResolvedValue({ ...detail, coverImageUrl: cover });
    vi.mocked(updateSet).mockResolvedValue(summary);
    vi.mocked(replaceCards).mockResolvedValue();
    renderWithQuery(<EditSet id="s1" />);

    expect(await screen.findByRole('img', { name: 'Ảnh bìa của bộ từ' })).toHaveAttribute(
      'src',
      cover,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Đổi ảnh bìa' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Gỡ ảnh' }));
    expect(screen.queryByRole('img', { name: 'Ảnh bìa của bộ từ' })).not.toBeInTheDocument();
    await save();

    await waitFor(() => expect(navigation.replace).toHaveBeenCalledWith('/sets/s1'));
    expect(vi.mocked(updateSet).mock.calls[0]?.[1]).toMatchObject({ coverImageUrl: null });
  });

  it('báo không tìm thấy khi API trả 404', async () => {
    vi.mocked(getSet).mockRejectedValue(
      new HttpError('Không tìm thấy bộ từ', 404, ERROR_CODES.SET_NOT_FOUND),
    );
    renderWithQuery(<EditSet id="s1" />);

    expect(await screen.findByText('Không tìm thấy bộ từ')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Thử lại' })).not.toBeInTheDocument();
  });

  it('báo lỗi và thử lại được', async () => {
    vi.mocked(getSet).mockRejectedValueOnce(new Error('Mất mạng'));
    vi.mocked(getSet).mockResolvedValue(detail);
    renderWithQuery(<EditSet id="s1" />);

    await userEvent.click(await screen.findByRole('button', { name: 'Thử lại' }));
    expect(await screen.findByLabelText('Tên bộ từ')).toHaveValue('Trái cây');
  });
});
