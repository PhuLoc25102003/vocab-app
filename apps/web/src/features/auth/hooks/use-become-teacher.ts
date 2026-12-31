import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { becomeTeacher } from '../api';
import { useAuthStore } from '../store';
import { ACCOUNT_KEY } from './use-account';

/**
 * Bật tài khoản giáo viên rồi cập nhật người dùng trong store để giao diện đổi ngay. `onDone` đặt ở
 * đây vì đổi vai trò là nút tự gỡ khỏi trang, callback truyền vào `mutate` sẽ không chạy.
 */
export function useBecomeTeacher({ onDone }: { onDone?: () => void } = {}) {
  const { t } = useTranslation('account');
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: becomeTeacher,
    onSuccess: async (user) => {
      useAuthStore.setState((state) => ({ user: state.user ? { ...state.user, ...user } : user }));
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ACCOUNT_KEY }),
        queryClient.invalidateQueries({ queryKey: ['classes'] }),
      ]);
      toast.success(t('becomeTeacher.done'));
      onDone?.();
    },
  });
}
