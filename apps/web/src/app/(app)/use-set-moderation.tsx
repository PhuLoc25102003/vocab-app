'use client';

import { Eye, EyeOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAdminHideSet } from '@/features/admin/hooks/use-admin-hide-set';
import { useAuthStore } from '@/features/auth/store';
import type { SetMenuItem } from '@/features/sets/components/set-menu';

interface ModeratedSet {
  id: string;
  ownerId: string;
  hiddenAt?: Date | string | null;
}

/**
 * Người xem có phải chủ bộ không, và mục Ẩn hoặc Bỏ ẩn cho ADMIN xem bộ của người khác.
 * ADMIN không sửa hay xoá bộ của người khác trên giao diện: ẩn là cách kiểm duyệt hoàn tác được.
 */
export function useSetModeration(set: ModeratedSet) {
  const { t } = useTranslation('admin');
  const user = useAuthStore((state) => state.user);
  const owner = user?.id === set.ownerId;
  const admin = useAdminHideSet(set.id);
  if (user?.role !== 'ADMIN' || owner) {
    return { owner, extraItems: undefined, extraDialogs: null };
  }
  const item: SetMenuItem = set.hiddenAt
    ? {
        key: 'unhide',
        label: t('hide.unhide'),
        icon: Eye,
        group: 'danger',
        disabled: admin.isPending,
        onSelect: admin.unhide,
      }
    : {
        key: 'hide',
        label: t('hide.hide'),
        icon: EyeOff,
        group: 'danger',
        danger: true,
        // Đợi menu đóng rồi mới mở hộp thoại nhập lý do.
        onSelect: () => setTimeout(admin.openHideDialog),
      };
  return { owner, extraItems: [item], extraDialogs: admin.hideDialog };
}
