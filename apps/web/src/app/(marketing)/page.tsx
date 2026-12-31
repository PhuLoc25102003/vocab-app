import type { Metadata } from 'next';
import { LandingPage } from '@/features/marketing/components/landing-page';

/** Chỉ trang chủ khai báo canonical, để trang khác không bị coi là bản sao của trang chủ. */
export const metadata: Metadata = { alternates: { canonical: '/' } };

export default function HomePage() {
  return <LandingPage />;
}
