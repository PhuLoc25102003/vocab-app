import type { Metadata } from 'next';
import { Suspense } from 'react';
import { EmptyState } from '@/components/common/empty-state';
import { Can } from '@/features/auth/components/can';
import { ClassReportView } from '@/features/classes/components/class-report';
import { ClassesLoading } from '@/features/classes/components/teacher-classes';
import { getT } from '@/lib/i18n/server';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT('common');
  return { title: t('pages.classReport') };
}

export default async function ClassReportPage({ params }: PageProps<'/classes/[id]/report'>) {
  const t = await getT('common');
  const { id } = await params;
  return (
    <Can
      action="manage-classes"
      fallback={
        <EmptyState title={t('pages.teacherOnly')} description={t('pages.teacherOnlyStudent')} />
      }
    >
      <Suspense fallback={<ClassesLoading />}>
        <ClassReportView classId={id} />
      </Suspense>
    </Can>
  );
}
