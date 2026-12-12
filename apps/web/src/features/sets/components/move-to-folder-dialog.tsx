'use client';

import { Check, Folder, FolderInput, FolderMinus } from 'lucide-react';
import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

export interface SetFolderOption {
  id: string;
  name: string;
}

export interface MoveToFolderDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  setTitle: string;
  folders: SetFolderOption[];
  currentFolderId: string | null;
  movingFolder?: boolean;
  onMoveToFolder: (folderId: string | null) => void;
}

/** Hộp thoại chuyển thư mục dạng bottom sheet trên mobile, tránh tràn màn hình. */
export function MoveToFolderDialog({
  open,
  onOpenChange,
  setTitle,
  folders,
  currentFolderId,
  movingFolder,
  onMoveToFolder,
}: MoveToFolderDialogProps) {
  const { t } = useTranslation(['sets', 'common']);
  const titleId = useId();
  const descriptionId = useId();

  const handleSelect = (folderId: string | null) => {
    onMoveToFolder(folderId);
    onOpenChange(false);
  };

  return (
    <Dialog
      open={open}
      onRequestClose={() => {
        if (!movingFolder) onOpenChange(false);
      }}
      labelledBy={titleId}
      describedBy={descriptionId}
      layout="sheet"
      className="p-6"
    >
      <div className="flex flex-col gap-4">
        <div className="flex items-start gap-3">
          <span
            aria-hidden
            className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary"
          >
            <FolderInput className="size-5" />
          </span>
          <div className="flex min-w-0 flex-col gap-1">
            <h2 id={titleId} className="text-h3 wrap-anywhere">
              {t('folders.moveTo')}
            </h2>
            <p id={descriptionId} className="truncate text-small text-text-muted">
              {setTitle}
            </p>
          </div>
        </div>

        <div className="max-h-60 divide-y divide-border overflow-y-auto overscroll-contain rounded-xl border border-border">
          <button
            type="button"
            onClick={() => handleSelect(null)}
            disabled={movingFolder}
            className={cn(
              'flex min-h-11 w-full items-center justify-between px-3 py-2.5 text-left text-small transition-colors duration-fast hover:bg-primary-soft/50',
              currentFolderId === null && 'bg-primary-soft/40 font-medium text-primary',
            )}
          >
            <span className="flex items-center gap-2">
              <FolderMinus aria-hidden className="size-4 text-text-muted" />
              <span>{t('folders.none')}</span>
            </span>
            {currentFolderId === null ? (
              <Check aria-hidden className="size-4 shrink-0 text-primary" />
            ) : null}
          </button>
          {folders.map((f) => {
            const isSelected = currentFolderId === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => handleSelect(f.id)}
                disabled={movingFolder}
                className={cn(
                  'flex min-h-11 w-full items-center justify-between px-3 py-2.5 text-left text-small transition-colors duration-fast hover:bg-primary-soft/50',
                  isSelected && 'bg-primary-soft/40 font-medium text-primary',
                )}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <Folder aria-hidden className="size-4 shrink-0 text-primary" />
                  <span className="truncate">{f.name}</span>
                </span>
                {isSelected ? <Check aria-hidden className="size-4 shrink-0 text-primary" /> : null}
              </button>
            );
          })}
        </div>

        <div className="flex justify-end pt-2">
          <Button
            type="button"
            variant="secondary"
            onClick={() => onOpenChange(false)}
            disabled={movingFolder}
          >
            {t('common:actions.close')}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
