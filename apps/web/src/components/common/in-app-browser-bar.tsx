'use client';

import { X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { isInAppBrowser } from '@/lib/speech';
import { OpenInBrowserButton } from './open-in-browser-button';

const DISMISS_STORAGE_KEY = 'vocab.inAppBarDismissed';

function isDismissedInSession(): boolean {
  try {
    return window.sessionStorage.getItem(DISMISS_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

/**
 * Dải mời mở bằng Chrome hoặc Safari khi vào từ Facebook, Zalo, TikTok... Là một dải ở đầu trang chứ
 * không phải hộp thoại: người mới bấm link phải thấy nội dung ngay, không bị chặn lại hỏi.
 */
export function InAppBrowserBar() {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (isInAppBrowser() && !isDismissedInSession()) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- chỉ kiểm tra User-Agent sau khi hydrate
      setVisible(true);
    }
  }, []);

  if (!visible) return null;
  return (
    <aside
      aria-label={t('inAppBrowser.label')}
      className="flex flex-wrap items-center gap-2 border-b border-border bg-primary-soft pt-[max(0.375rem,env(safe-area-inset-top))] pr-[max(0.25rem,env(safe-area-inset-right))] pb-1.5 pl-[max(1rem,env(safe-area-inset-left))]"
    >
      <p className="min-w-0 flex-1 text-small text-text">{t('inAppBrowser.description')}</p>
      <OpenInBrowserButton className="shrink-0 px-3 text-small" />
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="shrink-0"
        aria-label={t('inAppBrowser.dismiss')}
        onClick={() => {
          try {
            window.sessionStorage.setItem(DISMISS_STORAGE_KEY, '1');
          } catch {
            // Trình duyệt nhúng chặn sessionStorage thì chỉ ẩn trong lần xem này.
          }
          setVisible(false);
        }}
      >
        <X aria-hidden className="size-4" />
      </Button>
    </aside>
  );
}
