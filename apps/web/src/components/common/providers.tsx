'use client';

import dynamic from 'next/dynamic';
import type { ReactNode } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { MotionProvider } from '@/components/common/motion-provider';
import { getQueryClient } from '@/lib/query-client';

const InAppBrowserBar = dynamic(
  () => import('@/components/common/in-app-browser-bar').then((mod) => mod.InAppBrowserBar),
  { ssr: false },
);

const Toaster = dynamic(() => import('@/components/ui/toaster').then((mod) => mod.Toaster), {
  ssr: false,
});

export function Providers({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={getQueryClient()}>
      <InAppBrowserBar />
      <MotionProvider>{children}</MotionProvider>
      <Toaster />
    </QueryClientProvider>
  );
}
