'use client';

import type { MyAssignment } from '@vocab/shared';
import { ChevronRight } from 'lucide-react';
import type { Route } from 'next';
import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import {
  DataTableContainer,
  DataTableHeader,
  TABLE_ROW_CLASS,
  tableCols,
} from '@/components/common/data-table';
import { cn } from '@/lib/utils';
import { formatDateTime } from '../format';
import { dueText } from './class-work';
import { PROGRESS_STATUS } from './status-label';

/** Cùng kiểu bảng "Lớp đã tham gia": hàng tiêu đề cột, màn hẹp thì xếp thành khối. */
const GRID =
  'minmax(200px, 2fr) minmax(120px, 1.2fr) minmax(120px, 1fr) 110px minmax(150px, 1.3fr) 110px 20px';

function Progress({ done, total }: { done: number; total: number }) {
  const { t } = useTranslation('classes');
  const value = total > 0 ? Math.round((done / total) * 100) : 0;
  return (
    <span className="flex flex-col gap-1 max-lg:w-24">
      <span className="text-small tabular-nums">{t('work.modes', { done, total })}</span>
      <span aria-hidden className="h-1.5 w-full overflow-hidden rounded-full bg-border">
        <span className="block h-full rounded-full bg-primary" style={{ width: `${value}%` }} />
      </span>
    </span>
  );
}

function Row({ item }: { item: MyAssignment }) {
  const { t } = useTranslation(['classes', 'common']);
  const status = PROGRESS_STATUS[item.progressStatus];
  const StatusIcon = status.icon;
  const open = item.progressStatus !== 'submitted' && item.progressStatus !== 'late';
  const extra = item.modes.length > 1 ? ` +${item.modes.length - 1}` : '';

  return (
    <li className="border-b border-border last:border-b-0">
      <Link
        href={`/classes/assignments/${item.id}` as Route}
        style={tableCols(GRID)}
        className={cn(
          TABLE_ROW_CLASS,
          'min-h-16 py-3 transition-colors duration-fast ease-standard hover:bg-primary-soft focus-visible:bg-primary-soft lg:px-3',
        )}
      >
        <span className="truncate font-medium" title={item.setTitle}>
          {item.setTitle}
        </span>
        <span className="truncate text-small text-text-muted" title={item.className}>
          {item.className}
        </span>
        <span className="w-fit rounded-sm bg-primary-soft px-2 py-0.5 text-tiny font-medium text-primary">
          {t(`common:modes.${item.mode}`)}
          {extra}
        </span>
        <Progress done={item.doneModes} total={item.modes.length} />
        <span className="flex flex-col text-small">
          <span className={cn(!item.dueAt && 'text-text-muted')}>
            {item.dueAt ? formatDateTime(item.dueAt) : t('due.none')}
          </span>
          {open && item.dueAt ? (
            <span
              className={cn(
                'text-tiny',
                item.progressStatus === 'missed' ? 'font-medium text-danger' : 'text-text-muted',
              )}
            >
              {dueText(item.dueAt, undefined, t)}
            </span>
          ) : null}
        </span>
        <span className={cn('flex items-center gap-1 text-small font-medium', status.className)}>
          <StatusIcon aria-hidden className="size-4 shrink-0" />
          {t(status.label)}
        </span>
        <ChevronRight aria-hidden className="size-5 text-text-muted max-lg:hidden" />
      </Link>
    </li>
  );
}

/** Bảng bài tập của học sinh ở trang Lớp học. */
export function MyAssignmentTable({ items, label }: { items: MyAssignment[]; label: string }) {
  const { t } = useTranslation('classes');
  return (
    <DataTableContainer minWidth={860}>
      <DataTableHeader
        gridTemplateColumns={GRID}
        columns={[
          { label: t('student.columns.assignment') },
          { label: t('student.columns.class') },
          { label: t('student.columns.modes') },
          { label: t('student.columns.progress') },
          { label: t('student.columns.due') },
          { label: t('student.columns.status') },
          { label: '' },
        ]}
      />
      <ul aria-label={label} className="flex flex-col">
        {items.map((item) => (
          <Row key={item.id} item={item} />
        ))}
      </ul>
    </DataTableContainer>
  );
}
