import type { Metadata } from 'next';
import { Suspense } from 'react';
import { StudentClasses } from '@/features/classes/components/student-classes';
import { ClassesLoading, TeacherClasses } from '@/features/classes/components/teacher-classes';
import { BecomeTeacherCard } from '@/features/auth/components/become-teacher';
import { Can } from '@/features/auth/components/can';
import { RecentQuizResults } from '@/features/quiz/components/my-quiz-results';
import { getT } from '@/lib/i18n/server';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT('common');
  return { title: t('pages.classes') };
}

/** Giáo viên và ADMIN quản lý lớp, học sinh tham gia lớp và làm bài được giao. */
export default function ClassesPage() {
  return (
    <Can
      action="manage-classes"
      fallback={
        <Suspense fallback={<ClassesLoading />}>
          <StudentClasses intro={<BecomeTeacherCard />} quizResults={<RecentQuizResults />} />
        </Suspense>
      }
    >
      <Suspense fallback={<ClassesLoading />}>
        <TeacherClasses />
      </Suspense>
    </Can>
  );
}
