'use client';

import { Send } from 'lucide-react';
import type { Route } from 'next';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ConfirmDialog } from '@/components/common/confirm-dialog';
import { Button } from '@/components/ui/button';
import { formErrorMessage } from '@/lib/form-errors';
import { useDuplicateSet } from '../hooks/use-set';

/**
 * Giáo viên chỉ giao được bộ của mình. Với bộ công khai của người khác, nút này sao chép rồi mở
 * bản sao với hộp giao bài mở sẵn (`?assign=1`).
 */
export function CopyToAssignButton({ setId }: { setId: string }) {
  const { t } = useTranslation('sets');
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const duplicate = useDuplicateSet(setId);
  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Send aria-hidden className="size-4 shrink-0" />
        {t('assignCopy.button')}
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) duplicate.reset();
        }}
        tone="primary"
        title={t('assignCopy.title')}
        description={t('assignCopy.description')}
        confirmLabel={t('assignCopy.confirm')}
        pending={duplicate.isPending}
        error={duplicate.error ? formErrorMessage(duplicate.error) : null}
        onConfirm={() =>
          duplicate.mutate(undefined, {
            onSuccess: (copy) => router.push(`/sets/${copy.id}?assign=1` as Route),
          })
        }
      />
    </>
  );
}
