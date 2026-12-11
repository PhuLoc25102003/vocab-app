'use client';

import { useQuery } from '@tanstack/react-query';
import { GraduationCap, X } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { getSetTeacherInvite } from '../api';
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
 * Người học bộ từ của một giáo viên có lớp thấy lời mời xin mã lớp. Không hiện mã lớp để người lạ
 * không tự vào lớp được. Ẩn rồi thì không hiện lại cho bộ từ này trên thiết bị.
 */
export function TeacherClassInvite({ setId }: { setId: string }) {
  const { t } = useTranslation('sets');
  const [hidden, setHidden] = useState(() => wasDismissed(setId));
  const invite = useQuery({
    queryKey: setKeys.teacherInvite(setId),
    queryFn: () => getSetTeacherInvite(setId),
    enabled: !hidden,
  });

  if (hidden || !invite.data) return null;
  return (
    <aside className="flex items-start gap-3 rounded-xl border border-border bg-primary-soft p-3 sm:items-center">
      <GraduationCap aria-hidden className="mt-0.5 size-5 shrink-0 text-primary sm:mt-0" />
      <p className="min-w-0 flex-1 text-small text-text">
        {t('invite.text', { teacherName: invite.data.teacherName })}
      </p>
      <Button asChild variant="secondary" className="shrink-0">
        <Link href="/classes">{t('invite.join')}</Link>
      </Button>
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
