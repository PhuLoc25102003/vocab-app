'use client';

import { useSyncExternalStore } from 'react';

const QUERY = '(prefers-reduced-motion: no-preference) and (pointer: fine) and (min-width: 768px)';

function subscribe(onChange: () => void) {
  if (typeof window.matchMedia !== 'function') return () => undefined;
  const media = window.matchMedia(QUERY);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}

const getSnapshot = () =>
  typeof window.matchMedia === 'function' && window.matchMedia(QUERY).matches;

/**
 * Bật hành trình cuộn khi người dùng không yêu cầu giảm chuyển động. Server và lần render đầu
 * trả `false` nên trang luôn có bản tĩnh đủ nội dung trước khi hiệu ứng nạp.
 */
export function useScrollMotion() {
  return useSyncExternalStore(subscribe, getSnapshot, () => false);
}
