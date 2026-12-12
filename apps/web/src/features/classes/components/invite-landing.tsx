'use client';

import { useQuery } from '@tanstack/react-query';
import { joinPath } from '@vocab/shared';
import { GraduationCap } from 'lucide-react';
import type { Route } from 'next';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { EmptyState } from '@/components/common/empty-state';
import { ErrorState } from '@/components/common/error-state';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { HttpError } from '@/lib/http';
import { hasSessionMarker } from '@/lib/session-marker';
import { classKeys, getClassInvite } from '../api';

/**
 * Khách mở link mời giáo viên gửi. Có tài khoản xong thì quay lại link này và `proxy.ts` đưa vào
 * trang Lớp học với mã điền sẵn, học sinh không phải gõ mã.
 */
export function InviteLanding({ code }: { code: string }) {
  const { t } = useTranslation('classes');
  const router = useRouter();
  // Vừa tạo tài khoản xong, router có thể hiện lại trang này từ bộ nhớ mà không qua `proxy.ts`.
  useEffect(() => {
    if (hasSessionMarker()) router.replace(`/classes?join=${encodeURIComponent(code)}` as Route);
  }, [code, router]);
  const invite = useQuery({
    queryKey: classKeys.invite(code),
    queryFn: () => getClassInvite(code),
    retry: (count, error) => !(error instanceof HttpError) && count < 2,
  });
  const next = `?next=${encodeURIComponent(joinPath(code))}`;

  if (invite.isPending) {
    return (
      <div role="status" aria-label={t('landing.loading')} className="mx-auto w-full max-w-lg">
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }
  if (invite.isError) {
    const missing = invite.error instanceof HttpError && [400, 404].includes(invite.error.status);
    return missing ? (
      <EmptyState
        title={t('landing.missingTitle')}
        description={t('landing.missingHint')}
        action={
          <Button asChild>
            <Link href="/public/explore">{t('landing.explore')}</Link>
          </Button>
        }
      />
    ) : (
      <ErrorState
        title={t('landing.failed')}
        description={t('checkNetwork')}
        onRetry={() => void invite.refetch()}
      />
    );
  }
  return (
    <section
      aria-labelledby="invite-title"
      className="glass-surface mx-auto flex w-full max-w-lg flex-col gap-5 rounded-xl border border-border p-6 sm:p-8"
    >
      <span className="flex size-12 items-center justify-center rounded-full bg-primary-soft text-primary">
        <GraduationCap aria-hidden className="size-6" />
      </span>
      <div className="flex flex-col gap-2">
        <h1 id="invite-title" className="text-h1 wrap-anywhere">
          {t('landing.title', { name: invite.data.className })}
        </h1>
        <p className="text-text-muted">
          {t('landing.description', { teacher: invite.data.teacherName })}
        </p>
      </div>
      <div className="flex flex-col gap-2">
        <Button asChild>
          <Link href={`/register${next}` as Route}>{t('landing.register')}</Link>
        </Button>
        <Button asChild variant="secondary">
          <Link href={`/login${next}` as Route}>{t('landing.login')}</Link>
        </Button>
      </div>
    </section>
  );
}
