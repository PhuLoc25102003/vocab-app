import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { getT } from '@/lib/i18n/server';
import { QuizRoomScreen } from './quiz-room-screen';

type QuizPageProps = PageProps<'/quiz/[code]'>;

/** Không lập chỉ mục: link chứa mã phòng. */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getT('quiz');
  const title = t('room.metaTitle');
  const description = t('room.metaDescription');
  return { title, description, openGraph: { title, description }, robots: { index: false } };
}

async function QuizContent({ params }: QuizPageProps) {
  const { code } = await params;
  return <QuizRoomScreen code={code} />;
}

/** Học sinh mở link hoặc quét QR, kể cả khi chưa có tài khoản. */
export default function QuizRoomPage(props: QuizPageProps) {
  return (
    <Suspense fallback={<Skeleton className="mx-auto h-72 w-full max-w-lg rounded-xl" />}>
      <QuizContent {...props} />
    </Suspense>
  );
}
