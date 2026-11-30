'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { canShareSets, type SetDetail, type SetSummary, type Visibility } from '@vocab/shared';
import { Globe, Lock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { useViewerRole } from '@/components/common/viewer-role';
import { cn } from '@/lib/utils';
import { formErrorMessage } from '@/lib/form-errors';
import { updateSet } from '../api';

export function useToggleVisibility(set: Pick<SetSummary | SetDetail, 'id' | 'visibility'>) {
  const { t } = useTranslation('sets');
  const queryClient = useQueryClient();
  const role = useViewerRole();
  const nextVisibility: Visibility = set.visibility === 'PUBLIC' ? 'PRIVATE' : 'PUBLIC';
  // Học sinh không công khai được, chỉ còn nút đưa bộ công khai cũ về riêng tư.
  const available = nextVisibility === 'PRIVATE' || !role || canShareSets(role);

  const mutation = useMutation({
    mutationFn: () => updateSet(set.id, { visibility: nextVisibility }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sets'] });
      toast.success(t(nextVisibility === 'PUBLIC' ? 'actions.madePublic' : 'actions.madePrivate'));
    },
    onError: (err) => toast.error(formErrorMessage(err)),
  });

  return {
    available,
    nextVisibility,
    toggle: () => mutation.mutate(),
    isPending: mutation.isPending,
  };
}

export function ToggleVisibilityButton({
  set,
  className,
}: {
  set: Pick<SetSummary | SetDetail, 'id' | 'visibility'>;
  className?: string;
}) {
  const { t } = useTranslation('sets');
  const { available, nextVisibility, toggle, isPending } = useToggleVisibility(set);
  const isGoingPrivate = nextVisibility === 'PRIVATE';
  if (!available) return null;

  return (
    <Button
      variant="secondary"
      loading={isPending}
      onClick={toggle}
      className={cn(
        'w-full sm:w-auto justify-center gap-1.5 text-small whitespace-nowrap h-9 px-2.5 sm:px-3',
        className,
      )}
    >
      {isGoingPrivate ? (
        <Lock aria-hidden className="size-4 shrink-0" />
      ) : (
        <Globe aria-hidden className="size-4 shrink-0" />
      )}
      <span aria-hidden="true" className="truncate sm:hidden">
        {t(isGoingPrivate ? 'actions.makePrivateShort' : 'actions.makePublicShort')}
      </span>
      <span className="sr-only sm:not-sr-only">
        {t(isGoingPrivate ? 'actions.makePrivate' : 'actions.makePublic')}
      </span>
    </Button>
  );
}
