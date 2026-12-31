'use client';

import type { StudyMode } from '@vocab/shared';
import type { Route } from 'next';
import Link from 'next/link';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { createGuestBackend } from '../guest-backend';
import { StudyShell } from './study-shell';
import { useTranslation } from 'react-i18next';

export function GuestStudy({ setId, mode }: { setId: string; mode: StudyMode }) {
  const { t } = useTranslation('study');
  const [backend] = useState(createGuestBackend);
  // Có tài khoản thì về trang bộ từ để thấy lộ trình và mọi cách học, không học lại từ đầu.
  const authHref = (page: string) =>
    `${page}?next=${encodeURIComponent(`/sets/${setId}?from=explore`)}` as Route;

  return (
    <StudyShell
      backend={backend}
      setId={setId}
      mode={mode}
      exitHref={`/public/sets/${setId}` as Route}
      exitLabel={t('result.return')}
      resultNote={
        <div className="flex flex-col gap-3 rounded-lg bg-primary-soft p-4">
          <p>{t('guest.note')}</p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <Button asChild>
              <Link href={authHref('/register')}>{t('guest.register')}</Link>
            </Button>
            <Link
              href={authHref('/login')}
              className="inline-flex min-h-11 items-center font-medium text-primary underline underline-offset-4"
            >
              {t('guest.login')}
            </Link>
          </div>
        </div>
      }
    />
  );
}
