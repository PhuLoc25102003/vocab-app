'use client';

import { useEffect, useState } from 'react';

const NON_TEXT_INPUTS = new Set([
  'button',
  'checkbox',
  'radio',
  'range',
  'submit',
  'reset',
  'file',
]);

/** Phần tử đang focus có làm bàn phím máy của điện thoại hiện lên không. */
export function opensDeviceKeyboard(element: Element | null): boolean {
  if (
    !(element instanceof HTMLElement) ||
    (element.inputMode || element.getAttribute('inputmode')) === 'none'
  ) {
    return false;
  }
  if (element instanceof HTMLTextAreaElement) return !element.readOnly;
  if (element instanceof HTMLInputElement) {
    return !element.readOnly && !NON_TEXT_INPUTS.has(element.type);
  }
  return element.isContentEditable === true;
}

const isTouch = () => window.matchMedia?.('(pointer: coarse)').matches ?? false;

/** Viewport thấp hơn mức cao nhất từng thấy quá ngưỡng này thì coi như bàn phím máy đang mở. */
const KEYBOARD_MIN_HEIGHT = 150;

export function isKeyboardOpen(fullHeight: number, height: number): boolean {
  return fullHeight - height > KEYBOARD_MIN_HEIGHT;
}

/**
 * Theo dõi bàn phím máy: `true` khi đang gõ vào ô có bàn phím và bàn phím thật sự đang hiện.
 * Chỉ focus thôi chưa đủ: tắt bàn phím (nút back, "Xong") thì ô vẫn giữ focus, nên đo thêm
 * chiều cao `visualViewport` để hiện lại thanh điều hướng, số câu ngay khi bàn phím tắt.
 */
export function watchKeyboard(onChange: (open: boolean) => void): () => void {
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
    onChange(typing && (!viewport || isKeyboardOpen(fullHeight, height)));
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
  };
}

/** Trên màn cảm ứng, bàn phím máy đang mở, để thu gọn bố cục cho câu hỏi không bị che. */
export function useTypingFocus(): boolean {
  const [typing, setTyping] = useState(false);
  useEffect(() => watchKeyboard((open) => setTyping(isTouch() && open)), []);
  return typing;
}

/**
 * Cuộn `element` lên đầu vùng nhìn thấy sau khi bàn phím máy mở xong
 * (đợi `visualViewport` đổi cỡ, quá 600 ms thì cuộn luôn).
 */
export function revealAboveKeyboard(element: HTMLElement | null) {
  if (!element || !isTouch()) return;
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const viewport = window.visualViewport;
  let done = false;
  const reveal = () => {
    if (done) return;
    done = true;
    viewport?.removeEventListener('resize', reveal);
    element.scrollIntoView({ block: 'start', behavior: reduced ? 'auto' : 'smooth' });
  };
  viewport?.addEventListener('resize', reveal);
  setTimeout(reveal, 600);
}
