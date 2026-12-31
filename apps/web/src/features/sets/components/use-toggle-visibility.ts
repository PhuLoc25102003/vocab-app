'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { canShareSets, type SetDetail, type SetSummary, type Visibility } from '@vocab/shared';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useViewerRole } from '@/components/common/viewer-role';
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
