'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { TeacherJoinRequest } from '@vocab/shared';
import { Clock, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import { formErrorMessage } from '@/lib/form-errors';
import {
  acceptJoinRequest,
  classKeys,
  declineJoinRequest,
  listClassOptions,
  listTeacherJoinRequests,
  myJoinRequestsQuery,
  withdrawJoinRequest,
} from '../api';

const PANEL =
  'glass-surface flex flex-col gap-3 rounded-xl border border-primary/50 bg-primary-soft p-4 sm:p-5';

function RequestRow({
  request,
  classes,
}: {
  request: TeacherJoinRequest;
  classes: { id: string; name: string }[];
}) {
  const { t } = useTranslation('classes');
  const queryClient = useQueryClient();
  const [picked, setPicked] = useState('');
  const classId = picked || classes[0]?.id || '';
  const className = classes.find(({ id }) => id === classId)?.name ?? '';
  const options = {
    onSettled: () => queryClient.invalidateQueries({ queryKey: classKeys.all }),
    onError: (error: Error) => toast.error(formErrorMessage(error)),
  };
  const accept = useMutation({
    mutationFn: () => acceptJoinRequest(request.id, classId),
    onSuccess: () =>
      toast.success(t('requests.accepted', { student: request.studentName, className })),
    ...options,
  });
  const decline = useMutation({ mutationFn: () => declineJoinRequest(request.id), ...options });
  const busy = accept.isPending || decline.isPending;

  return (
    <li className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between">
      <span className="min-w-0 font-semibold wrap-anywhere">{request.studentName}</span>
      <div className="flex flex-wrap items-center gap-2">
        {classes.length > 1 ? (
          <div className="w-full sm:w-44">
            <Select
              aria-label={t('requests.pickClass', { student: request.studentName })}
              value={classId}
              onChange={(event) => setPicked(event.target.value)}
            >
              {classes.map(({ id, name }) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </Select>
          </div>
        ) : null}
        <Button disabled={busy || !classId} onClick={() => accept.mutate()}>
          {classes.length > 1 ? t('requests.accept') : t('requests.acceptTo', { className })}
        </Button>
        <Button variant="ghost" disabled={busy} onClick={() => decline.mutate()}>
          {t('requests.decline')}
        </Button>
      </div>
    </li>
  );
}

/**
 * Học sinh đang xin vào lớp, đầu trang Tổng quan và Lớp học của giáo viên. Không có ai xin thì
 * không hiện; tải lỗi cũng không chắn nội dung chính của trang.
 */
export function TeacherJoinRequests() {
  const { t } = useTranslation('classes');
  const requests = useQuery({
    queryKey: classKeys.teacherJoinRequests,
    queryFn: listTeacherJoinRequests,
  });
  const total = requests.data?.meta.total ?? 0;
  const classes = useQuery({
    queryKey: classKeys.options,
    queryFn: listClassOptions,
    enabled: total > 0,
  });
  if (total === 0 || !classes.data) return null;
  return (
    <section aria-labelledby="join-requests" className={PANEL}>
      <div className="flex items-start gap-3">
        <UserPlus aria-hidden className="mt-0.5 size-5 shrink-0 text-primary" />
        <div className="flex flex-col">
          <h2 id="join-requests" className="text-h3">
            {t('requests.title', { count: total })}
          </h2>
          <p className="text-small text-text-muted">{t('requests.hint')}</p>
        </div>
      </div>
      <ul className="flex max-h-96 flex-col divide-y divide-border overflow-y-auto">
        {requests.data?.data.map((request) => (
          <RequestRow key={request.id} request={request} classes={classes.data} />
        ))}
      </ul>
    </section>
  );
}

/** Yêu cầu học sinh đã gửi và đang chờ, để em biết chuyện gì xảy ra tiếp theo. */
export function MyJoinRequests() {
  const { t } = useTranslation('classes');
  const queryClient = useQueryClient();
  const requests = useQuery(myJoinRequestsQuery);
  const withdraw = useMutation({
    mutationFn: withdrawJoinRequest,
    onSettled: () => queryClient.invalidateQueries({ queryKey: classKeys.joinRequests }),
    onError: (error) => toast.error(formErrorMessage(error)),
  });
  if (!requests.data?.length) return null;
  return (
    <section aria-labelledby="my-join-requests" className={PANEL}>
      <h2 id="my-join-requests" className="text-h3">
        {t('student.requestsTitle')}
      </h2>
      <ul className="flex flex-col divide-y divide-border">
        {requests.data.map(({ id, teacherName, status }) => (
          <li key={id} className="flex min-h-14 items-center justify-between gap-3 py-2">
            <span className="flex min-w-0 items-start gap-2">
              <Clock aria-hidden className="mt-0.5 size-4 shrink-0 text-text-muted" />
              <span className="min-w-0 wrap-anywhere">
                {t(`student.request.${status}`, { teacher: teacherName })}
              </span>
            </span>
            {status === 'pending' ? (
              <Button
                variant="ghost"
                className="shrink-0"
                disabled={withdraw.isPending}
                aria-label={t('student.withdrawFrom', { teacher: teacherName })}
                onClick={() => withdraw.mutate(id)}
              >
                {t('student.withdraw')}
              </Button>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
