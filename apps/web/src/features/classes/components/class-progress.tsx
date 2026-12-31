'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CLASS_PROGRESS_RULES,
  type ClassProgress as Progress,
  type ClassProgressStudent,
  type ProgressStatus,
} from '@vocab/shared';
import { BellRing, CircleCheck, FileBarChart, Minus } from 'lucide-react';
import type { Route } from 'next';
import Link from 'next/link';
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { EmptyState } from '@/components/common/empty-state';
import { ErrorState } from '@/components/common/error-state';
import { LoadingState } from '@/components/common/loading-state';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { classKeys, getClassProgress, sendReminders } from '../api';
import { formatDate, formatDateTime } from '@/lib/format-date';
import { PROGRESS_STATUS } from './status-label';

/** Danh sách cần nhắc chỉ hiện vài em đầu để bảng tiến độ không bị đẩy xuống quá xa. */
const NEEDS_VISIBLE = 5;
const COOLDOWN_MS = CLASS_PROGRESS_RULES.reminderCooldownHours * 3_600_000;

/** Còn bài để nhắc và chưa được nhắc trong khoảng chờ. */
export function canRemind(student: ClassProgressStudent, now = Date.now()): boolean {
  return (
    student.openCount > 0 &&
    (!student.lastRemindedAt || now - Date.parse(student.lastRemindedAt) >= COOLDOWN_MS)
  );
}

function useRemind(classId: string) {
  const { t } = useTranslation('classes');
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (userIds: string[]) => sendReminders(classId, userIds),
    onSuccess: ({ sent }) => {
      if (sent) toast.success(t('classProgress.reminded', { count: sent }));
      else toast.info(t('classProgress.nothingToRemind'));
      void queryClient.invalidateQueries({ queryKey: classKeys.progress(classId) });
    },
    onError: () => toast.error(t('classProgress.remindFailed')),
  });
}

/** Danh sách cần nhắc: lý do bằng chữ, nút "Nhắc" từng em và "Nhắc tất cả". */
function NeedsReminder({
  classId,
  students,
}: {
  classId: string;
  students: ClassProgressStudent[];
}) {
  const { t } = useTranslation('classes');
  const remind = useRemind(classId);
  const needing = students.filter(({ reasons }) => reasons.length > 0);
  const ready = needing.filter((student) => canRemind(student));
  const [expanded, setExpanded] = useState(false);
  const listId = useId();
  const shown = expanded ? needing : needing.slice(0, NEEDS_VISIBLE);
  return (
    <section
      aria-label={t('classProgress.needsTitle')}
      className="glass-surface flex min-w-0 flex-col gap-3 rounded-xl border border-border p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-h3">
          {t('classProgress.needsTitle')} <span className="text-text-muted">{needing.length}</span>
        </h2>
        {ready.length > 1 ? (
          <Button
            loading={remind.isPending}
            onClick={() => remind.mutate(ready.map(({ userId }) => userId))}
          >
            <BellRing aria-hidden className="size-4" />
            {t('classProgress.remindAll', { count: ready.length })}
          </Button>
        ) : null}
      </div>
      {needing.length === 0 ? (
        <p className="flex items-center gap-2 text-success">
          <CircleCheck aria-hidden className="size-5" />
          {t('classProgress.allGood')}
        </p>
      ) : (
        <ul id={listId} className="flex flex-col">
          {shown.map((student) => {
            const allowed = canRemind(student);
            return (
              <li
                key={student.userId}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 border-b border-border py-2 last:border-b-0 sm:flex"
              >
                <Link
                  href={`/classes/${classId}/members/${student.userId}` as Route}
                  className="inline-flex min-h-11 items-center font-semibold wrap-anywhere text-primary hover:underline"
                >
                  {student.displayName}
                </Link>
                {/* Điện thoại: lý do nằm riêng một hàng dưới tên và nút. */}
                <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 max-sm:order-last max-sm:col-span-2 sm:flex-1">
                  <span className="flex flex-wrap gap-1.5">
                    {student.reasons.map((reason) => (
                      <span
                        key={reason}
                        className={cn(
                          'rounded-full px-2 py-0.5 text-tiny font-medium',
                          reason === 'missed'
                            ? 'bg-danger-soft text-danger'
                            : 'bg-primary-soft text-primary',
                        )}
                      >
                        {t(`classProgress.reasons.${reason}`, {
                          days: CLASS_PROGRESS_RULES.inactiveDays,
                        })}
                      </span>
                    ))}
                  </span>
                  {student.lastRemindedAt ? (
                    <span className="text-small text-text-muted">
                      {t('classProgress.remindedAt', {
                        date: formatDateTime(student.lastRemindedAt),
                      })}
                    </span>
                  ) : null}
                </span>
                <Button
                  variant="secondary"
                  disabled={!allowed || remind.isPending}
                  onClick={() => remind.mutate([student.userId])}
                  aria-label={t('classProgress.remindOne', { name: student.displayName })}
                  title={
                    allowed
                      ? undefined
                      : student.openCount === 0
                        ? t('classProgress.noOpenWork')
                        : t('classProgress.cooldown', {
                            hours: CLASS_PROGRESS_RULES.reminderCooldownHours,
                          })
                  }
                >
                  <BellRing aria-hidden className="size-4" />
                  {t('classProgress.remind')}
                </Button>
              </li>
            );
          })}
        </ul>
      )}
      {needing.length > NEEDS_VISIBLE ? (
        <Button
          variant="ghost"
          className="self-start text-primary"
          aria-expanded={expanded}
          aria-controls={listId}
          onClick={() => setExpanded((current) => !current)}
        >
          {expanded
            ? t('classProgress.showLess')
            : t('classProgress.showAll', { count: needing.length })}
        </Button>
      ) : null}
    </section>
  );
}

