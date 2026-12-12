import type { Metadata, Viewport } from 'next';
import { Suspense, type ReactNode } from 'react';
import { Be_Vietnam_Pro, Literata, Noto_Serif } from 'next/font/google';
import { LiquidGlassFilter, liquidGlassInitScript } from '@/components/common/liquid-glass-filter';
import { BRAND_NAME } from '@/components/common/logo';
import { Providers } from '@/components/common/providers';
import { ServiceWorkerRegistration } from '@/components/common/service-worker';
import { BRAND_COLORS } from '@/lib/brand';
import { earlyRefreshScript } from '@/lib/early-refresh';
import { BROWSER_API_URL } from '@/lib/http';
import { DEFAULT_LOCALE } from '@/lib/i18n/config';
import { en } from '@/lib/i18n/messages-en';
import { I18nProvider } from '@/lib/i18n/provider';
import { getLocale, getT } from '@/lib/i18n/server';
import { SITE_DESCRIPTION, SITE_KEYWORDS, siteUrl } from '@/lib/site';
import { themeInitScript } from '@/lib/theme';
import './globals.css';

const beVietnamPro = Be_Vietnam_Pro({
  variable: '--font-be-vietnam-pro',
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700'],
});

const literata = Literata({
  variable: '--font-literata',
  subsets: ['latin', 'vietnamese'],
});

// Phiên âm IPA chỉ cần khi thẻ có phiên âm nên không preload.
const notoSerif = Noto_Serif({
  variable: '--font-noto-serif',
  subsets: ['latin', 'latin-ext', 'greek'],
  weight: '400',
  preload: false,
});

// Bàn phím máy mở thì thu cả trang lại thay vì phủ lên; viewportFit cover để dùng được safe-area trên iOS.
export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: BRAND_COLORS.background },
    { media: '(prefers-color-scheme: dark)', color: BRAND_COLORS.darkBackground },
  ],
  viewportFit: 'cover',
  interactiveWidget: 'resizes-content',
};

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT('marketing');
  const title = `${BRAND_NAME}: ${t('hero.eyebrow')}`;
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: title, template: `%s | ${BRAND_NAME}` },
    description: SITE_DESCRIPTION,
    applicationName: BRAND_NAME,
    keywords: SITE_KEYWORDS,
    openGraph: {
      type: 'website',
      locale: 'vi_VN',
      siteName: BRAND_NAME,
      title,
      description: SITE_DESCRIPTION,
      url: '/',
    },
    twitter: { card: 'summary_large_image', title, description: SITE_DESCRIPTION },
    robots: { index: true, follow: true },
    formatDetection: { telephone: false },
    // Khai báo `icons` thì Next bỏ icon theo file, nên phải liệt kê đủ cả favicon.
    icons: {
      icon: [
        { url: '/icon.svg', type: 'image/svg+xml' },
        { url: '/pwa-icon/48', sizes: '48x48', type: 'image/png' },
      ],
      shortcut: '/pwa-icon/48',
      apple: '/pwa-icon/192',
    },
    appleWebApp: {
      capable: true,
      statusBarStyle: 'black-translucent',
      title: BRAND_NAME,
    },
  };
}

/**
 * Đọc cookie ngôn ngữ trong `Suspense` vì `cacheComponents` không cho đọc dữ liệu runtime ngoài
 * ranh giới đó. `<html lang>` tĩnh là `vi`; `themeInitScript` ở `<head>` và `I18nProvider` đồng bộ
 * sang ngôn ngữ trong cookie trước và sau khi React hydrate (ADR 0003).
 */
async function LocaleRoot({ children }: { children: ReactNode }) {
  const locale = await getLocale();
  return (
    <I18nProvider locale={locale} en={locale === 'en' ? en : undefined}>
      <Providers>{children}</Providers>
    </I18nProvider>
  );
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang={DEFAULT_LOCALE}
      translate="no"
      className={`${beVietnamPro.variable} ${literata.variable} ${notoSerif.variable} dark notranslate h-full antialiased`}
      // Script bên dưới đổi class của <html> trước khi React hydrate.
      suppressHydrationWarning
    >
      <head>
        <meta name="google" content="notranslate" />
        <link rel="preconnect" href="https://res.cloudinary.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://res.cloudinary.com" />
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <script dangerouslySetInnerHTML={{ __html: liquidGlassInitScript }} />
        <script dangerouslySetInnerHTML={{ __html: earlyRefreshScript(BROWSER_API_URL) }} />
      </head>
      <body className="flex min-h-full flex-col font-sans">
        <LiquidGlassFilter />
        <Suspense fallback={null}>
          <LocaleRoot>{children}</LocaleRoot>
        </Suspense>
        <ServiceWorkerRegistration />
      </body>
    </html>
  );
}
