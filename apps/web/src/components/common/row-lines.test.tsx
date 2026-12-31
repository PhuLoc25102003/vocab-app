import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { RowLines } from './row-lines';

describe('RowLines', () => {
  it('có đủ bốn phần: tên với giá trị, thông tin phụ với hạn', () => {
    render(<RowLines title="Unit 1" value="67%" meta="11A1" metaEnd="Hạn mai" />);
    for (const text of ['Unit 1', '67%', '11A1', 'Hạn mai']) {
      expect(screen.getByText(text)).toBeInTheDocument();
    }
    expect(screen.getByText('11A1')).toHaveClass('truncate');
  });

  it('nghĩa của từ xuống dòng thay vì bị cắt', () => {
    render(<RowLines title="environment" meta="môi trường tự nhiên quanh ta" wrapMeta />);
    expect(screen.getByText('môi trường tự nhiên quanh ta')).not.toHaveClass('truncate');
  });

  it('không có thông tin phụ thì chỉ còn một hàng', () => {
    const { container } = render(<RowLines title="Unit 1" />);
    expect(container.firstElementChild?.children).toHaveLength(1);
  });
});
