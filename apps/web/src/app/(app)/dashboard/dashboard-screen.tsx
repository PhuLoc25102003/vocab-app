'use client';

import dynamic from 'next/dynamic';
import { BookOpen, ChevronDown, GraduationCap, type LucideIcon } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '@/components/common/page-header';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuthStore } from '@/features/auth/store';
import { ClassWork } from '@/features/classes/components/class-work';
import { FirstSteps } from '@/features/sets/components/first-steps';
import { RecentSets } from '@/features/sets/components/recent-sets';
import { NewLearnerOnly } from '@/features/stats/components/new-learner-only';
import { DueReviewBanner, StatsOverview } from '@/features/stats/components/stats-overview';
import { WeeklySummary } from '@/features/stats/components/weekly-summary';
import { XpProgress } from '@/features/stats/components/xp-progress';
import { LeaderboardPreview } from '@/features/leaderboard/components/leaderboard-preview';
import { PushPrompt } from '@/features/notifications/components/push-prompt';

const AdminOverview = dynamic(
  () => import('@/features/admin/components/admin-overview').then((mod) => mod.AdminOverview),
  { loading: () => <Skeleton className="h-64 w-full rounded-xl" /> },
);

const TeacherOverview = dynamic(
  () => import('@/features/classes/components/teacher-overview').then((mod) => mod.TeacherOverview),
  { loading: () => <Skeleton className="h-64 w-full rounded-xl" /> },
);

/** XP và xếp hạng tuần, dùng chung cho mọi vai trò để cùng một bố cục. */
function MotivationRow() {
  return (
    // grid-cols-1 là minmax(0, 1fr): cột co theo màn hình, tên dài tự xuống dòng ở 360 px.
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
      <XpProgress />
      <LeaderboardPreview />
    </div>
  );
}

/**
 * Khối gập mở chỉ mount nội dung sau khi người dùng mở lần đầu để không gọi hàng loạt API ẩn
 * lúc vừa tải `/dashboard`.
 */
function LazyDetails({
  icon: Icon,
  title,
  hint,
  expandLabel,
  bodyClassName,
  children,
}: {
  icon: LucideIcon;
  title: string;
  hint: string;
  expandLabel: string;
  bodyClassName?: string;
  children: ReactNode;
}) {
  const [mounted, setMounted] = useState(false);

  return (
    <details
      onToggle={(event) => {
        if (event.currentTarget.open && !mounted) {
          setMounted(true);
        }
      }}
      className="glass-surface group rounded-xl border border-border p-4 transition-colors duration-fast hover:border-primary/50 sm:p-5"
    >
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 select-none">
        <div className="flex items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-primary/20 bg-primary-soft text-primary">
            <Icon aria-hidden className="size-5" />
          </span>
          <div className="flex flex-col text-left">
            <span className="text-body font-semibold text-text transition-colors group-hover:text-primary">
              {title}
            </span>
            <span className="text-small text-text-muted">{hint}</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="hidden text-small font-medium text-text-muted group-open:hidden sm:inline-flex">
            {expandLabel}
          </span>
          <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-bg text-text-muted transition-colors group-hover:text-primary">
            <ChevronDown
              aria-hidden
              className="size-4 transition-transform duration-fast ease-standard group-open:rotate-180"
            />
          </span>
        </div>
      </summary>
      {mounted ? (
        <div
          className={`mt-6 flex flex-col border-t border-border pt-6 ${bodyClassName ?? 'gap-6'}`}
        >
          {children}
        </div>
      ) : null}
    </details>
  );
}

export function DashboardScreen() {
  const { t } = useTranslation('common');
  const user = useAuthStore((state) => state.user);

  if (user?.role === 'ADMIN') {
    return (
      <div className="flex flex-col gap-8">
        <AdminOverview />
        <MotivationRow />
        <LazyDetails
          icon={GraduationCap}
          title={t('dashboard.teacherAndStudentView')}
          hint={t('dashboard.teacherAndStudentViewHint')}
          expandLabel={t('dashboard.clickToExpand')}
          bodyClassName="gap-8"
        >
          <TeacherOverview />
          <div className="flex flex-col gap-6">
            <h3 className="text-h3 font-semibold text-text">{t('pages.myLearning')}</h3>
            <ClassWork />
            <WeeklySummary />
            <StatsOverview />
            <RecentSets />
          </div>
        </LazyDetails>
      </div>
    );
  }

  if (user?.role === 'TEACHER') {
    return (
      <div className="flex flex-col gap-8">
        <TeacherOverview />
        <DueReviewBanner />
        <LazyDetails
          icon={BookOpen}
          title={t('pages.myLearning')}
          hint={t('dashboard.myLearningHint')}
          expandLabel={t('dashboard.clickToExpand')}
        >
          <MotivationRow />
          <WeeklySummary />
          <StatsOverview showDueBanner={false} />
          <RecentSets />
        </LazyDetails>
      </div>
    );
  }

  return (
    <>
      <PageHeader title={t('pages.dashboard')} />
      <NewLearnerOnly>
        <FirstSteps />
      </NewLearnerOnly>
      <ClassWork />
      <DueReviewBanner />
      <PushPrompt />
      <MotivationRow />
      <WeeklySummary />
      <StatsOverview showDueBanner={false} />
      <RecentSets />
    </>
  );
}
