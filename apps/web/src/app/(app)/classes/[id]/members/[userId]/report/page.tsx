import type { Metadata } from 'next';
import { Suspense } from 'react';
import { EmptyState } from '@/components/common/empty-state';
import { Can } from '@/features/auth/components/can';
import { StudentReportView } from '@/features/classes/components/student-report';
import { ClassesLoading } from '@/features/classes/components/teacher-classes';
import { getT } from '@/lib/i18n/server';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT('common');
  return { title: t('pages.studentReport') };
}

export default async function StudentReportPage({
  params,
}: PageProps<'/classes/[id]/members/[userId]/report'>) {
  const t = await getT('common');
  const { id, userId } = await params;
  return (
    <Can
      action="manage-classes"
      fallback={
        <EmptyState title={t('pages.teacherOnly')} description={t('pages.teacherOnlyStudent')} />
      }
    >
      <Suspense fallback={<ClassesLoading />}>
        <StudentReportView classId={id} userId={userId} />
      </Suspense>
    </Can>
  );
}
