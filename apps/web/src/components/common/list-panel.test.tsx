import { act, render, screen } from '@testing-library/react';
import { useState } from 'react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ListNoMatch, ListPager, ListPanel, ListToolbar } from './list-panel';

describe('ListPanel', () => {
  it('khung có tiêu đề kèm tổng số, tab trong URL, ô tìm gửi khi Enter', async () => {
    const onSearch = vi.fn();
    render(
      <ListPanel
        title="Bài tập"
        count={128}
        toolbar={
          <ListToolbar
            tabs={[
              { label: 'Cần làm', href: '/classes', current: true, count: 6 },
              { label: 'Đã nộp', href: '/classes?group=done', current: false },
            ]}
            search={{ label: 'Tìm theo tên bộ', value: '', onSearch }}
          />
        }
        footer={
          <ListPager
            page={2}
            pageSize={20}
            total={128}
            hrefFor={(page) => `/classes?page=${page}`}
          />
        }
      >
        <p>Nội dung</p>
      </ListPanel>,
    );

    expect(screen.getByRole('region', { name: /Bài tập/ })).toHaveTextContent('128');
    expect(screen.getByRole('link', { name: 'Cần làm (6)' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    await userEvent.type(
      screen.getByRole('searchbox', { name: 'Tìm theo tên bộ' }),
      ' unit {enter}',
    );
    expect(onSearch).toHaveBeenCalledWith('unit');
    expect(screen.getByText('21–40 trên 128')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Trang sau' })).toHaveAttribute(
      'href',
      '/classes?page=3',
    );
  });

  it('đang tải trang mới thì giữ nội dung cũ và báo bận, thân khung không tự cuộn', () => {
    render(
      <ListPanel title="Lớp" busy>
        <p>Lớp 10A1</p>
      </ListPanel>,
    );
    const body = screen.getByText('Lớp 10A1').parentElement;
    expect(body).toHaveAttribute('aria-busy', 'true');
    expect(body?.className).not.toMatch(/overflow|max-h/);
  });

  it('không khớp bộ lọc thì cho xoá bộ lọc', () => {
    render(<ListNoMatch text="Không có bài nào khớp" clearHref="/classes" />);
    expect(screen.getByRole('link', { name: 'Xoá bộ lọc' })).toHaveAttribute('href', '/classes');
  });

  it('kết quả tìm về giữa lúc gõ thì không xoá dấu cách vừa gõ', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    function Harness() {
      const [value, setValue] = useState('');
      return <ListToolbar search={{ label: 'Tìm lớp', value, onSearch: setValue }} />;
    }
    render(<Harness />);
    const box = screen.getByRole('searchbox', { name: 'Tìm lớp' });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await user.type(box, 'lớp');
    await act(() => vi.advanceTimersByTimeAsync(200));
    await user.type(box, ' ');
    await act(() => vi.advanceTimersByTimeAsync(400));
    expect(box).toHaveValue('lớp ');
    await user.type(box, 'A');
    await act(() => vi.advanceTimersByTimeAsync(400));
    expect(box).toHaveValue('lớp A');
    vi.useRealTimers();
  });
});
