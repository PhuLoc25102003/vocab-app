'use client';

import type { Role } from '@vocab/shared';
import { createContext, useContext, type ReactNode } from 'react';

const ViewerRoleContext = createContext<Role | null>(null);

/** Vai trò của người đang đăng nhập cho các tính năng không được đọc thẳng kho đăng nhập. */
export function ViewerRoleProvider({ role, children }: { role: Role | null; children: ReactNode }) {
  return <ViewerRoleContext.Provider value={role}>{children}</ViewerRoleContext.Provider>;
}

/** `null` khi chưa biết vai trò, ví dụ khách hoặc trong test không bọc provider. */
export function useViewerRole(): Role | null {
  return useContext(ViewerRoleContext);
}
