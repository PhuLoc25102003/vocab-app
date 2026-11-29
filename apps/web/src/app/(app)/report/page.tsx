import type { Metadata } from 'next';
import { BackLink } from '@/components/common/back-link';
import { PageHeader } from '@/components/common/page-header';
import { WeeklyReportScreen } from '@/features/stats/components/weekly-report';
import { getT } from '@/lib/i18n/server';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT('common');
  return { title: t('pages.weeklyReport') };
}

export default async function WeeklyReportPage() {
  const t = await getT('common');
  return (
    <>
      <BackLink href="/dashboard" label={t('pages.backToDashboard')} />
      <PageHeader title={t('pages.weeklyReport')} />
      <WeeklyReportScreen />
    </>
  );
}
