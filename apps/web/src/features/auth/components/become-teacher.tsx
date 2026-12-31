'use client';

import { GraduationCap } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ConfirmDialog } from '@/components/common/confirm-dialog';
import { Button } from '@/components/ui/button';
import { formErrorMessage } from '@/lib/form-errors';
import { useBecomeTeacher } from '../hooks/use-become-teacher';
import { useAuthStore } from '../store';

/**
 * Nút bật tài khoản giáo viên kèm hộp xác nhận. Chỉ hiện cho học sinh.
 * `autoOpen` mở sẵn hộp, dùng cho link "Dành cho giáo viên" (`/classes?teacher=1`).
 */
export function BecomeTeacherButton({
  autoOpen = false,
  className,
}: {
  autoOpen?: boolean;
  className?: string;
}) {
  const { t } = useTranslation('account');
  const role = useAuthStore((state) => state.user?.role);
  const [open, setOpen] = useState(autoOpen);
  const router = useRouter();
  // Tổng quan của giáo viên có sẵn ba bước bắt đầu: tạo lớp, gửi mã lớp, giao bài.
  const become = useBecomeTeacher({ onDone: () => router.push('/dashboard') });

  if (role !== 'STUDENT') return null;
  return (
    <>
      <Button className={className} onClick={() => setOpen(true)}>
        <GraduationCap aria-hidden className="size-4" />
        {t('becomeTeacher.button')}
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={(next) => {
          if (!next) become.reset();
          setOpen(next);
        }}
        tone="primary"
        title={t('becomeTeacher.confirmTitle')}
        description={t('becomeTeacher.confirmDescription')}
        confirmLabel={t('becomeTeacher.confirm')}
        pending={become.isPending}
        error={become.error ? formErrorMessage(become.error) : null}
        onConfirm={() => become.mutate(undefined, { onSuccess: () => setOpen(false) })}
      />
    </>
  );
}

/**
 * Khung mời thầy cô bật tài khoản giáo viên, đặt đầu trang Lớp học của học sinh.
 * Mở sẵn hộp xác nhận khi URL có `?teacher=1` hoặc `autoOpen`.
 */
export function BecomeTeacherCard({ autoOpen = false }: { autoOpen?: boolean }) {
  const { t } = useTranslation('account');
  const fromLink = useSearchParams().get('teacher') === '1';
  const role = useAuthStore((state) => state.user?.role);
  if (role !== 'STUDENT') return null;
  return (
    <section
      aria-labelledby="become-teacher-heading"
      className="glass-surface flex flex-col gap-3 rounded-xl border border-border p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
    >
      <div className="flex min-w-0 flex-col gap-1">
        <h2 id="become-teacher-heading" className="text-h3 font-semibold text-text">
          {t('becomeTeacher.cardTitle')}
        </h2>
        <p className="text-small text-text-muted">{t('becomeTeacher.cardDescription')}</p>
      </div>
      <BecomeTeacherButton
        autoOpen={autoOpen || fromLink}
        className="shrink-0 self-start sm:self-center"
      />
    </section>
  );
}
