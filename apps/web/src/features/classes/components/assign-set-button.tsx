'use client';

import type { SetOption } from '@vocab/shared';
import { Send } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { AssignDialog } from './assign-dialog';

/** Giao thẳng bộ từ đang xem cho một lớp, không phải sang trang lớp rồi tìm lại bộ (#528). */
export function AssignSetButton({
  set,
  defaultOpen = false,
  onAssigned,
  onClosed,
}: {
  set: SetOption;
  /** Mở sẵn hộp giao, ví dụ vừa sao chép bộ của người khác để giao. */
  defaultOpen?: boolean;
  onAssigned?: () => void;
  onClosed?: () => void;
}) {
  const { t } = useTranslation('classes');
  const [open, setOpen] = useState(defaultOpen);
  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Send aria-hidden className="size-4 shrink-0" />
        {t('assign.title')}
      </Button>
      {open ? (
        <AssignDialog
          set={set}
          open
          onAssigned={onAssigned}
          onOpenChange={(next) => {
            setOpen(next);
            if (!next) onClosed?.();
          }}
        />
      ) : null}
    </>
  );
}
