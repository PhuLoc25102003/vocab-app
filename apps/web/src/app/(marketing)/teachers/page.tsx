import type { Metadata } from 'next';
import { TeachersPage } from '@/features/marketing/components/teachers-page';
import { getT } from '@/lib/i18n/server';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT('marketing');
  const title = t('teachers.metaTitle');
  const description = t('teachers.description');
  return {
    title,
    description,
    alternates: { canonical: '/teachers' },
    openGraph: { title, description, url: '/teachers' },
  };
}

export default function TeachersRoute() {
  return <TeachersPage />;
}
