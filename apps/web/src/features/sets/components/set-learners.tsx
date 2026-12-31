'use client';

import { useQuery } from '@tanstack/react-query';
import { Users } from 'lucide-react';
import type { Route } from 'next';
import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { getSetLearners } from '../api';
import { setKeys } from '../query-keys';

/**
 * Chủ bộ từ chia sẻ thấy bao nhiêu người đã học, không có tên. Người chưa ở lớp nào của chủ bộ từ
 * là lý do để tạo lớp: học sinh chưa là giáo viên thì nút dẫn tới bật tài khoản giáo viên.
 */
export function SetLearners({ setId, isTeacher }: { setId: string; isTeacher: boolean }) {
  const { t } = useTranslation('sets');
  const learners = useQuery({
    queryKey: setKeys.learners(setId),
    queryFn: () => getSetLearners(setId),
  });

  let body;
  if (learners.isPending) {
    body = (
      <div role="status" aria-label={t('learners.loading')} className="flex flex-col gap-2">
        <Skeleton className="h-5 w-48" />
        <Skeleton className="h-4 w-64" />
      </div>
    );
  } else if (learners.isError) {
    body = (
      <div className="flex flex-wrap items-center gap-3">
        <p className="text-small text-text-muted">{t('learners.failed')}</p>
        <Button variant="secondary" onClick={() => void learners.refetch()}>
          {t('learners.retry')}
        </Button>
      </div>
    );
  } else if (learners.data.learners30d === 0) {
    body = <p className="text-small text-text-muted">{t('learners.none')}</p>;
  } else {
    const { learners30d, active7d, notInMyClasses } = learners.data;
    body = (
      <>
        <p className="text-body font-semibold text-text">
          {t('learners.summary', { count: learners30d })}
        </p>
        <p className="text-small text-text-muted">{t('learners.active', { count: active7d })}</p>
        <p className="text-small text-text">
          {notInMyClasses > 0
            ? t('learners.outside', { count: notInMyClasses })
            : t('learners.allInClass')}
        </p>
        {notInMyClasses > 0 ? (
          <Button asChild className="self-start">
            <Link href={(isTeacher ? '/classes' : '/classes?teacher=1') as Route}>
              {isTeacher ? t('learners.toClasses') : t('learners.becomeTeacher')}
            </Link>
          </Button>
        ) : null}
      </>
    );
  }

  return (
    <section
      aria-labelledby={`learners-${setId}`}
      className="glass-surface flex flex-col gap-2 rounded-xl border border-border p-4"
    >
      <h2
        id={`learners-${setId}`}
        className="flex items-center gap-2 text-small font-semibold text-text-muted"
      >
        <Users aria-hidden className="size-4" />
        {t('learners.title')}
      </h2>
      {body}
    </section>
  );
}
