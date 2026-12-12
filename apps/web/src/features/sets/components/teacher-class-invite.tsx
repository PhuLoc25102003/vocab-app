'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { GraduationCap, X } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { formErrorMessage } from '@/lib/form-errors';
import { getSetTeacherInvite, requestToJoinTeacher } from '../api';
import { setKeys } from '../query-keys';

const dismissKey = (setId: string) => `teacher-invite-dismissed:${setId}`;

function wasDismissed(setId: string) {
  try {
    return window.localStorage.getItem(dismissKey(setId)) === '1';
  } catch {
    return false;
  }
}

/**
 * Học sinh học bộ từ của một giáo viên có lớp thì xin vào lớp được ngay tại đây, không cần biết mã.
 * Giáo viên duyệt và chọn lớp. Ẩn rồi thì không hiện lại cho bộ từ này trên thiết bị.
 */
export function TeacherClassInvite({ setId }: { setId: string }) {
  const { t } = useTranslation('sets');
  const queryClient = useQueryClient();
  const [hidden, setHidden] = useState(() => wasDismissed(setId));
  const invite = useQuery({
    queryKey: setKeys.teacherInvite(setId),
    queryFn: () => getSetTeacherInvite(setId),
    enabled: !hidden,
  });

  const ask = useMutation({
    mutationFn: requestToJoinTeacher,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: setKeys.teacherInvite(setId) }),
    onError: (error) => toast.error(formErrorMessage(error)),
  });

  if (hidden || !invite.data) return null;
  const { teacherId, teacherName, requestStatus } = invite.data;
  return (
    <aside className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-primary-soft p-3">
      <GraduationCap aria-hidden className="size-5 shrink-0 text-primary" />
      <p role="status" className="min-w-0 flex-1 basis-40 text-small text-text">
        {t(requestStatus ? `invite.${requestStatus}` : 'invite.text', { teacherName })}
      </p>
      {requestStatus ? null : (
        <Button
          className="order-last w-full shrink-0 sm:order-none sm:w-auto"
          disabled={ask.isPending}
          onClick={() => ask.mutate(teacherId)}
        >
          {t('invite.join')}
        </Button>
      )}
      <Button
        variant="ghost"
        size="icon"
        className="shrink-0"
        aria-label={t('invite.dismiss')}
        onClick={() => {
          try {
            window.localStorage.setItem(dismissKey(setId), '1');
          } catch {
            // Không lưu được thì chỉ ẩn trong lần xem này.
          }
          setHidden(true);
        }}
      >
        <X aria-hidden className="size-4" />
      </Button>
    </aside>
  );
}
