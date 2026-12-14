'use client';

import type { Route } from 'next';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { BackLink } from '@/components/common/back-link';
import { Button } from '@/components/ui/button';
import { Can } from '@/features/auth/components/can';
import { useAuthStore } from '@/features/auth/store';
import { SetFolderPicker } from '@/features/folders/components/set-folder-picker';
import { QuickQuizButton } from '@/features/quiz/components/create-quiz-dialog';
import { SetDetail } from '@/features/sets/components/set-detail';
import { SetDetailActions } from '@/features/sets/components/set-menu';
import { SetLearners } from '@/features/sets/components/set-learners';
import { TeacherClassInvite } from '@/features/sets/components/teacher-class-invite';
import { CardMasteryBadge } from '@/features/stats/components/card-mastery';
import { SetProgressSummary } from '@/features/stats/components/set-progress';
import { makeCloze, type SetDetail as SetDetailData } from '@vocab/shared';
import { useTranslation } from 'react-i18next';
import { useSetModeration } from '../../use-set-moderation';

/** Cùng danh sách thao tác với thẻ bộ từ: chủ bộ quản lý, người khác sao chép và chia sẻ. */
function DetailActions({ set }: { set: SetDetailData }) {
  const moderation = useSetModeration(set);
  // Bộ riêng tư của người khác không tạo phòng được, API cũng chặn.
  const canQuiz =
    set.cards.length > 0 && (moderation.owner || (set.visibility === 'PUBLIC' && !set.hiddenAt));
  return (
    <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
      {canQuiz ? (
        <Can action="manage-classes" fallback={null}>
          <QuickQuizButton
            set={{
              id: set.id,
              title: set.title,
              cardCount: set.cards.length,
              canCloze: set.cards.some(
                ({ example, term }) => example && makeCloze(example, term) !== null,
              ),
            }}
          />
        </Can>
      ) : null}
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
