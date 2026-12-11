'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { AdminUser, Role } from '@vocab/shared';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/common/confirm-dialog';
import { FormField } from '@/components/common/form-field';
import { formErrorMessage } from '@/lib/form-errors';
import { adminKeys, deleteUser, setUserRole } from '../api';

async function refreshAdmin(queryClient: ReturnType<typeof useQueryClient>) {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: adminKeys.users }),
    queryClient.invalidateQueries({ queryKey: adminKeys.classesOverview }),
    queryClient.invalidateQueries({ queryKey: adminKeys.stats }),
  ]);
}

/** Xác nhận trước khi đổi vai trò; `role` là vai trò mới, `null` thì hộp đóng. */
export function RoleChangeDialog({
  user,
  role,
  onClose,
}: {
  user: AdminUser;
  role: Role | null;
  onClose: () => void;
}) {
  const { t } = useTranslation('admin');
  const queryClient = useQueryClient();
  const change = useMutation({
    mutationFn: (next: Role) => setUserRole(user.id, next),
    onSuccess: async (updated) => {
      await refreshAdmin(queryClient);
      toast.success(t('roleChanged', { email: updated.email, role: t(`roles.${updated.role}`) }));
      onClose();
    },
  });

  // Mở lại hộp thì không còn lỗi của lần trước.
  const { reset } = change;
  useEffect(() => {
    if (role) reset();
  }, [role, reset]);

  const target = role ?? user.role;
  return (
    <ConfirmDialog
      open={role !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      tone={target === 'ADMIN' ? 'danger' : 'primary'}
      title={t('roleConfirm.title', { email: user.email })}
      description={
        <>
          {t('roleConfirm.description', {
            from: t(`roles.${user.role}`),
            to: t(`roles.${target}`),
          })}
          {target === 'ADMIN' ? (
            <span className="mt-2 block">{t('roleConfirm.adminWarning')}</span>
          ) : null}
        </>
      }
      confirmLabel={t('roleConfirm.submit', { role: t(`roles.${target}`) })}
      pending={change.isPending}
      error={change.error ? formErrorMessage(change.error) : null}
      onConfirm={() => {
        if (role) change.mutate(role);
      }}
    />
  );
}

/**
 * Xoá hẳn tài khoản: bắt gõ lại email để không xoá nhầm. Nơi dùng đổi `key` mỗi lần mở để ô nhập
 * và lỗi cũ được làm mới.
 */
export function DeleteUserDialog({
  user,
  open,
  onOpenChange,
}: {
  user: AdminUser;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useTranslation('admin');
  const queryClient = useQueryClient();
  const [typed, setTyped] = useState('');
  const [touched, setTouched] = useState(false);
  const remove = useMutation({
    mutationFn: () => deleteUser(user.id),
    onSuccess: async () => {
      await refreshAdmin(queryClient);
      toast.success(t('remove.done', { email: user.email }));
      onOpenChange(false);
    },
  });

  const matches = typed.trim().toLowerCase() === user.email.toLowerCase();
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title={t('remove.title', { email: user.email })}
      description={t('remove.description')}
      confirmLabel={t('remove.submit')}
      pending={remove.isPending}
      error={remove.error ? formErrorMessage(remove.error) : null}
      onConfirm={() => {
        setTouched(true);
        if (matches) remove.mutate();
      }}
    >
      <FormField
        label={t('remove.confirmLabel')}
        type="email"
        autoComplete="off"
        spellCheck={false}
        placeholder={user.email}
        value={typed}
        error={touched && !matches ? t('remove.mismatch') : undefined}
        onChange={(event) => setTyped(event.target.value)}
      />
    </ConfirmDialog>
  );
}
