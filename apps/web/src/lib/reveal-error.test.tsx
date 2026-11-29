import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { withErrorReveal } from './reveal-error';

describe('withErrorReveal', () => {
  afterEach(() => vi.restoreAllMocks());

  it('gửi xong mà còn lỗi thì cuộn tới ô lỗi đầu tiên và focus vào đó', async () => {
    const scroll = vi.fn();
    Element.prototype.scrollIntoView = scroll;
    render(
      <form onSubmit={withErrorReveal(() => Promise.resolve())}>
        <input aria-label="Mô tả" />
        <input aria-label="Tên" aria-invalid="true" />
        <input aria-label="Email" aria-invalid="true" />
        <button type="submit">Lưu</button>
      </form>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Lưu' }));
    await act(() => new Promise((resolve) => requestAnimationFrame(() => resolve(null))));

    expect(scroll).toHaveBeenCalledTimes(1);
    expect(scroll.mock.contexts[0]).toBe(screen.getByLabelText('Tên'));
    expect(screen.getByLabelText('Tên')).toHaveFocus();
  });

  it('không làm gì khi form hợp lệ', async () => {
    const scroll = vi.fn();
    Element.prototype.scrollIntoView = scroll;
    render(
      <form onSubmit={withErrorReveal(() => Promise.resolve())}>
        <input aria-label="Tên" />
        <button type="submit">Lưu</button>
      </form>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Lưu' }));
    await act(() => new Promise((resolve) => requestAnimationFrame(() => resolve(null))));

    expect(scroll).not.toHaveBeenCalled();
  });
});
