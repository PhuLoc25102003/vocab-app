'use client';

import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { EmptyState } from '@/components/common/empty-state';
import { Button } from '@/components/ui/button';

/** Học sinh mở nhầm link quản lý lớp: nói rõ lý do và đưa về trang Lớp học của mình. */
export function TeacherOnly({ description }: { description: string }) {
  const { t } = useTranslation('common');
  return (
    <EmptyState
      headingTag="h1"
      title={t('pages.teacherOnly')}
      description={description}
      action={
        <Button asChild>
          <Link href="/classes">{t('pages.goToClasses')}</Link>
        </Button>
      }
    />
  );
}
