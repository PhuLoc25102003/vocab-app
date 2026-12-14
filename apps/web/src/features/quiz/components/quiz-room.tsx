'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery } from '@tanstack/react-query';
import {
  ERROR_CODES,
  joinQuizSchema,
  type JoinQuizInput,
  type QuizAttempt,
  type QuizPaperQuestion,
  type QuizResult,
} from '@vocab/shared';
import { ClipboardCheck, Clock, ListChecks, TriangleAlert } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { EmptyState } from '@/components/common/empty-state';
import { ErrorState } from '@/components/common/error-state';
import { FormError } from '@/components/common/form-message';
import { FormField } from '@/components/common/form-field';
import { LoadingState } from '@/components/common/loading-state';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { formErrorMessage } from '@/lib/form-errors';
import { HttpError } from '@/lib/http';
import { useTypingFocus } from '@/lib/use-typing-focus';
import { cn } from '@/lib/utils';
import { getQuizInvite, joinQuiz, quizKeys, submitQuiz } from '../api';
import { formatClock, loadAttempt, remainingMs, saveAttempt } from '../attempt';
import { QuizResultCard } from './quiz-result-card';

/** Phần hiện câu hỏi, do tầng trang ghép từ chế độ Kiểm tra của feature study. */
export interface QuizPaperProps {
  questions: QuizPaperQuestion[];
  languages: { term: string; definition: string };
  values: Record<string, string>;
  onChange: (id: string, value: string) => void;
  onSubmit: () => void;
  pending: boolean;
  /** Đồng hồ đếm ngược, `null` khi không giới hạn thời gian. */
  timer: ReactNode;
  /** Lỗi nộp bài. */
  error: ReactNode;
}
type RenderPaper = (props: QuizPaperProps) => ReactNode;

const subscribe = () => () => undefined;
const isHttpCode = (error: unknown, code: string) =>
  error instanceof HttpError && error.code === code;

function RoomLoading() {
  const { t } = useTranslation('quiz');
  return (
    <div className="mx-auto w-full max-w-lg">
      <LoadingState label={t('room.loading')}>
        <Skeleton className="h-72 w-full rounded-xl" />
      </LoadingState>
    </div>
  );
}

/** Học sinh làm bài kiểm tra nhanh: điền tên, làm bài, xem điểm. Không cần tài khoản. */
export function QuizRoom({
  code,
  accountName,
  renderPaper,
}: {
  code: string;
  /** Tên tài khoản để điền sẵn, học sinh sửa được. `null` với khách hoặc khi chưa biết. */
  accountName: string | null;
  renderPaper: RenderPaper;
}) {
  // Bài đang làm nằm trong localStorage, chỉ đọc được sau khi trang chạy ở trình duyệt.
  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  return mounted ? (
    <Room key={code} code={code} accountName={accountName} renderPaper={renderPaper} />
  ) : (
    <RoomLoading />
  );
}

function Room({
  code,
  accountName,
  renderPaper,
}: {
  code: string;
  accountName: string | null;
  renderPaper: RenderPaper;
}) {
  const [attempt, setAttempt] = useState(() => loadAttempt(code));
  const [shared, setShared] = useState(false);
  const update = (next: QuizAttempt | null) => {
    saveAttempt(code, next);
    setAttempt(next);
  };

  if (!attempt)
    return <JoinRoom code={code} accountName={accountName} shared={shared} onJoined={update} />;
  if (attempt.result) {
    return (
      <QuizResultView
        attempt={attempt}
        result={attempt.result}
        onRestart={() => {
          setShared(true);
          update(null);
        }}
      />
    );
  }
  return (
    <TakeQuiz
      attempt={attempt}
      onChange={update}
      onLeave={() => update(null)}
      renderPaper={renderPaper}
    />
  );
}

