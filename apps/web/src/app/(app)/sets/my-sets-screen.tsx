'use client';

import { useDraggable } from '@dnd-kit/core';
import type { SetSummary } from '@vocab/shared';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { SetCardShell, type SetCardShellProps } from '@/components/common/set-card-shell';
import { FolderDndArea } from '@/features/folders/components/folder-dnd';
import { FolderHeader } from '@/features/folders/components/folder-header';
import { FolderPanel } from '@/features/folders/components/folder-panel';
import { useFolders, useMoveSet } from '@/features/folders/hooks';
import { MySets } from '@/features/sets/components/my-sets';
import type { SetFolderOption } from '@/features/sets/components/move-to-folder-dialog';
import { SetCardMenu } from '@/features/sets/components/set-menu';
import { formErrorMessage } from '@/lib/form-errors';
import { cn } from '@/lib/utils';

interface MySetCardMenuProps {
  set: SetSummary;
  folders: SetFolderOption[];
  variant: 'dropdown' | 'context';
}

function MySetCardMenu({ set, folders, variant }: MySetCardMenuProps) {
  const { t } = useTranslation('sets');
  const move = useMoveSet(set.id);

  const handleMove = (folderId: string | null) => {
    move.mutateAsync(folderId).then(
      () => toast.success(t(folderId ? 'folders.movedShort' : 'folders.unfiled')),
      (error: unknown) => toast.error(formErrorMessage(error)),
    );
  };

  return (
    <SetCardMenu
      variant={variant}
      set={set}
      owner
      folders={folders}
      onMoveToFolder={handleMove}
      movingFolder={move.isPending}
    />
  );
}

function DraggableMySetCard({ set, ...props }: { set: SetSummary } & SetCardShellProps) {
  const { setNodeRef, listeners, attributes, isDragging } = useDraggable({
    id: set.id,
    data: { title: set.title, folderId: set.folderId ?? null },
  });

  return (
    <SetCardShell
      ref={setNodeRef}
      {...props}
      {...listeners}
      {...attributes}
      role={undefined}
      tabIndex={undefined}
      className={cn(
        'lg:cursor-grab lg:active:cursor-grabbing',
        isDragging && 'opacity-40 shadow-raised',
      )}
    />
  );
}

/** Feature không import lẫn nhau, nên cột thư mục và menu thư mục trên thẻ được ghép ở tầng trang. */
export function MySetsScreen() {
  const foldersQuery = useFolders();
  const foldersList = foldersQuery.data?.data ?? [];

  return (
    <FolderDndArea>
      <div className="grid gap-6 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-8">
        <FolderPanel />
        <div className="flex min-w-0 flex-col gap-4">
          <FolderHeader />
          <MySets
            renderCardActions={(set) => (
              <MySetCardMenu set={set} folders={foldersList} variant="dropdown" />
            )}
            renderContextMenu={(set) => (
              <MySetCardMenu set={set} folders={foldersList} variant="context" />
            )}
            renderCard={(set, props) => <DraggableMySetCard key={set.id} set={set} {...props} />}
          />
        </div>
      </div>
    </FolderDndArea>
  );
}
