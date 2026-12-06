'use client';

import { ExternalLink, Link2, X } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { copyText } from '@/lib/clipboard';
import { isInAppBrowser } from '@/lib/speech';

const DISMISS_STORAGE_KEY = 'vocab.inAppDialogDismissed';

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

/** Mở hộp thoại khuyên chuyển sang Chrome/Safari khi người dùng vào từ trình duyệt nhúng (Zalo, Facebook, TikTok...). */
export function InAppBrowserDialog() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const continueRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    if (isInAppBrowser() && !isDismissedInSession()) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- chỉ kiểm tra User-Agent sau khi hydrate
      setOpen(true);
    }
  }, []);

  const dismiss = () => {
    saveDismissedInSession();
    setOpen(false);
  };

  const copyCurrentUrl = async () => {
    if (await copyText(window.location.href)) {
      toast.success(t('inAppBrowser.copied'));
    } else {
      toast.error(t('copyLink.failed'));
    }
  };

  return (
    <Dialog
      open={open}
      onRequestClose={dismiss}
      labelledBy={titleId}
      describedBy={descriptionId}
      initialFocus={continueRef}
    >
      <div className="flex flex-col gap-4 p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span
              aria-hidden
              className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary"
            >
              <ExternalLink className="size-5" />
            </span>
            <div className="flex flex-col gap-1">
              <h2 id={titleId} className="text-h3">
                {t('inAppBrowser.title')}
              </h2>
              <p id={descriptionId} className="text-small text-text-muted">
                {t('inAppBrowser.description')}
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={t('inAppBrowser.dismiss')}
            onClick={dismiss}
            className="shrink-0"
          >
            <X aria-hidden className="size-4" />
          </Button>
        </div>

        <p className="rounded-md border border-border bg-bg px-3.5 py-2.5 text-small text-text">
          {t('inAppBrowser.guide')}
        </p>

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button ref={continueRef} type="button" variant="secondary" onClick={dismiss}>
            {t('inAppBrowser.continueHere')}
          </Button>
          <Button type="button" variant="primary" onClick={() => void copyCurrentUrl()}>
            <Link2 aria-hidden className="size-4" />
            {t('inAppBrowser.copyLink')}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
