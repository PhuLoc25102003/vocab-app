import type { Metadata } from 'next';
import { MyQuizResultDetail } from '@/features/quiz/components/my-quiz-results';
import { getT } from '@/lib/i18n/server';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT('quiz');
  return { title: t('mine.title') };
}

export default async function QuizResultPage({ params }: PageProps<'/classes/quiz-results/[id]'>) {
  const { id } = await params;
  return <MyQuizResultDetail id={id} />;
}
