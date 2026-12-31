'use client';

import { useQuery } from '@tanstack/react-query';
import type { AssignmentSentence } from '@vocab/shared';
import { CheckCircle2, CircleAlert, CircleX, MessageSquareText } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ErrorState } from '@/components/common/error-state';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { classKeys, getAssignmentSentences } from '../api';
import { formatDateTime } from '@/lib/format-date';

type Tone = 'good' | 'fix' | 'bad';
const TONE = {
  good: { icon: CheckCircle2, className: 'bg-success-soft text-success' },
  fix: { icon: CircleAlert, className: 'bg-warning-soft text-warning' },
  bad: { icon: CircleX, className: 'bg-danger-soft text-danger' },
} as const;
const PREVIEW = 8;

/** Mức của một câu: AI cho 2 là tốt, 1 là đúng nghĩa cần sửa, 0 hoặc bị loại là chưa đạt. */
export function sentenceTone({ isCorrect, feedback }: AssignmentSentence): {
  tone: Tone;
  key: 'good' | 'fix' | 'bad' | 'ungraded';
} {
  if (!isCorrect) return { tone: 'bad', key: 'bad' };
  if (!feedback?.aiGraded) return { tone: 'fix', key: 'ungraded' };
  return feedback.score === 2 ? { tone: 'good', key: 'good' } : { tone: 'fix', key: 'fix' };
}

/**
 * Câu học sinh viết ở chế độ Đặt câu: giáo viên đọc câu là biết em hiểu từ hay chưa. Câu chưa đạt
 * xếp lên trước để giáo viên chữa trên lớp.
 */
export function AssignmentSentences({
  classId,
  assignmentId,
}: {
  classId: string;
  assignmentId: string;
}) {
  const { t } = useTranslation('classes');
  const [expanded, setExpanded] = useState(false);
  const query = useQuery({
    queryKey: classKeys.sentences(classId, assignmentId),
    queryFn: () => getAssignmentSentences(classId, assignmentId),
  });

  return (
    <section aria-labelledby="assignment-sentences" className="flex flex-col gap-3">
      <h2 id="assignment-sentences" className="flex items-center gap-2 text-h3 font-bold">
        <MessageSquareText aria-hidden className="size-5 text-primary" />
        {t('sentences.title')}
      </h2>
      {query.isPending ? (
        <div className="flex flex-col gap-2" aria-busy="true" aria-label={t('sentences.loading')}>
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
        </div>
      ) : query.isError ? (
        <ErrorState
          title={t('sentences.failed')}
          description={t('checkNetwork')}
          onRetry={() => void query.refetch()}
        />
      ) : query.data.length === 0 ? (
        <p className="text-small text-text-muted">{t('sentences.empty')}</p>
      ) : (
        <SentenceList rows={query.data} expanded={expanded} onExpand={() => setExpanded(true)} />
      )}
    </section>
  );
}

function SentenceList({
  rows,
  expanded,
  onExpand,
}: {
  rows: AssignmentSentence[];
  expanded: boolean;
  onExpand: () => void;
}) {
  const { t } = useTranslation('classes');
  const order = { bad: 0, fix: 1, good: 2 } as const;
  const sorted = [...rows].sort(
    (a, b) => order[sentenceTone(a).tone] - order[sentenceTone(b).tone],
  );
  const counts = { good: 0, fix: 0, bad: 0 };
  for (const row of rows) counts[sentenceTone(row).tone] += 1;
  const shown = expanded ? sorted : sorted.slice(0, PREVIEW);

  return (
    <>
      <p className="text-small text-text-muted">
        {t('sentences.counts', { total: rows.length, ...counts })}
      </p>
      <ul className="flex flex-col divide-y divide-border/60">
        {shown.map((row, index) => {
          const { tone, key } = sentenceTone(row);
          const Icon = TONE[tone].icon;
          return (
            <li
              key={`${row.userId}-${row.createdAt.toISOString()}-${index}`}
              className="flex flex-col gap-1.5 py-3"
            >
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-small">
                <span className="font-semibold">{row.displayName}</span>
                <span className="text-text-muted">·</span>
                <span className="font-card font-medium">{row.term}</span>
                <span
                  className={cn(
                    'ml-auto inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-tiny font-semibold',
                    TONE[tone].className,
                  )}
                >
                  <Icon aria-hidden className="size-3.5" />
                  {t(`sentences.tone.${key}`)}
                </span>
              </div>
              <p className="text-body break-words">{row.sentence}</p>
              {row.feedback?.corrected ? (
                <p className="border-l-2 border-success pl-3 text-small">
                  <span className="text-text-muted">{t('sentences.corrected')}: </span>
                  {row.feedback.corrected}
                </p>
              ) : null}
              {row.feedback?.comment ? (
                <p className="text-small text-text-muted">{row.feedback.comment}</p>
              ) : null}
              <p className="text-tiny text-text-muted">
                {formatDateTime(row.createdAt.toISOString())}
              </p>
            </li>
          );
        })}
      </ul>
      {!expanded && sorted.length > PREVIEW ? (
        <Button variant="secondary" className="min-h-11 self-start" onClick={onExpand}>
          {t('sentences.showAll', { count: sorted.length })}
        </Button>
      ) : null}
    </>
  );
}
