'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  quizMark,
  quizPath,
  quizStats,
  type QuizEntry,
  type QuizRoomDetail,
  type QuizStats,
} from '@vocab/shared';
import { ChevronDown, Lock, LockOpen, Maximize2, Share2, Trash2, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { QRCodeSVG } from 'qrcode.react';
import { useId, useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { BackLink } from '@/components/common/back-link';
import { ConfirmDialog } from '@/components/common/confirm-dialog';
import { CopyLinkButton } from '@/components/common/copy-link-button';
import { EmptyState } from '@/components/common/empty-state';
import { ErrorState } from '@/components/common/error-state';
import { ListPanel } from '@/components/common/list-panel';
import { LoadingState } from '@/components/common/loading-state';
import { PageHeader } from '@/components/common/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { formErrorMessage } from '@/lib/form-errors';
import { HttpError } from '@/lib/http';
import { cn } from '@/lib/utils';
import {
  deleteQuizEntry,
  deleteQuizRoom,
  getQuizRoom,
  listQuizEntries,
  quizKeys,
  setQuizRoomOpen,
} from '../api';

/** Nhịp làm mới khi phòng đang mở. Trình duyệt tự dừng khi giáo viên chuyển sang tab khác. */
const REFRESH_MS = 5_000;
/** Tab bị bỏ quên phải thôi hỏi API, nếu không database không bao giờ được ngủ. */
const IDLE_MS = 30 * 60_000;
/** Số từ sai nhiều nhất hiện sẵn. */
const TOP_WORDS = 10;

const subscribe = () => () => undefined;
const canShare = () => typeof navigator.share === 'function';

/** Mã QR luôn đen trên nền trắng để máy ảnh đọc được cả khi giao diện tối. */
function QuizQr({ code, className }: { code: string; className: string }) {
  const { t } = useTranslation('quiz');
  return (
    <QRCodeSVG
      value={`${window.location.origin}${quizPath(code)}`}
      title={t('share.qrAlt', { code })}
      fgColor="black"
      bgColor="white"
      marginSize={2}
      className={className}
    />
  );
}

/** Địa chỉ vào thẳng phòng, đứng riêng một dòng để bấm hoặc chép không dính chữ khác. */
function RoomLink({ code, className }: { code: string; className?: string }) {
  return (
    <a
      href={quizPath(code)}
      target="_blank"
      rel="noreferrer"
      className={cn(
        'inline-flex min-h-11 items-center font-semibold text-primary underline underline-offset-4 wrap-anywhere',
        className,
      )}
    >
      {`${window.location.host}${quizPath(code)}`}
    </a>
  );
}

function SharePanel({ room }: { room: QuizRoomDetail }) {
  const { t } = useTranslation(['quiz', 'common']);
  const titleId = useId();
  const [projecting, setProjecting] = useState(false);
  const shareable = useSyncExternalStore(subscribe, canShare, () => false);
  const share = async () => {
    try {
      await navigator.share({
        text: t('share.text', { title: room.title }),
        url: `${window.location.origin}${quizPath(room.code)}`,
      });
    } catch {
      // Giáo viên đóng bảng chia sẻ, không phải lỗi.
    }
  };

  return (
    <section
      aria-label={t('share.title')}
      className="glass-surface flex flex-col items-center gap-6 rounded-xl border border-border p-4 sm:flex-row sm:p-6"
    >
      <QuizQr code={room.code} className="size-44 shrink-0 rounded-md" />
      <div className="flex w-full min-w-0 flex-col items-center gap-3 sm:items-start">
        <div className="flex flex-col items-center text-center sm:items-start sm:text-left">
          <p className="text-text-muted">{t('share.hint')}</p>
          <RoomLink code={room.code} />
        </div>
        <p className="font-mono text-card tracking-[0.25em] text-primary">{room.code}</p>
        <div className="flex flex-wrap justify-center gap-2 sm:justify-start">
          <Button onClick={() => setProjecting(true)}>
            <Maximize2 aria-hidden className="size-4" />
            {t('share.project')}
          </Button>
          {shareable ? (
            <Button variant="secondary" onClick={() => void share()}>
              <Share2 aria-hidden className="size-4" />
              {t('share.send')}
            </Button>
          ) : null}
          <CopyLinkButton path={quizPath(room.code)} />
        </div>
      </div>
      <Dialog
        open={projecting}
        onRequestClose={() => setProjecting(false)}
        labelledBy={titleId}
        layout="sheet"
        size="lg"
      >
        <div className="flex flex-col items-center gap-4 p-6 text-center">
          <div className="flex w-full items-start justify-between gap-3 text-left">
            <h2 id={titleId} className="text-h2 wrap-anywhere">
              {room.title}
            </h2>
            <Button
              variant="ghost"
              size="icon"
              aria-label={t('common:actions.close')}
              className="shrink-0"
              onClick={() => setProjecting(false)}
            >
              <X aria-hidden className="size-5" />
            </Button>
          </div>
          <QuizQr
            code={room.code}
            className="aspect-square h-auto w-full max-w-[min(55dvh,28rem)] rounded-md"
          />
          <div className="flex flex-col items-center">
            <p>{t('share.hint')}</p>
            <RoomLink code={room.code} className="text-h3" />
          </div>
          <p className="font-mono text-hero tracking-[0.2em] text-primary">{room.code}</p>
        </div>
      </Dialog>
    </section>
  );
}

function RoomActions({ room }: { room: QuizRoomDetail }) {
  const { t } = useTranslation('quiz');
  const router = useRouter();
  const queryClient = useQueryClient();
  const [deleting, setDeleting] = useState(false);
  const toggle = useMutation({
    mutationFn: () => setQuizRoomOpen(room.id, !room.open),
    onSuccess: (next) => {
      queryClient.setQueryData(quizKeys.detail(room.id), next);
      void queryClient.invalidateQueries({ queryKey: quizKeys.all });
      toast.success(t(next.open ? 'detail.opened' : 'detail.closed'));
    },
    onError: (error) => toast.error(formErrorMessage(error)),
  });
  const remove = useMutation({
    mutationFn: () => deleteQuizRoom(room.id),
    onSuccess: () => {
      router.replace('/classes/quizzes');
      queryClient.removeQueries({ queryKey: quizKeys.detail(room.id) });
      queryClient.removeQueries({ queryKey: quizKeys.entries(room.id) });
      void queryClient.invalidateQueries({ queryKey: ['quiz-rooms', 'list'] });
      toast.success(t('detail.deleted'));
    },
  });
  const ToggleIcon = room.open ? Lock : LockOpen;
  return (
    <>
      <PageHeader
        title={room.title}
        description={[
          t('detail.questions', { count: room.questionCount }),
          room.timeLimitMinutes === null
            ? t('create.noLimit')
            : t('create.minutes', { count: room.timeLimitMinutes }),
          room.skills.map((skill) => t(`skills.${skill}`)).join(', '),
        ].join(' · ')}
        actions={
          <>
            <Button variant="secondary" loading={toggle.isPending} onClick={() => toggle.mutate()}>
              <ToggleIcon aria-hidden className="size-4" />
              {t(room.open ? 'detail.close' : 'detail.reopen')}
            </Button>
            <Button variant="ghost" onClick={() => setDeleting(true)}>
              <Trash2 aria-hidden className="size-4" />
              {t('detail.delete')}
            </Button>
          </>
        }
      />
      <ConfirmDialog
        open={deleting}
        onOpenChange={setDeleting}
        title={t('detail.deleteTitle', { title: room.title })}
        description={t('detail.deleteHint')}
        confirmLabel={t('detail.delete')}
        pending={remove.isPending}
        error={remove.error ? formErrorMessage(remove.error) : null}
        onConfirm={() => remove.mutate()}
      />
    </>
  );
}

function useMarkFormat() {
  const { i18n } = useTranslation();
  const format = new Intl.NumberFormat(i18n.language);
  return (correct: number, total: number) => format.format(quizMark(correct, total));
}

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <div className="glass-surface flex flex-col gap-1 rounded-xl border border-border p-4">
      <dt className="text-small text-text-muted">{label}</dt>
      <dd className="text-h2 font-bold tabular-nums">{value}</dd>
    </div>
  );
}

