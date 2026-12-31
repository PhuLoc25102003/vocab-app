import type { Metadata } from 'next';
import { Suspense, type ReactNode } from 'react';
import { AppNav, AppNavFallback, BottomNav } from '@/components/common/app-nav';
import { Logo } from '@/components/common/logo';
import { LanguageToggle } from '@/components/common/language-switcher';
import { TopBar } from '@/components/common/top-bar';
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
    <div className="flex flex-1 flex-col pb-[calc(6rem+env(safe-area-inset-bottom))] md:pb-0 print:pb-0">
      <a
        href="#main-content"
        className="print:hidden sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-2 focus:z-20 focus:rounded-md focus:bg-surface focus:px-4 focus:py-3"
      >
        {t('nav.skipToContent')}
      </a>
      <TopBar>
        <Logo href="/dashboard" compact withNav />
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
      </TopBar>
      <KeyboardWatcher />
      <div className="mobile-nav md:hidden print:hidden">
        <Suspense fallback={null}>
          <BottomNav />
        </Suspense>
      </div>
      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto flex w-full max-w-[1280px] flex-1 flex-col gap-6 pt-6 pb-8 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] sm:py-8 md:pl-[max(1.5rem,env(safe-area-inset-left))] md:pr-[max(1.5rem,env(safe-area-inset-right))] lg:pl-[max(2rem,env(safe-area-inset-left))] lg:pr-[max(2rem,env(safe-area-inset-right))] print:max-w-none print:p-0"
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
