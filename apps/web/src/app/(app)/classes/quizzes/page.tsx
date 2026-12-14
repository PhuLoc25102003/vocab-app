import type { Metadata } from 'next';
import { Suspense } from 'react';
import { EmptyState } from '@/components/common/empty-state';
import { Can } from '@/features/auth/components/can';
import { QuizList, QuizzesLoading } from '@/features/quiz/components/quiz-list';
import { getT } from '@/lib/i18n/server';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT('quiz');
  return { title: t('list.title') };
}

export default async function QuizzesPage() {
  const t = await getT('common');
  return (
    <Can
      action="manage-classes"
      fallback={
        <EmptyState title={t('pages.teacherOnly')} description={t('pages.teacherOnlyClass')} />
      }
    >
      <Suspense fallback={<QuizzesLoading />}>
        <QuizList />
      </Suspense>
    </Can>
  );
}
