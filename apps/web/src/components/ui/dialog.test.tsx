import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Dialog } from './dialog';

describe('Dialog', () => {
  it('không portal thẻ dialog ra document.body khi đang đóng', () => {
    render(
      <Dialog open={false} onRequestClose={vi.fn()} labelledBy="dlg-title">
        <h2 id="dlg-title">Title</h2>
      </Dialog>,
    );
    expect(document.body.querySelectorAll('dialog')).toHaveLength(0);
  });

  it('mở dialog khi open=true và gỡ khỏi body khi đóng lại', () => {
    const { rerender } = render(
      <Dialog open={true} onRequestClose={vi.fn()} labelledBy="dlg-title" layout="sheet">
        <h2 id="dlg-title">Sheet Title</h2>
      </Dialog>,
    );

    const dialog = document.body.querySelector('dialog');
    expect(dialog).not.toBeNull();
    expect(dialog?.className).toContain('pb-[env(safe-area-inset-bottom)]');
    expect(screen.getByText('Sheet Title')).toBeInTheDocument();

    rerender(
      <Dialog open={false} onRequestClose={vi.fn()} labelledBy="dlg-title" layout="sheet">
        <h2 id="dlg-title">Sheet Title</h2>
      </Dialog>,
    );
    expect(document.body.querySelectorAll('dialog')).toHaveLength(0);
  });

  it('cho phép cuộn nội bộ ở layout centered để không bị cắt trên màn hình ngắn', () => {
    render(
      <Dialog open={true} onRequestClose={vi.fn()} labelledBy="dlg-title" layout="centered">
        <h2 id="dlg-title">Centered</h2>
      </Dialog>,
    );

    const dialog = document.body.querySelector('dialog');
    expect(dialog?.className).toContain('max-h-[calc(100dvh-2rem)]');
    expect(dialog?.className).toContain('overflow-y-auto');
  });

  it('gọi onRequestClose khi bấm Escape ngay cả khi lớp nền gọi preventDefault ở capture phase', () => {
    const onRequestClose = vi.fn();
    const blockCapture = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
      }
    };
    document.addEventListener('keydown', blockCapture, { capture: true });
    try {
      render(
        <Dialog open={true} onRequestClose={onRequestClose} labelledBy="dlg-title">
          <h2 id="dlg-title">Esc Title</h2>
          <button type="button">Cancel</button>
        </Dialog>,
      );

      fireEvent.keyDown(screen.getByRole('button', { name: 'Cancel' }), { key: 'Escape' });
      expect(onRequestClose).toHaveBeenCalledTimes(1);
    } finally {
      document.removeEventListener('keydown', blockCapture, { capture: true });
    }
  });
});