/** Em đã nộp xếp theo điểm từ cao xuống, em đang làm ở cuối. */
function sortEntries(entries: QuizEntry[]): QuizEntry[] {
  return [...entries].sort(
    (a, b) =>
      Number(b.submittedAt !== null) - Number(a.submittedAt !== null) ||
      b.correct - a.correct ||
      a.name.localeCompare(b.name, 'vi'),
  );
}

function EntryRow({ room, entry }: { room: QuizRoomDetail; entry: QuizEntry }) {
  const { t } = useTranslation('quiz');
  const mark = useMarkFormat();
  const queryClient = useQueryClient();
  const answersId = useId();
  const [expanded, setExpanded] = useState(false);
  const [removing, setRemoving] = useState(false);
  const remove = useMutation({
    mutationFn: () => deleteQuizEntry(room.id, entry.id),
    onSuccess: async () => {
      setRemoving(false);
      await queryClient.invalidateQueries({ queryKey: quizKeys.all });
    },
  });
  const done = entry.submittedAt !== null;
  const minutes = entry.submittedAt
    ? Math.max(
        1,
        Math.round((Date.parse(entry.submittedAt) - Date.parse(entry.startedAt)) / 60_000),
      )
    : 0;
  const questions = new Map(room.questions.map((question) => [question.id, question]));
  const wrong = entry.answers.filter(({ isCorrect }) => !isCorrect);

  return (
    <li className="flex flex-col border-b border-border py-2 last:border-b-0">
      <div className="flex items-center gap-2">
        <div className="flex min-w-0 flex-1 flex-col">
          <p className="font-semibold wrap-anywhere">{entry.name}</p>
          <p className="flex flex-wrap items-center gap-x-2 text-small text-text-muted tabular-nums">
            {done
              ? t('entries.detail', {
                  correct: entry.correct,
                  total: room.questionCount,
                  count: minutes,
                })
              : t('entries.working')}
            {entry.late ? <Badge tone="warning">{t('entries.late')}</Badge> : null}
          </p>
        </div>
        {done ? (
          <p className="text-h3 font-bold text-primary tabular-nums">
            <span className="sr-only">{t('entries.mark')} </span>
            {mark(entry.correct, room.questionCount)}
          </p>
        ) : null}
        {done && wrong.length > 0 ? (
          <Button
            variant="ghost"
            size="icon"
            aria-expanded={expanded}
            aria-controls={answersId}
            aria-label={t('entries.showWrong', { name: entry.name })}
            onClick={() => setExpanded((open) => !open)}
          >
            <ChevronDown
              aria-hidden
              className={`size-5 transition-transform duration-fast motion-reduce:transition-none ${expanded ? 'rotate-180' : ''}`}
            />
          </Button>
        ) : null}
        <Button
          variant="ghost"
          size="icon"
          aria-label={t('entries.remove', { name: entry.name })}
          title={t('entries.remove', { name: entry.name })}
          onClick={() => setRemoving(true)}
        >
          <Trash2 aria-hidden className="size-4" />
        </Button>
      </div>
      {expanded ? (
        <ul id={answersId} className="flex flex-col gap-1 pt-1 pb-2 pl-4 text-small">
          {wrong.map(({ questionId, value }) => {
            const question = questions.get(questionId);
            return question ? (
              <li key={questionId} className="wrap-anywhere">
                <span lang={room.termLang} className="font-medium">
                  {question.term}
                </span>{' '}
                <span className="text-text-muted">
                  ({t(`skills.${question.skill}`)}) ·{' '}
                  {value ? t('entries.answered', { value }) : t('entries.blank')}
                </span>
              </li>
            ) : null;
          })}
        </ul>
      ) : null}
      <ConfirmDialog
        open={removing}
        onOpenChange={setRemoving}
        title={t('entries.removeTitle', { name: entry.name })}
        description={t('entries.removeHint')}
        confirmLabel={t('entries.removeConfirm')}
        pending={remove.isPending}
        error={remove.error ? formErrorMessage(remove.error) : null}
        onConfirm={() => remove.mutate()}
      />
    </li>
  );
}