function JoinRoom({
  code,
  accountName,
  shared,
  onJoined,
}: {
  code: string;
  accountName: string | null;
  /** Bạn khác làm tiếp trên máy này: không điền tên, không lưu vào tài khoản của chủ máy. */
  shared: boolean;
  onJoined: (attempt: QuizAttempt) => void;
}) {
  const { t } = useTranslation('quiz');
  const invite = useQuery({
    queryKey: quizKeys.invite(code),
    queryFn: () => getQuizInvite(code),
    retry: (count, error) => !(error instanceof HttpError) && count < 2,
  });
  const join = useMutation({ mutationFn: (dto: JoinQuizInput) => joinQuiz(code, dto, !shared) });
  const form = useForm<{ name: string }, unknown, JoinQuizInput>({
    resolver: zodResolver(joinQuizSchema),
    defaultValues: { name: '' },
  });
  // Phiên khôi phục xong sau khi form đã hiện: chỉ điền khi học sinh chưa tự gõ.
  useEffect(() => {
    if (accountName && !shared && !form.getFieldState('name').isDirty) {
      form.setValue('name', accountName);
    }
  }, [accountName, shared, form]);

  if (invite.isPending) return <RoomLoading />;
  if (invite.isError) {
    const missing = invite.error instanceof HttpError && [400, 404].includes(invite.error.status);
    return missing ? (
      <EmptyState
        title={t('room.missingTitle')}
        description={t('room.missingHint')}
        action={
          <Button asChild>
            <Link href="/quiz">{t('room.otherCode')}</Link>
          </Button>
        }
      />
    ) : (
      <ErrorState
        title={t('room.failed')}
        description={t('checkNetwork')}
        onRetry={() => void invite.refetch()}
      />
    );
  }
  const { title, teacherName, questionCount, timeLimitMinutes, skills, open } = invite.data;
  if (!open) {
    return (
      <EmptyState
        title={t('room.closedTitle')}
        description={t('room.closedHint', { title, teacher: teacherName })}
        action={
          <Button variant="secondary" onClick={() => void invite.refetch()}>
            {t('room.checkAgain')}
          </Button>
        }
      />
    );
  }

  const submit = form.handleSubmit((dto) =>
    join.mutate(dto, {
      onSuccess: (paper) => onJoined({ paper, startedAt: Date.now(), values: {}, result: null }),
      onError: (error) => {
        if (isHttpCode(error, ERROR_CODES.QUIZ_CLOSED)) void invite.refetch();
        form.setError('name', { message: formErrorMessage(error) });
      },
    }),
  );

  return (
    <section
      aria-labelledby="quiz-title"
      className="glass-surface mx-auto flex w-full max-w-lg flex-col gap-5 rounded-xl border border-border p-6 sm:p-8"
    >
      <span className="flex size-12 items-center justify-center rounded-full bg-primary-soft text-primary">
        <ClipboardCheck aria-hidden className="size-6" />
      </span>
      <div className="flex flex-col gap-2">
        <h1 id="quiz-title" className="text-h1 wrap-anywhere">
          {title}
        </h1>
        <p className="text-text-muted">{t('room.teacher', { teacher: teacherName })}</p>
      </div>
      <ul className="flex flex-col gap-2">
        <li className="flex items-center gap-2">
          <ListChecks aria-hidden className="size-5 shrink-0 text-primary" />
          {t('room.questions', {
            count: questionCount,
            skills: skills.map((skill) => t(`skills.${skill}`)).join(', '),
          })}
        </li>
        <li className="flex items-center gap-2">
          <Clock aria-hidden className="size-5 shrink-0 text-primary" />
          {timeLimitMinutes === null
            ? t('room.noLimit')
            : t('room.limit', { count: timeLimitMinutes })}
        </li>
      </ul>
      <form onSubmit={(event) => void submit(event)} noValidate className="flex flex-col gap-4">
        <FormField
          label={t('room.name')}
          hint={t('room.nameHint')}
          placeholder={t('room.namePlaceholder')}
          autoComplete="name"
          error={form.formState.errors.name?.message}
          {...form.register('name')}
        />
        <Button type="submit" loading={join.isPending}>
          {t('room.start')}
        </Button>
      </form>
    </section>
  );
}

