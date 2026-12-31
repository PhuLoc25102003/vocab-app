import type { Metadata } from 'next';
import { Suspense } from 'react';
import { MyQuizResults, MyQuizResultsLoading } from '@/features/quiz/components/my-quiz-results';
import { getT } from '@/lib/i18n/server';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT('quiz');
  return { title: t('mine.title') };
}

export default function QuizResultsPage() {
  return (
    <Suspense fallback={<MyQuizResultsLoading />}>
      <MyQuizResults />
    </Suspense>
  );
}
