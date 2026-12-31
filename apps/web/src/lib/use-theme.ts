'use client';

import { useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';
import { BRAND_COLORS } from './brand';
import { DARK_MODE_QUERY, THEME_STORAGE_KEY, type Theme } from './theme';

const listeners = new Set<() => void>();

// Dùng khi trình duyệt chặn localStorage, để nút vẫn hoạt động trong phiên hiện tại.
let sessionTheme: Theme | null = null;

function isTheme(value: string | null): value is Theme {
  return value === 'light' || value === 'dark';
}

function readChosenTheme(): Theme | null {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    return isTheme(stored) ? stored : sessionTheme;
  } catch {
    return sessionTheme;
  }
}

function syncThemeColorMeta(theme: Theme): void {
  if (typeof document === 'undefined' || !document.head) return;
  const color = theme === 'dark' ? BRAND_COLORS.darkBackground : BRAND_COLORS.background;
  const metas = document.head.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]');
  if (metas.length === 0) return;
  metas.forEach((meta) => {
    meta.removeAttribute('media');
    meta.content = color;
  });
}

function syncTheme(): void {
  const theme = readChosenTheme() ?? 'light';
  document.documentElement.classList.toggle('dark', theme === 'dark');
  syncThemeColorMeta(theme);
  listeners.forEach((listener) => listener());
}

function handleStorage(event: StorageEvent): void {
  if (event.key === THEME_STORAGE_KEY || event.key === null) {
    syncTheme();
  }
}

function subscribe(listener: () => void): () => void {
  const media = window.matchMedia(DARK_MODE_QUERY);
  if (listeners.size === 0) {
    window.addEventListener('storage', handleStorage);
    media.addEventListener('change', syncTheme);
    // Thanh địa chỉ trình duyệt theo giao diện đã chọn, không theo cài đặt hệ thống.
    syncThemeColorMeta(getSnapshot());
  }
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      window.removeEventListener('storage', handleStorage);
      media.removeEventListener('change', syncTheme);
    }
  };
}

function getSnapshot(): Theme {
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
}

function getServerSnapshot(): Theme {
  return 'light';
}

function setTheme(theme: Theme): void {
  sessionTheme = theme;
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Không lưu được thì lựa chọn chỉ có tác dụng trong phiên hiện tại.
  }
  syncTheme();
}

/** Lần đổi mới nhất: bấm liên tiếp thì lần trước không được gỡ dấu hiệu của lần sau. */
let changing: object | null = null;

/**
 * Đổi giao diện, màu mới mở ra thành hình tròn từ giữa `origin` (nút vừa bấm). Trình duyệt chưa có
 * View Transitions hoặc người dùng giảm chuyển động thì đổi ngay.
 */
export async function revealTheme(theme: Theme, origin: Element): Promise<void> {
  const root = document.documentElement;
  const isStill = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (isStill || typeof document.startViewTransition !== 'function') {
    setTheme(theme);
    return;
  }
  const { left, top, width, height } = origin.getBoundingClientRect();
  root.style.setProperty('--theme-x', `${left + width / 2}px`);
  root.style.setProperty('--theme-y', `${top + height / 2}px`);
  root.dataset.themeChanging = '';
  const turn = {};
  changing = turn;
  try {
    // `flushSync`: icon của nút đổi xong trước khi trình duyệt chụp trang mới.
    await document.startViewTransition(() => flushSync(() => setTheme(theme))).finished;
  } finally {
    if (changing === turn) {
      changing = null;
      delete root.dataset.themeChanging;
    }
  }
}

export function useTheme(): { theme: Theme; setTheme: (theme: Theme) => void } {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return { theme, setTheme };
}
