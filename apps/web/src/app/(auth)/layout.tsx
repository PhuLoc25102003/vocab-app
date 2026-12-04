import type { ReactNode } from 'react';
import { AuthShowcase } from '@/features/auth/components/auth-showcase';
import { MarketingShell } from '@/features/marketing/components/marketing-shell';

/**
 * Cùng sân khấu tối và header với landing để đi từ trang giới thiệu sang đăng nhập liền mạch.
 * `PageHeader` của từng trang nằm trong khung form nên bỏ khung kính riêng của nó, tránh hộp lồng hộp.
 */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <MarketingShell night bare>
      <main className="landing-grid flex flex-1">
        <div className="mx-auto grid w-full max-w-[1120px] items-center gap-12 px-4 py-10 md:px-6 lg:grid-cols-[1fr_460px] lg:gap-16 lg:px-8 lg:py-16">
          <AuthShowcase />
          <div className="landing-card flex w-full max-w-[460px] flex-col gap-6 justify-self-center rounded-sheet p-6 sm:p-8 [&>header:first-child]:min-h-0 [&>header:first-child]:rounded-none [&>header:first-child]:border-0 [&>header:first-child]:bg-transparent [&>header:first-child]:p-0 [&>header:first-child]:shadow-none">
            {children}
          </div>
        </div>
      </main>
    </MarketingShell>
  );
}
