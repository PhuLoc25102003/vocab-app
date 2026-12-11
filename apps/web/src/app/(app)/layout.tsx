import type { Metadata } from 'next';
import { Suspense, type ReactNode } from 'react';
import { AppNav, AppNavFallback } from '@/components/common/app-nav';
import { Logo } from '@/components/common/logo';
import { LanguageToggle } from '@/components/common/language-switcher';
import { ThemeToggle } from '@/components/common/theme-toggle';
import { AuthGate, AuthGateLoading } from '@/features/auth/components/auth-gate';
import { SignedIn } from '@/features/auth/components/signed-in';
import { RealtimeConnection } from '@/components/common/realtime-connection';
import { AccountMenu } from '@/features/auth/components/account-menu';
import { NotificationBell } from '@/features/notifications/components/notification-bell';
import { KeyboardWatcher } from '@/lib/use-keyboard-open';
import { getT } from '@/lib/i18n/server';
import { ViewerRoleBridge } from './viewer-role-bridge';

/** Trang sau đăng nhập là dữ liệu riêng của người dùng, không đưa lên kết quả tìm kiếm. */
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function AppLayout({ children }: { children: ReactNode }) {
  const t = await getT('common');
  return (
    <div className="flex flex-1 flex-col pb-[calc(5rem+env(safe-area-inset-bottom))] md:pb-0 print:pb-0">
      <a
        href="#main-content"
        className="print:hidden sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-2 focus:z-20 focus:rounded-md focus:bg-surface focus:px-4 focus:py-3"
      >
        {t('nav.skipToContent')}
      </a>
      <div className="sticky top-3 z-20 mx-auto w-full max-w-[1120px] px-2 sm:px-4 md:px-6 lg:px-8 print:hidden">
        <header className="glass-overlay flex min-h-14 w-full items-center gap-1.5 rounded-full border border-border px-2 sm:gap-3 sm:px-4 lg:gap-4 lg:px-5">
          <Logo href="/dashboard" compact />
          <div className="hidden shrink-0 md:flex">
            <Suspense fallback={<AppNavFallback />}>
              <AppNav />
            </Suspense>
          </div>
          <div className="ml-auto flex shrink-0 items-center sm:gap-1">
            <LanguageToggle />
            <ThemeToggle />
            <SignedIn>
              <NotificationBell />
            </SignedIn>
            <AccountMenu />
          </div>
        </header>
      </div>
      <KeyboardWatcher />
      <div className="mobile-nav md:hidden print:hidden">
        <Suspense fallback={<AppNavFallback />}>
          <AppNav />
        </Suspense>
      </div>
      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto flex w-full max-w-[1120px] flex-1 flex-col gap-6 px-4 py-8 md:px-6 lg:px-8 print:max-w-none print:p-0"
      >
        <Suspense fallback={<AuthGateLoading />}>
          <AuthGate>
            <RealtimeConnection />
            <ViewerRoleBridge>{children}</ViewerRoleBridge>
          </AuthGate>
        </Suspense>
      </main>
    </div>
  );
}
