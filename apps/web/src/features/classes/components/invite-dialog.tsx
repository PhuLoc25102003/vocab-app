'use client';

import { joinPath, type Class } from '@vocab/shared';
import { Copy, Link2, RefreshCw, Share2, X } from 'lucide-react';
import { useId, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { copyText } from '@/lib/clipboard';

const subscribe = () => () => undefined;
const canShare = () => typeof navigator.share === 'function';

/**
 * Mời học sinh: gửi một link vào nhóm Zalo là các em vào thẳng lớp. Mã lớn bên dưới để chiếu lên
 * bảng cho em nào gõ tay.
 */
export function InviteDialog({
  klass,
  open,
  onOpenChange,
  onRegenerate,
}: {
  klass: Class;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onRegenerate: () => void;
}) {
  const { t } = useTranslation(['classes', 'common']);
  const titleId = useId();
  const shareable = useSyncExternalStore(subscribe, canShare, () => false);
  const link = () => `${window.location.origin}${joinPath(klass.joinCode)}`;

  const copy = async (text: string, done: string) => {
    if (await copyText(text)) toast.success(done);
    else toast.error(t('detail.copyFailed'));
  };
  const share = async () => {
    try {
      await navigator.share({ text: t('detail.shareText', { name: klass.name }), url: link() });
    } catch {
      // Giáo viên đóng bảng chia sẻ, không phải lỗi.
    }
  };

  return (
    <Dialog
      open={open}
      onRequestClose={() => onOpenChange(false)}
      labelledBy={titleId}
      layout="sheet"
    >
      <div className="flex flex-col gap-5 p-6">
        <div className="flex items-start justify-between gap-3">
          <h2 id={titleId} className="text-h3">
            {t('detail.inviteTitle', { name: klass.name })}
          </h2>
          <Button
            variant="ghost"
            size="icon"
            aria-label={t('common:actions.close')}
            className="-mt-2 -mr-3 shrink-0"
            onClick={() => onOpenChange(false)}
          >
            <X aria-hidden className="size-5" />
          </Button>
        </div>
        {klass.archivedAt ? (
          <p className="text-text-muted">{t('detail.inviteArchived')}</p>
        ) : (
          <>
            <p className="text-text-muted">{t('detail.inviteHint')}</p>
            <div className="flex flex-col gap-2 sm:flex-row">
              {shareable ? (
                <Button className="flex-1" onClick={() => void share()}>
                  <Share2 aria-hidden className="size-4" />
                  {t('detail.shareLink')}
                </Button>
              ) : null}
              <Button
                className="flex-1"
                variant={shareable ? 'secondary' : 'primary'}
                onClick={() => void copy(link(), t('detail.linkCopied'))}
              >
                <Link2 aria-hidden className="size-4" />
                {t('detail.copyLink')}
              </Button>
            </div>
          </>
        )}
        <div className="flex flex-col gap-2 border-t border-border pt-4">
          <p className="text-small text-text-muted">{t('detail.codeHint')}</p>
          <p className="rounded-md bg-primary-soft py-4 text-center font-mono text-card tracking-[0.25em] text-primary">
            {klass.joinCode}
          </p>
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="ghost" onClick={onRegenerate}>
              <RefreshCw aria-hidden className="size-4" />
              {t('detail.regenerate')}
            </Button>
            <Button
              variant="secondary"
              onClick={() => void copy(klass.joinCode, t('copy.done', { code: klass.joinCode }))}
            >
              <Copy aria-hidden className="size-4" />
              {t('detail.copy')}
            </Button>
          </div>
        </div>
      </div>
    </Dialog>
  );
}
