import type { ReactNode } from 'react';

/**
 * Thanh trên dùng chung: dính liền mép trên và tràn hết bề ngang, nội dung bên trong canh theo
 * khung trang. Nền kính mờ `.glass-bar`, riêng Android nền đặc để cuộn mượt.
 */
export function TopBar({ children }: { children: ReactNode }) {
  return (
    <header className="sticky top-0 z-30 glass-bar border-b border-border pt-[env(safe-area-inset-top)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] print:hidden">
      <div className="mx-auto flex min-h-14 w-full max-w-[1280px] min-w-0 items-center gap-1.5 px-3 sm:gap-3 sm:px-4 md:min-h-16 md:px-6 lg:px-8">
        {children}
      </div>
    </header>
  );
}
