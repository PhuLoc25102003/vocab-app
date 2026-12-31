import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { TeachersPage } from './teachers-page';

vi.mock('@/components/common/theme-toggle', () => ({ ThemeToggle: () => null }));
vi.mock('@/components/common/language-switcher', () => ({ LanguageToggle: () => null }));

describe('TeachersPage', () => {
  it('đưa giáo viên mới tới đăng ký kèm ý định làm giáo viên, học sinh có lối nhập mã lớp', () => {
    render(<TeachersPage />);
    expect(screen.getByRole('link', { name: 'Tạo lớp miễn phí' })).toHaveAttribute(
      'href',
      '/register?next=%2Fclasses%3Fteacher%3D1',
    );
    expect(screen.getByRole('link', { name: 'Học thử như học sinh' })).toHaveAttribute(
      'href',
      '/public/explore',
    );
    expect(screen.getByRole('link', { name: 'Nhập mã lớp' })).toHaveAttribute(
      'href',
      '/classes?join=1',
    );
  });
});
