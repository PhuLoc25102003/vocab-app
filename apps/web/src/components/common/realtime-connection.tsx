'use client';

import { useEffect } from 'react';
import { startRealtime } from '@/lib/realtime';

/** Đặt trong phần đã đăng nhập: giữ kết nối realtime (online, thông báo mới) khi đang mở web. */
export function RealtimeConnection(): null {
  useEffect(() => startRealtime(), []);
  return null;
}