function RateBar({ label, rate }: { label: string; rate: number }) {
  return (
    <span
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={rate}
      className="h-2 w-20 shrink-0 overflow-hidden rounded-full bg-border sm:w-32"
    >
      <span className="block h-full bg-primary" style={{ width: `${rate}%` }} />
    </span>
  );
}

/** Lớp yếu kỹ năng nào và từ nào nhiều em sai, để giáo viên dạy lại ngay. */
function Insights({ room, stats }: { room: QuizRoomDetail; stats: QuizStats }) {
  const { t } = useTranslation('quiz');
  const words = stats.words.filter(({ wrong }) => wrong > 0).slice(0, TOP_WORDS);
  return (
    <div className="flex min-w-0 flex-col gap-6">
      <ListPanel title={t('insights.skills')} bodyClassName="lg:min-h-0">
        <ul className="flex flex-col">
          {stats.skills.map(({ skill, correctRate, questionCount }) => (
            <li
              key={skill}
              className="flex min-h-11 items-center gap-3 border-b border-border py-2 last:border-b-0"
            >
              <span className="min-w-0 flex-1">
                {t(`skills.${skill}`)}{' '}
                <span className="text-small text-text-muted">
                  {t('detail.questions', { count: questionCount })}
                </span>
              </span>
              <RateBar label={t(`skills.${skill}`)} rate={correctRate} />
              <span className="w-12 text-right font-medium tabular-nums">{correctRate}%</span>
            </li>
          ))}
        </ul>
      </ListPanel>
      <ListPanel title={t('insights.words')} bodyClassName="lg:min-h-0">
        {words.length === 0 ? (
          <p className="py-4 text-text-muted">{t('insights.noWrong')}</p>
        ) : (
          <ol className="flex flex-col">
            {words.map(({ question, wrong }) => (
              <li
                key={question.id}
                className="flex min-h-11 items-center gap-3 border-b border-border py-2 last:border-b-0"
              >
                <span lang={room.termLang} className="min-w-0 flex-1 font-medium wrap-anywhere">
                  {question.term}
                </span>
                <span className="shrink-0 text-small text-text-muted tabular-nums">
                  {t('insights.wrong', { wrong, total: stats.submitted })}
                </span>
              </li>
            ))}
          </ol>
        )}
      </ListPanel>
    </div>
  );
}

