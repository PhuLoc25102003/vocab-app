import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TeacherFeedbackCard } from './teacher-feedback-card';

const URL = 'https://zalo.me/123';
const card = () => screen.queryByRole('region', { name: 'Bạn dùng app thấy thế nào?' });

describe('TeacherFeedbackCard', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.stubEnv('NEXT_PUBLIC_SUPPORT_ZALO_URL', URL);
  });
  afterEach(() => vi.unstubAllEnvs());

  it('đủ 3 học sinh thì hiện, nút Nhắn Zalo mở đúng link ở tab mới', () => {
    render(<TeacherFeedbackCard studentCount={3} />);
    expect(card()).toBeInTheDocument();
    const link = screen.getByRole('link', { name: 'Nhắn Zalo' });
    expect(link).toHaveAttribute('href', URL);
    expect(link).toHaveAttribute('target', '_blank');
  });

  it('chưa đủ học sinh thì không hiện', () => {
    render(<TeacherFeedbackCard studentCount={2} />);
    expect(card()).not.toBeInTheDocument();
  });

  it.each(['', 'javascript:alert(1)'])('link cấu hình là "%s" thì không hiện', (value) => {
    vi.stubEnv('NEXT_PUBLIC_SUPPORT_ZALO_URL', value);
    render(<TeacherFeedbackCard studentCount={3} />);
    expect(card()).not.toBeInTheDocument();
  });

  it.each([
    ['button', 'Để sau'],
    ['link', 'Nhắn Zalo'],
  ] as const)('bấm %s "%s" thì ẩn và mở lại trang cũng không hiện', async (role, name) => {
    const { unmount } = render(<TeacherFeedbackCard studentCount={3} />);
    await userEvent.click(screen.getByRole(role, { name }));
    expect(card()).not.toBeInTheDocument();
    unmount();
    render(<TeacherFeedbackCard studentCount={3} />);
    expect(card()).not.toBeInTheDocument();
  });
});
