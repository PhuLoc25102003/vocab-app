'use client';

import { useQueryClient } from '@tanstack/react-query';
import type { Route } from 'next';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { BackLink } from '@/components/common/back-link';
import { Button } from '@/components/ui/button';
import { Can } from '@/features/auth/components/can';
import { useAuthStore } from '@/features/auth/store';
import { AssignSetButton } from '@/features/classes/components/assign-set-button';
import { SetFolderPicker } from '@/features/folders/components/set-folder-picker';
import { QuickQuizButton } from '@/features/quiz/components/create-quiz-dialog';
import { CopyToAssignButton } from '@/features/sets/components/copy-to-assign-button';
import { SetDetail } from '@/features/sets/components/set-detail';
import { SetDetailActions } from '@/features/sets/components/set-menu';
import { SetLearners } from '@/features/sets/components/set-learners';
import { TeacherClassInvite } from '@/features/sets/components/teacher-class-invite';
import { setKeys } from '@/features/sets/query-keys';
import { CardMasteryBadge } from '@/features/stats/components/card-mastery';
import { SetProgressSummary } from '@/features/stats/components/set-progress';
import { makeCloze, type SetDetail as SetDetailData } from '@vocab/shared';
import { useTranslation } from 'react-i18next';
import { useSetModeration } from '../../use-set-moderation';

/** Giao bài: bộ của mình (ADMIN: mọi bộ) thì mở hộp giao, bộ công khai của người khác thì sao chép trước. */
function AssignAction({ set, direct }: { set: SetDetailData; direct: boolean }) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const requested = useSearchParams().get('assign') === '1';
  if (!direct) return <CopyToAssignButton setId={set.id} />;
  return (
    <AssignSetButton
      set={{
        id: set.id,
        title: set.title,
        visibility: set.visibility,
        cardCount: set.cards.length,
      }}
      defaultOpen={requested}
      // Giao bộ riêng tư đổi bộ sang "Lớp học" nên nhãn trên trang phải đọc lại.
      onAssigned={() => void queryClient.invalidateQueries({ queryKey: setKeys.all })}
      onClosed={() => {
        if (requested) router.replace(`/sets/${set.id}` as Route, { scroll: false });
      }}
    />
  );
}

/** Cùng danh sách thao tác với thẻ bộ từ: chủ bộ quản lý, người khác sao chép và chia sẻ. */
function DetailActions({ set }: { set: SetDetailData }) {
  const moderation = useSetModeration(set);
  const isAdmin = useAuthStore((state) => state.user?.role === 'ADMIN');
  // Bộ riêng tư của người khác không giao hay tạo phòng được, API cũng chặn.
  const usable = set.cards.length > 0;
  const shared = set.visibility === 'PUBLIC' && !set.hiddenAt;
  const canAssign = usable && !set.hiddenAt && (moderation.owner || isAdmin || shared);
  const canQuiz = usable && (moderation.owner || shared);
  return (
    <div className="flex w-full flex-wrap items-center gap-2 *:grow sm:w-auto sm:*:grow-0">
      <Can action="manage-classes" fallback={null}>
        {canAssign ? <AssignAction set={set} direct={moderation.owner || isAdmin} /> : null}
        {canQuiz ? (
          <QuickQuizButton
            variant={canAssign ? 'secondary' : 'primary'}
            set={{
              id: set.id,
              title: set.title,
              cardCount: set.cards.length,
              canCloze: set.cards.some(
                ({ example, term }) => example && makeCloze(example, term) !== null,
              ),
            }}
          />
        ) : null}
      </Can>
      <SetDetailActions
        set={set}
        owner={moderation.owner}
        extraItems={moderation.extraItems}
        extraDialogs={moderation.extraDialogs}
      />
    </div>
  );
}

/** Feature không import lẫn nhau, nên quyền và nút bộ từ được ghép ở tầng trang. */
export function SetDetailScreen({ id }: { id: string }) {
  const { t } = useTranslation();
  const searchParams = useSearchParams();
  const fromExplore = searchParams.get('from') === 'explore';
  const fromReview = searchParams.get('from') === 'review';
  const user = useAuthStore((state) => state.user);

  return (
    <SetDetail
      id={id}
      fromExplore={fromExplore}
      renderBack={(set) => {
        if (fromReview) {
          return <BackLink href="/review" label={t('pages.backToReview')} />;
        }
        if (fromExplore) {
          return <BackLink href="/explore" label={t('pages.backToExplore')} />;
        }
        return (
          <Can
            action="update"
            resource={set}
            fallback={<BackLink href="/explore" label={t('pages.backToExplore')} />}
          >
            <BackLink href="/sets" label={t('pages.backToSets')} />
          </Can>
        );
      }}
      renderEmptyAction={(set) =>
        user?.id === set.ownerId ? (
          <Button asChild>
            <Link href={`/sets/${set.id}/edit` as Route}>{t('pages.addCards')}</Link>
          </Button>
        ) : null
      }
      renderMeta={(set) =>
        // API chỉ trả `folderId` cho chủ bộ từ.
        set.folderId !== undefined ? (
          <Can action="update" resource={set} fallback={null}>
            <SetFolderPicker setId={set.id} folderId={set.folderId} />
          </Can>
        ) : null
      }
      renderProgress={(set) => (
        <>
          <SetProgressSummary setId={set.id} />
          {user?.id === set.ownerId ? (
            set.visibility === 'PRIVATE' ? null : (
              <SetLearners setId={set.id} isTeacher={user.role !== 'STUDENT'} />
            )
          ) : user ? (
            <TeacherClassInvite setId={set.id} />
          ) : null}
        </>
      )}
      renderCardExtra={(cardId) => <CardMasteryBadge setId={id} cardId={cardId} />}
      renderActions={(set) => <DetailActions set={set} />}
    />
  );
}
