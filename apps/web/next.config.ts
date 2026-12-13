import type { NextConfig } from 'next';
import { buildSecurityHeaders } from './src/lib/security-headers';

const nextConfig: NextConfig = {
  reactCompiler: true,
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // Vercel khôi phục `.next/cache` giữa các lần build. Bản build ngày 2026-12-13 có code mới nhưng
    // `globals.css` cũ, nghi do cache này (xem docs/08-deploy.md), nên build lại từ đầu cho chắc.
    turbopackFileSystemCacheForBuild: false,
    optimizePackageImports: [
      'lucide-react',
      '@phosphor-icons/react',
      '@radix-ui/react-dropdown-menu',
      '@radix-ui/react-context-menu',
      '@dnd-kit/core',
    ],
  },
  // Không có tên miền chung thì web và API khác trang, trình duyệt chặn cookie refresh.
  // Chuyển tiếp qua web để cookie là cookie cùng trang.
  async rewrites() {
    const target = process.env.API_INTERNAL_URL;
    // Trình duyệt và bot vẫn gọi /favicon.ico dù trang đã khai báo icon.
    const favicon = { source: '/favicon.ico', destination: '/pwa-icon/48' };
    return target
      ? [favicon, { source: '/api/v1/:path*', destination: `${target}/:path*` }]
      : [favicon];
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: buildSecurityHeaders({
          apiUrl: process.env.NEXT_PUBLIC_API_URL,
          wsUrl: process.env.NEXT_PUBLIC_WS_URL,
          isDev: process.env.NODE_ENV === 'development',
        }),
      },
    ];
  },
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
};

export default nextConfig;
