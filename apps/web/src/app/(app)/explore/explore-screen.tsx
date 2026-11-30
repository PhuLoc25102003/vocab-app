'use client';

import type { Route } from 'next';
import type { PublicSetSummary } from '@vocab/shared';
import { useAccount, useChangeGrade } from '@/features/auth/hooks/use-account';
import { ExploreSets } from '@/features/sets/components/explore-sets';
import { SetCardMenu } from '@/features/sets/components/set-menu';
import { useSetModeration } from '../use-set-moderation';

const hrefFor = (id: string) => `/sets/${id}?from=explore` as Route;

/** Bộ của mình ở Khám phá có cùng menu với ở Bộ từ; ADMIN có thêm mục Ẩn bộ từ. */
function ExploreCardMenu({
  set,
  variant,
}: {
  set: PublicSetSummary;
  variant: 'dropdown' | 'context';
}) {
  const moderation = useSetModeration(set);
  return (
    <SetCardMenu
      variant={variant}
      set={set}
      href={hrefFor(set.id)}
      owner={moderation.owner}
      extraItems={moderation.extraItems}
      extraDialogs={moderation.extraDialogs}
    />
  );
}

export function ExploreScreen() {
  const account = useAccount();
  const changeGrade = useChangeGrade();

  return (
    <ExploreSets
      audience="member"
      grade={{
        value: account.isSuccess ? (account.data.grade ?? null) : undefined,
        change: (grade) => changeGrade.mutateAsync(grade),
        pending: changeGrade.isPending,
      }}
      renderActions={(set) => <ExploreCardMenu set={set} variant="dropdown" />}
      renderContextMenu={(set) => <ExploreCardMenu set={set} variant="context" />}
    />
  );
}
