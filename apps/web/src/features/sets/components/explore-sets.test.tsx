import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { PublicSetList } from '@vocab/shared';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { listPublicSeries, listPublicSets } from '../api';
import { EXPLORE_PAGE_SIZE, ExploreSets } from './explore-sets';

const navigation = vi.hoisted(() => ({ params: new URLSearchParams(), push: vi.fn() }));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: navigation.push }),
  useSearchParams: () => navigation.params,
}));
vi.mock('../api');

const result: PublicSetList = {
  data: [
    {
      id: 's1',
      ownerId: 'u1',
      title: 'Trái cây',
      description: null,
      termLang: 'en',
      defLang: 'vi',
      visibility: 'PUBLIC',
      cardCount: 12,
      createdAt: '2026-11-01T00:00:00.000Z',
      updatedAt: '2026-11-18T05:00:00.000Z',
      owner: { displayName: 'Lan' },
    },
  ],
  meta: { page: 1, limit: EXPLORE_PAGE_SIZE, total: 1 },
};
const emptyResult: PublicSetList = { ...result, data: [], meta: { ...result.meta, total: 0 } };

function renderExplore() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <ExploreSets />
    </QueryClientProvider>,
  );
}

describe('ExploreSets', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    navigation.params = new URLSearchParams();
    vi.mocked(listPublicSeries).mockResolvedValue({
      data: [],
      meta: { page: 1, limit: 100, total: 0 },
    });
  });

  it('đưa khách tới trang công khai của bộ từ', async () => {
    vi.mocked(listPublicSets).mockResolvedValue(result);
    navigation.params = new URLSearchParams();
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <ExploreSets audience="guest" />
      </QueryClientProvider>,
    );

    expect(await screen.findByRole('link', { name: 'Trái cây' })).toHaveAttribute(
      'href',
      '/public/sets/s1',
    );
    // Một chạm vào trang bộ từ công khai để thử đủ các kỹ năng; giáo viên có lối riêng.
    expect(screen.getByRole('link', { name: 'Học thử ngay' })).toHaveAttribute(
      'href',
      '/public/sets/s1',
    );
    expect(screen.getByRole('link', { name: 'Tôi là giáo viên' })).toHaveAttribute(
      'href',
      '/register?next=%2Fclasses%3Fteacher%3D1',
    );
    expect(listPublicSets).toHaveBeenCalledTimes(1);
  });

  it('hiện bộ từ công khai kèm người tạo và mở được chi tiết', async () => {
    vi.mocked(listPublicSets).mockResolvedValue(result);
    renderExplore();

    expect(await screen.findByRole('link', { name: 'Trái cây' })).toHaveAttribute(
      'href',
      '/sets/s1?from=explore',
    );
    expect(screen.getByText('Lan')).toBeInTheDocument();
  });

  it('tìm theo từ khoá trên URL', async () => {
    navigation.params = new URLSearchParams('q=fruit&page=2');
    vi.mocked(listPublicSets).mockResolvedValue(result);
    renderExplore();

    await screen.findByRole('link', { name: 'Trái cây' });
    expect(listPublicSets).toHaveBeenCalledWith({
      page: 2,
      limit: EXPLORE_PAGE_SIZE,
      q: 'fruit',
      sort: '-updatedAt',
    });
    expect(screen.getByRole('searchbox')).toHaveValue('fruit');
  });

  it('gửi tìm kiếm thì về trang đầu và bỏ khoảng trắng thừa', async () => {
    navigation.params = new URLSearchParams('page=3');
    vi.mocked(listPublicSets).mockResolvedValue(result);
    renderExplore();

    await userEvent.type(screen.getByRole('searchbox'), '  con vật {Enter}');

    expect(navigation.push).toHaveBeenCalledWith('/explore?q=con+v%E1%BA%ADt');
  });

  it('cho phép chọn sắp xếp theo nhiều tiêu chí', async () => {
    vi.mocked(listPublicSets).mockResolvedValue(result);
    renderExplore();

    const select = screen.getByRole('combobox', { name: /Sắp xếp/i });
    await userEvent.selectOptions(select, '-cardCount');

    expect(navigation.push).toHaveBeenCalledWith('/explore?sort=-cardCount', { scroll: false });
  });

  it('báo không có kết quả và cho xem tất cả', async () => {
    navigation.params = new URLSearchParams('q=xyz');
    vi.mocked(listPublicSets).mockResolvedValue(emptyResult);
    renderExplore();

    expect(await screen.findByText('Không tìm thấy bộ từ phù hợp')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Xem tất cả' })).toHaveAttribute('href', '/explore');
  });

  it('báo trang trống khi số trang lớn hơn dữ liệu', async () => {
    navigation.params = new URLSearchParams('page=5');
    vi.mocked(listPublicSets).mockResolvedValue({ ...result, data: [] });
    renderExplore();

    expect(await screen.findByText('Trang này không có bộ từ')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Về trang đầu' })).toHaveAttribute('href', '/explore');
  });

  it('lọc theo lớp và chủ đề trên URL, ẩn mục gợi ý và cho bỏ lọc', async () => {
    navigation.params = new URLSearchParams('grade=6&topic=school');
    vi.mocked(listPublicSets).mockResolvedValue({
      ...result,
      data: [{ ...result.data[0]!, grade: 6, topic: 'school' }],
    });
    renderExplore();

    expect(await screen.findByText('Lớp 6', { selector: 'span' })).toBeInTheDocument();
    expect(listPublicSets).toHaveBeenCalledWith(
      expect.objectContaining({ grade: 6, topic: 'school', page: 1 }),
    );
    expect(screen.getByRole('combobox', { name: 'Lớp' })).toHaveValue('6');
    expect(screen.getByRole('combobox', { name: 'Chủ đề' })).toHaveValue('school');
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Lớp' }), '7');
    expect(navigation.push).toHaveBeenCalledWith('/explore?grade=7&topic=school', {
      scroll: false,
    });
    expect(screen.getByRole('heading', { name: 'Kết quả' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Bỏ lọc' })).toHaveAttribute('href', '/explore');
    expect(screen.queryByRole('region', { name: 'Chương trình ở trường' })).not.toBeInTheDocument();
  });

  it('tách giáo trình trung tâm khỏi sách ở trường, chọn sách thì mở sách đó', async () => {
    vi.mocked(listPublicSets).mockResolvedValue(result);
    vi.mocked(listPublicSeries).mockResolvedValue({
      data: [
        {
          ownerId: 'u1',
          ownerName: 'Lan',
          name: 'Fun for Starters',
          setCount: 18,
          grade: 2,
          gradeMax: 4,
          category: 'CENTER',
          coverImageUrl: null,
        },
        {
          ownerId: 'u1',
          ownerName: 'Lan',
          name: 'Tiếng Anh lớp 6',
          setCount: 12,
          grade: 6,
          gradeMax: 6,
          category: 'TEXTBOOK',
          coverImageUrl: null,
        },
      ],
      meta: { page: 1, limit: 100, total: 2 },
    });
    renderExplore();

    const center = await screen.findByRole('region', { name: 'Giáo trình trung tâm' });
    expect(within(center).getByRole('link', { name: 'Fun for Starters' })).toHaveAttribute(
      'href',
      '/explore?series=Fun+for+Starters&owner=u1',
    );
    expect(within(center).getByText('Lớp 2–4')).toBeInTheDocument();
    const school = screen.getByRole('region', { name: 'Chương trình ở trường' });
    expect(within(school).getByText('12 bài')).toBeInTheDocument();

    await userEvent.selectOptions(
      screen.getByRole('combobox', { name: 'Sách' }),
      'Fun for Starters',
    );
    expect(navigation.push).toHaveBeenCalledWith('/explore?series=Fun+for+Starters&owner=u1', {
      scroll: false,
    });
  });

  it('trang một sách gọi API theo tên sách, chủ và số bài', async () => {
    navigation.params = new URLSearchParams('series=Tiếng Anh lớp 6&owner=u1');
    vi.mocked(listPublicSets).mockResolvedValue(result);
    renderExplore();

    expect(await screen.findByRole('heading', { name: 'Tiếng Anh lớp 6' })).toBeInTheDocument();
    expect(listPublicSets).toHaveBeenCalledWith(
      expect.objectContaining({ series: 'Tiếng Anh lớp 6', ownerId: 'u1', sort: 'seriesOrder' }),
    );
    expect(screen.getByRole('link', { name: 'Quay lại Khám phá' })).toHaveAttribute(
      'href',
      '/explore',
    );
  });

  it('hỏi lớp khi học sinh chưa chọn và lưu lớp đã chọn', async () => {
    vi.mocked(listPublicSets).mockResolvedValue(result);
    const change = vi.fn().mockResolvedValue(undefined);
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <ExploreSets grade={{ value: null, change, pending: false }} />
      </QueryClientProvider>,
    );

    expect(screen.getByRole('heading', { name: 'Bạn đang học lớp mấy?' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Lớp 6' }));
    expect(change).toHaveBeenCalledWith(6);
  });

  it('gợi ý bộ hợp với lớp đã chọn', async () => {
    vi.mocked(listPublicSets).mockResolvedValue(result);
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <ExploreSets grade={{ value: 6, change: vi.fn(), pending: false }} />
      </QueryClientProvider>,
    );

    expect(
      await screen.findByRole('heading', { name: 'Dành cho lớp 6 của bạn' }),
    ).toBeInTheDocument();
    expect(listPublicSets).toHaveBeenCalledWith(
      expect.objectContaining({ grade: 6, limit: 4, sort: 'seriesOrder' }),
    );
    expect(screen.getByRole('link', { name: /Xem tất cả/ })).toHaveAttribute(
      'href',
      '/explore?grade=6',
    );
  });

  it('cho thử lại khi tải thất bại', async () => {
    vi.mocked(listPublicSets).mockRejectedValue(new Error('Network error'));
    renderExplore();

    expect(await screen.findByText('Không tải được bộ từ')).toBeInTheDocument();
    vi.mocked(listPublicSets).mockResolvedValue(result);
    await userEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
    expect(await screen.findByRole('link', { name: 'Trái cây' })).toBeInTheDocument();
  });
});
