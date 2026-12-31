'use client';

import type { ReactNode } from 'react';
import { ViewerRoleProvider } from '@/components/common/viewer-role';
import { useAuthStore } from '@/features/auth/store';

/** Đưa vai trò từ kho đăng nhập xuống các tính năng, ví dụ ẩn lựa chọn công khai với học sinh. */
export function ViewerRoleBridge({ children }: { children: ReactNode }) {
  const role = useAuthStore((state) => state.user?.role ?? null);
  return <ViewerRoleProvider role={role}>{children}</ViewerRoleProvider>;
}
