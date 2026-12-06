import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CardImage, optimizeCardImageUrl } from './card-image';

describe('CardImage', () => {
  it('chèn f_auto,q_auto cho ảnh Cloudinary nhưng giữ nguyên nguồn khác', () => {
    expect(
      optimizeCardImageUrl('https://res.cloudinary.com/demo/image/upload/v1/cards/cat.jpg'),
    ).toBe(
      'https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,w_640,c_limit/v1/cards/cat.jpg',
    );
    expect(
      optimizeCardImageUrl('https://res.cloudinary.com/demo/image/upload/f_auto/v1/cat.jpg'),
    ).toBe('https://res.cloudinary.com/demo/image/upload/f_auto/v1/cat.jpg');
    expect(optimizeCardImageUrl('https://images.unsplash.com/photo-123')).toBe(
      'https://images.unsplash.com/photo-123',
    );
  });

  it('ẩn ảnh gọn khi nguồn ngoài lỗi tải', () => {
    render(<CardImage src="https://images.unsplash.com/broken" alt="Minh hoạ" />);
    const img = screen.getByRole('img', { name: 'Minh hoạ' });
    expect(img).toHaveAttribute('decoding', 'async');
    fireEvent.error(img);
    expect(screen.queryByRole('img', { name: 'Minh hoạ' })).not.toBeInTheDocument();
  });
});
