import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { InviteLanding } from '@/features/classes/components/invite-landing';
import { getT } from '@/lib/i18n/server';

type JoinPageProps = PageProps<'/join/[code]'>;

/** Không lập chỉ mục: link chứa mã lớp. */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getT('classes');
  const title = t('landing.metaTitle');
  const description = t('landing.metaDescription');
  return { title, description, openGraph: { title, description }, robots: { index: false } };
}

async function JoinContent({ params }: JoinPageProps) {
  const { code } = await params;
  return <InviteLanding code={code} />;
}

/** Khách mở link mời. Người đã đăng nhập được `proxy.ts` đưa thẳng vào trang Lớp học. */
export default function JoinPage(props: JoinPageProps) {
  return (
    <Suspense fallback={<Skeleton className="mx-auto h-64 w-full max-w-lg rounded-xl" />}>
      <JoinContent {...props} />
    </Suspense>
  );
}
