'use client';

import { ExternalLink, Link2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { isZaloBrowser } from '@/lib/speech';

const DISMISS_STORAGE_KEY = 'vocab.inAppBannerDismissed';

function isDismissedInSession(): boolean {
  try {
    return window.sessionStorage.getItem(DISMISS_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function saveDismissedInSession(): void {
  try {
    window.sessionStorage.setItem(DISMISS_STORAGE_KEY, '1');
  } catch {
    // Bỏ qua nếu WebView chặn sessionStorage.
  }
}

/** Hiện gợi ý mở bằng trình duyệt ngoài khi người dùng mở link trực tiếp trong Zalo WebView. */
export function InAppBrowserBanner() {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (isZaloBrowser() && !isDismissedInSession()) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- chỉ kiểm tra User-Agent sau khi hydrate
      setVisible(true);
    }
  }, []);

  if (!visible) return null;

  const copyCurrentUrl = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success(t('inAppBrowser.copied'));
    } catch {
      toast.error(t('copyLink.failed'));
    }
  };

  const dismiss = () => {
    saveDismissedInSession();
    setVisible(false);
  };

  return (
    <div
      role="region"
      aria-label={t('inAppBrowser.hint')}
      className="border-b border-border bg-surface px-3 py-2 text-small text-text"
    >
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2">
        <p className="flex min-w-0 flex-1 items-start gap-2 text-text-muted">
          <ExternalLink aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
          <span>{t('inAppBrowser.hint')}</span>
        </p>
        <div className="flex shrink-0 items-center gap-1.5">
          <Button
            type="button"
            variant="secondary"
            className="px-3 text-small"
            onClick={() => void copyCurrentUrl()}
          >
            <Link2 aria-hidden className="size-3.5" />
            {t('inAppBrowser.copyLink')}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={t('inAppBrowser.dismiss')}
            onClick={dismiss}
          >
            <X aria-hidden className="size-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