function DetailLoading() {
  const { t } = useTranslation('quiz');
  return (
    <LoadingState label={t('detail.loading')}>
      <Skeleton className="h-16 w-full" />
      <Skeleton className="h-56 w-full" />
      <Skeleton className="h-64 w-full" />
    </LoadingState>
  );
}

/** Phòng kiểm tra của giáo viên: QR và mã để mời, kết quả tự cập nhật khi học sinh nộp. */
export function QuizDetail({ id }: { id: string }) {
  const { t } = useTranslation('quiz');
  const mark = useMarkFormat();
  const [openedAt] = useState(() => Date.now());
  const room = useQuery({
    queryKey: quizKeys.detail(id),
    queryFn: () => getQuizRoom(id),
    retry: (count, error) => !(error instanceof HttpError) && count < 2,
  });
  const entries = useQuery({
    queryKey: quizKeys.entries(id),
    queryFn: () => listQuizEntries(id),
    enabled: room.isSuccess,
    // Phòng đã đóng vẫn làm mới khi còn em chưa nộp. Lâu không có ai vào hay nộp thì dừng.
    refetchInterval: (query) => {
      const list = query.state.data ?? [];
      const waiting = room.data?.open || list.some(({ submittedAt }) => submittedAt === null);
      const latest = list.reduce(
        (max, { startedAt, submittedAt }) => Math.max(max, Date.parse(submittedAt ?? startedAt)),
        openedAt,
      );
      return waiting && Date.now() - latest < IDLE_MS ? REFRESH_MS : false;
    },
    // Đã dừng thì giáo viên quay lại trang là có số mới.
    refetchOnWindowFocus: true,
  });

  const back = <BackLink href="/classes/quizzes" label={t('detail.back')} />;
  if (room.isPending) return <DetailLoading />;
  if (room.isError) {
    const missing = room.error instanceof HttpError && [403, 404].includes(room.error.status);
    return (
      <>
        {back}
        {missing ? (
          <EmptyState title={t('detail.missing')} description={t('detail.missingHint')} />
        ) : (
          <ErrorState
            title={t('detail.failed')}
            description={t('checkNetwork')}
            onRetry={() => void room.refetch()}
          />
        )}
      </>
    );
  }

  let results;
  if (entries.isPending) {
    results = (
      <LoadingState label={t('entries.loading')}>
        <Skeleton className="h-40 w-full" />
      </LoadingState>
    );
  } else if (entries.isError) {
    results = (
      <ErrorState
        title={t('entries.failed')}
        description={t('checkNetwork')}
        onRetry={() => void entries.refetch()}
      />
    );
  } else if (entries.data.length === 0) {
    results = (
      <EmptyState
        title={t('entries.empty')}
        description={t(room.data.open ? 'entries.emptyHint' : 'entries.emptyClosed')}
      />
    );
  } else {
    const stats = quizStats(room.data.questions, entries.data);
    results = (
      <>
        <dl className="grid grid-cols-3 gap-3">
          <Tile label={t('entries.joined')} value={String(entries.data.length)} />
          <Tile label={t('entries.submitted')} value={String(stats.submitted)} />
          <Tile
            label={t('entries.average')}
            value={stats.average === null ? '–' : mark(stats.average, 100)}
          />
        </dl>
        <div className="grid items-start gap-6 lg:grid-cols-2">
          <ListPanel title={t('entries.title')} count={entries.data.length}>
            <ul className="flex flex-col">
              {sortEntries(entries.data).map((entry) => (
                <EntryRow key={entry.id} room={room.data} entry={entry} />
              ))}
            </ul>
          </ListPanel>
          {stats.submitted > 0 ? <Insights room={room.data} stats={stats} /> : null}
        </div>
      </>
    );
  }

  return (
    <>
      {back}
      <RoomActions room={room.data} />
      {room.data.open ? (
        <>
          <SharePanel room={room.data} />
          {room.data.showAnswers ? null : (
            <p className="text-text-muted">{t('detail.answersNote')}</p>
          )}
        </>
      ) : (
        <p role="status" className="rounded-xl border border-border bg-primary-soft p-4">
          {t('detail.closedNote')}
        </p>
      )}
      {results}
    </>
  );
}
