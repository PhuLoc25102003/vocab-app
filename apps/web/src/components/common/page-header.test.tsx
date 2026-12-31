import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Link from 'next/link';
import { describe, expect, it, vi } from 'vitest';
import { Button } from '@/components/ui/button';
import { PageHeader } from './page-header';

const MORE = 'Tuỳ chọn trang';

describe('PageHeader', () => {
  it('một nút thì để thẳng, không có nút ba chấm', () => {
    render(<PageHeader title="Quản trị" actions={<Button>Quản lý</Button>} />);
    expect(screen.getByRole('button', { name: 'Quản lý' })).toBeVisible();
    expect(screen.queryByRole('button', { name: MORE })).not.toBeInTheDocument();
  });

  it('bỏ qua nút không hiện khi đếm', () => {
    const canDelete = false;
    render(
      <PageHeader
        title="Lớp học"
        actions={
          <>
            <Button>Tạo lớp</Button>
            {canDelete ? <Button>Xoá</Button> : null}
          </>
        }
      />,
    );
    expect(screen.queryByRole('button', { name: MORE })).not.toBeInTheDocument();
  });

  it('từ hai nút thì có menu ba chấm, chọn bằng bàn phím và đóng menu rồi mới chạy', async () => {
    const user = userEvent.setup();
    const create = vi.fn();
    render(
      <PageHeader
        title="Lớp học"
        actions={
          <>
            <Button asChild variant="secondary">
              <Link href="/classes/quizzes">Kiểm tra</Link>
            </Button>
            <Button onClick={create}>Tạo lớp</Button>
          </>
        }
      />,
    );
    screen.getByRole('button', { name: MORE }).focus();
    await user.keyboard('{Enter}');
    expect(await screen.findByRole('menuitem', { name: 'Kiểm tra' })).toHaveAttribute(
      'href',
      '/classes/quizzes',
    );
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('menuitem', { name: 'Tạo lớp' })).toHaveFocus();
    await user.keyboard('{Enter}');
    await waitFor(() => expect(create).toHaveBeenCalledOnce());
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });
});
