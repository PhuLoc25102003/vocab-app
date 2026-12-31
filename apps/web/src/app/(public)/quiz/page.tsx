import type { Metadata } from 'next';
import { QuizCodeForm } from '@/features/quiz/components/quiz-code-form';
import { getT } from '@/lib/i18n/server';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT('quiz');
  return { title: t('code.title'), description: t('code.description') };
}

/** Nhập mã để vào phòng kiểm tra nhanh, không cần đăng nhập. */
export default function QuizCodePage() {
  return <QuizCodeForm />;
}
