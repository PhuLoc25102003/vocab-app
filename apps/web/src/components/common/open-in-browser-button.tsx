'use client';

import { ExternalLink } from 'lucide-react';
import type { ComponentProps } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { copyText } from '@/lib/clipboard';
import { externalBrowser, externalBrowserUrl } from '@/lib/external-browser';

/** Sau chừng này trang vẫn hiện thì coi như ứng dụng đã chặn việc mở trình duyệt ngoài. */
const BLOCKED_AFTER_MS = 1500;

/**
 * Mở trang đang xem bằng Chrome hoặc Safari. Ứng dụng chặn hoặc máy không hỗ trợ thì sao chép sẵn
 * link và chỉ cách mở bằng menu của ứng dụng.
 */
export function OpenInBrowserButton({
  size,
  variant = 'primary',
  className,
}: Pick<ComponentProps<typeof Button>, 'size' | 'variant' | 'className'>) {
  const { t } = useTranslation();

  const open = async () => {
    const href = window.location.href;
    const target = externalBrowserUrl(href);
    const copied = copyText(href);
    if (target) {
      window.location.href = target;
      await new Promise((resolve) => setTimeout(resolve, BLOCKED_AFTER_MS));
      if (document.visibilityState === 'hidden') return;
    }
    toast.info(t((await copied) ? 'inAppBrowser.guideCopied' : 'inAppBrowser.guide'), {
      duration: 10_000,
    });
  };

  return (
    <Button
      type="button"
      size={size}
      variant={variant}
      className={className}
      onClick={() => void open()}
    >
      <ExternalLink aria-hidden className="size-4" />
      {t(`inAppBrowser.open.${externalBrowser()}`)}
    </Button>
  );
}
