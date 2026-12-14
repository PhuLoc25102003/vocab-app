'use client';

import { useEffect } from 'react';
import { hasSessionMarker } from '@/lib/session-marker';
import { refreshSession } from './session';
import { useAuthStore } from './store';

/**
 * Tên tài khoản cho trang công khai, nơi không có `AuthGate`. Khách không có cookie đánh dấu phiên
 * thì không gọi API; phiên hỏng thì trả `null` và trang vẫn dùng được như khách.
 */
export function useAccountName(): string | null {
  const status = useAuthStore((state) => state.status);
  const name = useAuthStore((state) => state.user?.displayName ?? null);
  useEffect(() => {
    if (status === 'loading' && hasSessionMarker()) void refreshSession();
  }, [status]);
  return name;
}
