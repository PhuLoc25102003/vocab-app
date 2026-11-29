'use client';

import { useEffect } from 'react';
import { isKeyboardOpen, watchKeyboard } from './use-typing-focus';

export { isKeyboardOpen };

/** Gắn `data-keyboard="open"` lên `<html>` khi bàn phím máy đang hiện, gỡ khi bàn phím tắt. */
export function useKeyboardOpen(): void {
  useEffect(() => {
    const root = document.documentElement;
    const stop = watchKeyboard((open) => {
      if (open) root.dataset.keyboard = 'open';
      else delete root.dataset.keyboard;
    });
    return () => {
      stop();
      delete root.dataset.keyboard;
    };
  }, []);
}

/** Đặt một lần trong layout để CSS ẩn được thanh điều hướng dưới đáy khi bàn phím mở. */
export function KeyboardWatcher(): null {
  useKeyboardOpen();
  return null;
}
