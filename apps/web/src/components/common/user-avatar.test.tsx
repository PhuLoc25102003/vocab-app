import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { UserAvatar } from './user-avatar';

describe('UserAvatar', () => {
  it('hiện ảnh không gửi Referer, ảnh lỗi thì về chữ cái đầu', () => {
    const { container } = render(<UserAvatar name="  đặng lộc" src="https://example.com/a.png" />);
    const image = container.querySelector('img');
    expect(image).toHaveAttribute('referrerpolicy', 'no-referrer');

    fireEvent.error(image!);

    expect(container.querySelector('img')).toBeNull();
    expect(screen.getByText('Đ')).toBeInTheDocument();
  });

  it('không có ảnh thì hiện chữ cái đầu hoặc dấu hỏi', () => {
    const { rerender } = render(<UserAvatar name="An" />);
    expect(screen.getByText('A')).toBeInTheDocument();
    rerender(<UserAvatar name="   " />);
    expect(screen.getByText('?')).toBeInTheDocument();
  });
});
