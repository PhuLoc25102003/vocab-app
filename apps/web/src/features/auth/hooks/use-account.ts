import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Account } from '@vocab/shared';
import { changeGrade, getAccount } from '../api';

export const ACCOUNT_KEY = ['account'] as const;

export function useAccount({ enabled = true }: { enabled?: boolean } = {}) {
  return useQuery({ queryKey: ACCOUNT_KEY, queryFn: getAccount, enabled });
}

/** Lưu lớp đang học, cập nhật luôn dữ liệu tài khoản đã tải. */
export function useChangeGrade() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: changeGrade,
    onSuccess: (_, grade) => {
      queryClient.setQueryData<Account>(ACCOUNT_KEY, (current) =>
        current ? { ...current, grade } : current,
      );
    },
  });
}
