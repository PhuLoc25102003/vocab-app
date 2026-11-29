'use client';

import { useEffect } from 'react';
import { opensDeviceKeyboard } from './use-typing-focus';

/** Viewport thấp hơn mức cao nhất từng thấy quá ngưỡng này thì coi như bàn phím máy đang mở. */
const KEYBOARD_MIN_HEIGHT = 150;

export function isKeyboardOpen(fullHeight: number, height: number): boolean {
  return fullHeight - height > KEYBOARD_MIN_HEIGHT;
}

/**
 * Gắn `data-keyboard="open"` lên `<html>` khi bàn phím máy đang hiện. Chỉ focus thôi chưa đủ:
 * tắt bàn phím (nút back, "Xong") thì ô vẫn giữ focus, nên đo thêm chiều cao `visualViewport`.
 */
export function useKeyboardOpen(): void {
  useEffect(() => {
    const root = document.documentElement;
    const viewport = window.visualViewport;
    let fullHeight = viewport?.height ?? window.innerHeight;
    let width = viewport?.width ?? window.innerWidth;

    const update = () => {
      const height = viewport?.height ?? window.innerHeight;
      const currentWidth = viewport?.width ?? window.innerWidth;
      // Xoay màn hình thì đo lại mức cao nhất.
      if (currentWidth !== width) {
        width = currentWidth;
        fullHeight = height;
      }
      fullHeight = Math.max(fullHeight, height);
      const typing = opensDeviceKeyboard(document.activeElement);
      const open = typing && (!viewport || isKeyboardOpen(fullHeight, height));
      if (open) root.dataset.keyboard = 'open';
      else delete root.dataset.keyboard;
    };
    // `focusout` chạy trước khi focus sang phần tử mới, nên đợi một nhịp rồi mới đọc lại.
    const onFocusOut = () => setTimeout(update, 0);

    update();
    document.addEventListener('focusin', update);
    document.addEventListener('focusout', onFocusOut);
    viewport?.addEventListener('resize', update);
    window.addEventListener('resize', update);
    return () => {
      document.removeEventListener('focusin', update);
      document.removeEventListener('focusout', onFocusOut);
      viewport?.removeEventListener('resize', update);
      window.removeEventListener('resize', update);
      delete root.dataset.keyboard;
    };
  }, []);
}

/** Đặt một lần trong layout để CSS ẩn được thanh điều hướng dưới đáy khi bàn phím mở. */
export function KeyboardWatcher(): null {
  useKeyboardOpen();
  return null;
}
