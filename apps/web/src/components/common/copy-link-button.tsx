'use client';

import { Link2 } from 'lucide-react';
import type { ComponentProps } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { copyText } from '@/lib/clipboard';
import { useTranslation } from 'react-i18next';

/** `path` bắt đầu bằng dấu `/`, tên miền lấy từ trang đang mở. */
export function CopyLinkButton({
  path,
  onClick,
  ...props
}: { path: string } & ComponentProps<typeof Button>) {
  const { t } = useTranslation();
  const copy = async () => {
    if (await copyText(`${window.location.origin}${path}`)) {
      toast.success(t('copyLink.done'));
    } else {
      toast.error(t('copyLink.failed'));
    }
  };

  return (
    <Button
      variant="secondary"
      {...props}
      onClick={(event) => {
        onClick?.(event);
        void copy();
      }}
    >
      <Link2 aria-hidden className="size-4" />
      {t('copyLink.label')}
    </Button>
  );
}
