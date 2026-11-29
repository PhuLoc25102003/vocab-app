import { render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { KeyboardWatcher, isKeyboardOpen } from './use-keyboard-open';

class FakeViewport extends EventTarget {
  width = 360;
  height = 700;
  resize(height: number) {
    this.height = height;
    this.dispatchEvent(new Event('resize'));
  }
}

describe('isKeyboardOpen', () => {
  it('viewport thấp hẳn đi mới tính là bàn phím mở', () => {
    expect(isKeyboardOpen(700, 400)).toBe(true);
    expect(isKeyboardOpen(700, 640)).toBe(false);
  });
});

describe('KeyboardWatcher', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('ẩn khi bàn phím mở, hiện lại khi tắt bàn phím dù ô vẫn focus', () => {
    const viewport = new FakeViewport();
    Object.defineProperty(window, 'visualViewport', { value: viewport, configurable: true });
    render(<KeyboardWatcher />);
    const field = document.createElement('input');
    document.body.append(field);

    field.focus();
    viewport.resize(400);
    expect(document.documentElement.dataset.keyboard).toBe('open');

    viewport.resize(700);
    expect(document.documentElement).not.toHaveAttribute('data-keyboard');
    expect(document.activeElement).toBe(field);
  });
});
