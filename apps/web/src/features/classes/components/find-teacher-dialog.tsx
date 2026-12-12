'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { TEACHER_SEARCH_MIN_LENGTH } from '@vocab/shared';
import { Check, Search, X } from 'lucide-react';
import { useId, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { ErrorState } from '@/components/common/error-state';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { formErrorMessage } from '@/lib/form-errors';
import { classKeys, createJoinRequest, myJoinRequestsQuery, searchTeachers } from '../api';

/** Học sinh không có mã: tìm giáo viên theo tên rồi xin vào lớp, giáo viên duyệt và chọn lớp. */
export function FindTeacherDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useTranslation(['classes', 'common']);
  const titleId = useId();
  const inputId = useId();
  const queryClient = useQueryClient();
  const [text, setText] = useState('');
  const [q, setQ] = useState('');
  const teachers = useQuery({
    queryKey: classKeys.teachers(q),
    queryFn: () => searchTeachers(q),
    enabled: open && q !== '',
  });
  const mine = useQuery({ ...myJoinRequestsQuery, enabled: open });
  const sent = new Map((mine.data ?? []).map((item) => [item.teacherId, item.status]));
  const ask = useMutation({
    mutationFn: createJoinRequest,
    onSuccess: async (request) => {
      await queryClient.invalidateQueries({ queryKey: classKeys.joinRequests });
      toast.success(t('student.requestSent', { teacher: request.teacherName }));
    },
    onError: (error) => toast.error(formErrorMessage(error)),
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const next = text.trim();
    if (next.length >= TEACHER_SEARCH_MIN_LENGTH) setQ(next);
  };
  const close = () => {
    setText('');
    setQ('');
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onRequestClose={close} labelledBy={titleId} layout="sheet">
      <div className="flex flex-col gap-4 p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-col gap-1">
            <h2 id={titleId} className="text-h3">
              {t('student.findTitle')}
            </h2>
            <p className="text-small text-text-muted">{t('student.findHint')}</p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            aria-label={t('common:actions.close')}
            className="-mt-2 -mr-3 shrink-0"
            onClick={close}
          >
            <X aria-hidden className="size-5" />
          </Button>
        </div>
        <form role="search" className="flex items-end gap-2" onSubmit={submit}>
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <label htmlFor={inputId} className="text-small font-medium">
              {t('student.teacherName')}
            </label>
            <Input
              id={inputId}
              type="search"
              autoComplete="off"
              maxLength={100}
              value={text}
              onChange={(event) => setText(event.target.value)}
            />
          </div>
          <Button type="submit" disabled={text.trim().length < TEACHER_SEARCH_MIN_LENGTH}>
            <Search aria-hidden className="size-4" />
            {t('student.search')}
          </Button>
        </form>
        {q === '' ? null : teachers.isPending ? (
          <div role="status" aria-label={t('student.searching')} className="flex flex-col gap-2">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
          </div>
        ) : teachers.isError ? (
          <ErrorState
            title={t('student.searchFailed')}
            description={t('checkNetwork')}
            onRetry={() => void teachers.refetch()}
          />
        ) : teachers.data.length === 0 ? (
          <p className="rounded-lg bg-primary-soft p-4">{t('student.noTeacher', { q })}</p>
        ) : (
          <ul className="flex max-h-[45dvh] flex-col divide-y divide-border overflow-y-auto overscroll-contain">
            {teachers.data.map(({ id, displayName, publicSetCount }) => {
              const status = sent.get(id);
              return (
                <li key={id} className="flex min-h-16 items-center justify-between gap-3 py-2">
                  <span className="flex min-w-0 flex-col">
                    <span className="font-semibold wrap-anywhere">{displayName}</span>
                    <span className="text-small text-text-muted">
                      {t('student.teacherSets', { count: publicSetCount })}
                    </span>
                  </span>
                  {status ? (
                    <span className="inline-flex shrink-0 items-center gap-1.5 text-small text-text-muted">
                      {status === 'pending' ? <Check aria-hidden className="size-4" /> : null}
                      {t(`student.requestStatus.${status}`)}
                    </span>
                  ) : (
                    <Button
                      variant="secondary"
                      className="shrink-0"
                      disabled={ask.isPending}
                      aria-label={t('student.askFor', { teacher: displayName })}
                      onClick={() => ask.mutate(id)}
                    >
                      {t('student.ask')}
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Dialog>
  );
}