function Cell({ status, score }: { status: ProgressStatus | null; score: number | null }) {
  const { t } = useTranslation('classes');
  if (status === null) {
    return (
      <span
        className="flex flex-col items-center text-text-muted"
        title={t('classProgress.notRequired')}
      >
        <Minus aria-hidden className="size-4" />
        <span className="sr-only">{t('classProgress.notRequired')}</span>
      </span>
    );
  }
  const { label, icon: Icon, className } = PROGRESS_STATUS[status];
  return (
    <span className={cn('flex flex-col items-center gap-0.5', className)} title={t(label)}>
      <Icon aria-hidden className="size-5" />
      <span className="sr-only">{t(label)}</span>
      {score !== null ? (
        <span className="text-tiny tabular-nums text-text-muted">{score}%</span>
      ) : null}
    </span>
  );
}

/**
 * Bảng học sinh × bài: cột tên dính bên trái, ở điện thoại vuốt ngang để xem các bài. Mỗi ô có
 * icon, chữ ẩn cho trình đọc màn hình và điểm nếu có.
 */
function Matrix({ classId, data }: { classId: string; data: Progress }) {
  const { t } = useTranslation('classes');
  if (data.assignments.length === 0) {
    return <p className="text-text-muted">{t('classProgress.noAssignments')}</p>;
  }
  return (
    <div className="relative -mx-4 overflow-x-auto sm:mx-0">
      <table className="w-max min-w-full border-separate border-spacing-0 text-small">
        <caption className="sr-only">{t('classProgress.matrixCaption')}</caption>
        <thead>
          <tr>
            <th
              scope="col"
              className="sticky left-0 z-10 border-b border-border bg-surface-solid px-4 py-2 text-left font-semibold sm:px-2"
            >
              {t('classProgress.student')}
            </th>
            {data.assignments.map((assignment) => (
              <th
                key={assignment.id}
                scope="col"
                className="border-b border-border px-1 py-2 align-bottom font-medium"
              >
                <Link
                  href={`/classes/${classId}/assignments/${assignment.id}` as Route}
                  className="flex min-h-11 w-20 flex-col items-center justify-end text-center hover:text-primary"
                  title={assignment.setTitle}
                >
                  <span className="line-clamp-2 wrap-anywhere">{assignment.setTitle}</span>
                  <span className="text-tiny font-normal text-text-muted">
                    {assignment.dueAt
                      ? formatDate(assignment.dueAt).slice(0, 5)
                      : t('classProgress.noDue')}
                  </span>
                </Link>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.students.map((student) => (
            <tr key={student.userId} className="hover:bg-primary-soft">
              <th
                scope="row"
                className="sticky left-0 z-10 max-w-32 border-b border-border bg-surface-solid px-4 py-1 text-left font-medium sm:max-w-48 sm:px-2"
              >
                <Link
                  href={`/classes/${classId}/members/${student.userId}` as Route}
                  className="flex min-h-11 items-center truncate hover:text-primary"
                  title={student.displayName}
                >
                  <span className="truncate">{student.displayName}</span>
                </Link>
              </th>
              {student.cells.map((cell) => (
                <td
                  key={cell.assignmentId}
                  className="border-b border-border px-1 py-1 text-center"
                >
                  <Cell status={cell.status} score={cell.score} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Legend() {
  const { t } = useTranslation('classes');
  const items: ProgressStatus[] = ['submitted', 'late', 'in_progress', 'todo', 'missed'];
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-small text-text-muted">
      {items.map((status) => {
        const { label, icon: Icon, className } = PROGRESS_STATUS[status];
        return (
          <li key={status} className="flex items-center gap-1">
            <Icon aria-hidden className={cn('size-4', className)} />
            {t(label)}
          </li>
        );
      })}
      <li className="flex items-center gap-1">
        <Minus aria-hidden className="size-4" />
        {t('classProgress.notRequired')}
      </li>
    </ul>
  );
}

/** Tab "Tiến độ" của lớp (issue #496): ai cần nhắc, rồi bảng học sinh × 8 bài gần nhất. */
export function ClassProgress({ classId }: { classId: string }) {
  const { t } = useTranslation('classes');
  const progress = useQuery({
    queryKey: classKeys.progress(classId),
    queryFn: () => getClassProgress(classId),
  });

  if (progress.isPending) {
    return (
      <LoadingState label={t('classProgress.loading')}>
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-64 w-full" />
      </LoadingState>
    );
  }
  if (progress.isError) {
    return (
      <ErrorState
        title={t('classProgress.failed')}
        description={t('checkNetwork')}
        onRetry={() => void progress.refetch()}
      />
    );
  }
  if (progress.data.students.length === 0) {
    return (
      <EmptyState
        title={t('classProgress.noStudents')}
        description={t('classProgress.noStudentsHint')}
      />
    );
  }
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <NeedsReminder classId={classId} students={progress.data.students} />
      <section
        aria-label={t('classProgress.matrixTitle')}
        className="glass-surface flex min-w-0 flex-col gap-3 rounded-xl border border-border p-4 sm:p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-h3">{t('classProgress.matrixTitle')}</h2>
          <Button asChild variant="secondary">
            <Link href={`/classes/${classId}/report` as Route}>
              <FileBarChart aria-hidden className="size-4" />
              {t('report.open')}
            </Link>
          </Button>
        </div>
        <Matrix classId={classId} data={progress.data} />
        <Legend />
      </section>
    </div>
  );
}
