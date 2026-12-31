import type { ReactNode } from 'react';
import { Logo } from '@/components/common/logo';
import { SessionLink } from '@/components/common/session-link';
import { LanguageToggle } from '@/components/common/language-switcher';
import { TopBar } from '@/components/common/top-bar';
import { ThemeToggle } from '@/components/common/theme-toggle';
import { getT } from '@/lib/i18n/server';

export default async function PublicLayout({ children }: { children: ReactNode }) {
  const t = await getT('common');
  return (
    <div className="flex flex-1 flex-col">
      <TopBar>
        <Logo href="/" compact />
        <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
          <LanguageToggle />
          <ThemeToggle />
          <SessionLink
            variant="secondary"
            guest={{ href: '/login', label: t('session.login') }}
            member={{ href: '/dashboard', label: t('session.myPage') }}
          />
        </div>
      </TopBar>
      <main className="mx-auto flex w-full max-w-[1280px] flex-1 flex-col gap-6 py-8 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] md:pl-[max(1.5rem,env(safe-area-inset-left))] md:pr-[max(1.5rem,env(safe-area-inset-right))] lg:pl-[max(2rem,env(safe-area-inset-left))] lg:pr-[max(2rem,env(safe-area-inset-right))]">
        {children}
      </main>
    </div>
  );
}