function TakeQuiz({
  attempt,
  onChange,
  onLeave,
  renderPaper,
}: {
  attempt: QuizAttempt;
  onChange: (attempt: QuizAttempt) => void;
  onLeave: () => void;
  renderPaper: RenderPaper;
}) {
  const { t } = useTranslation('quiz');
  const typing = useTypingFocus();
  const { paper, values } = attempt;
  const submit = useMutation({
    mutationFn: () =>
      submitQuiz(paper.entryId, {
        token: paper.token,
        answers: paper.questions.map(({ id }) => ({ questionId: id, value: values[id] ?? '' })),
      }),
    onSuccess: (result) => {
      onChange({ ...attempt, result });
      window.scrollTo({ top: 0 });
    },
  });

  const [left, setLeft] = useState(() => remainingMs(attempt, Date.now()));
  const autoSubmitted = useRef(false);
  const tick = useRef<() => void>(() => undefined);
  useEffect(() => {
    tick.current = () => {
      const next = remainingMs(attempt, Date.now());
      setLeft(next);
      // Hết giờ thì tự nộp một lần; mạng lỗi thì học sinh bấm nộp lại, bài vẫn còn trên máy.
      if (next === 0 && !autoSubmitted.current && !submit.isPending) {
        autoSubmitted.current = true;
        submit.mutate();
      }
    };
  });
  const limited = paper.timeLimitMinutes !== null;
  useEffect(() => {
    if (!limited) return;
    const timer = setInterval(() => tick.current(), 1000);
    return () => clearInterval(timer);
  }, [limited]);

  if (isHttpCode(submit.error, ERROR_CODES.QUIZ_ENTRY_NOT_FOUND)) {
    return (
      <EmptyState
        title={t('take.removedTitle')}
        description={t('take.removedHint')}
        action={<Button onClick={onLeave}>{t('take.rejoin')}</Button>}
      />
    );
  }

  const hurry = left !== null && left <= 60_000;
  return (
    <div
      data-typing={typing}
      className="group/study mx-auto flex w-full max-w-[800px] flex-1 flex-col gap-6"
    >
      <header className="flex flex-col gap-1">
        <h1 className="text-h1 wrap-anywhere">{paper.title}</h1>
        <p className="text-text-muted">{t('take.name', { name: paper.name })}</p>
      </header>
      {renderPaper({
        questions: paper.questions,
        languages: { term: paper.termLang, definition: paper.defLang },
        values,
        onChange: (id, value) => onChange({ ...attempt, values: { ...values, [id]: value } }),
        onSubmit: () => submit.mutate(),
        pending: submit.isPending,
        timer:
          left === null ? null : (
            <p
              role="timer"
              className={cn(
                'flex shrink-0 items-center gap-1.5 font-semibold tabular-nums',
                hurry ? 'text-danger' : 'text-text',
              )}
            >
              {hurry ? (
                <TriangleAlert aria-hidden className="size-4 shrink-0" />
              ) : (
                <Clock aria-hidden className="size-4 shrink-0" />
              )}
              <span className="max-sm:sr-only">
                {left === 0 ? t('take.timeUp') : t('take.left', { time: formatClock(left) })}
              </span>
              <span aria-hidden className="sm:hidden">
                {formatClock(left)}
              </span>
            </p>
          ),
        error: submit.isError ? (
          <FormError>
            {t('take.submitFailed', { reason: formErrorMessage(submit.error) })}
          </FormError>
        ) : null,
      })}
    </div>
  );
}

function QuizResultView({
  attempt: { paper },
  result,
  onRestart,
}: {
  attempt: QuizAttempt;
  result: QuizResult;
  onRestart: () => void;
}) {
  const { t } = useTranslation('quiz');
  // Bài đã nộp nên gửi lại chỉ trả kết quả cũ, kèm đáp án nếu phòng đã đóng.
  const latest = useQuery({
    queryKey: quizKeys.review(paper.entryId),
    queryFn: () => submitQuiz(paper.entryId, { token: paper.token, answers: [] }),
    enabled: result.review === null,
    staleTime: 0,
    refetchOnWindowFocus: true,
    retry: false,
  });
  return (
    <div className="mx-auto flex w-full max-w-[800px] flex-col gap-6">
      <QuizResultCard
        name={paper.name}
        termLang={paper.termLang}
        defLang={paper.defLang}
        result={latest.data ?? result}
        note={t(paper.saved ? 'result.saved' : 'result.sent')}
        checking={latest.isFetching}
        onCheckAnswers={() => void latest.refetch()}
      />
      <Button variant="secondary" className="self-center" onClick={onRestart}>
        {t('result.another')}
      </Button>
    </div>
  );
}
