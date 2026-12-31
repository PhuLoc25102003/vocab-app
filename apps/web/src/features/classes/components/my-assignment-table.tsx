'use client';

import type { MyAssignment } from '@vocab/shared';
import { ChevronRight } from 'lucide-react';
import type { Route } from 'next';
import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import {
  DataTableCell,
  DataTableContainer,
  DataTableHeader,
  TABLE_ROW_CLASS,
  tableCols,
  ROW_TITLE_CLASS,
} from '@/components/common/data-table';
import { cn } from '@/lib/utils';
import { formatDateTime } from '@/lib/format-date';
import { dueText } from './class-work';
import { PROGRESS_STATUS } from './status-label';

/** Cùng kiểu bảng "Lớp đã tham gia": hàng tiêu đề cột, màn hẹp thì xếp thành khối. */
const GRID =
  'minmax(200px, 2fr) minmax(120px, 1.2fr) minmax(120px, 1fr) 110px minmax(150px, 1.3fr) 110px 20px';

function Progress({ done, total }: { done: number; total: number }) {
  const { t } = useTranslation('classes');
  const value = total > 0 ? Math.round((done / total) * 100) : 0;
  return (
    <span className="flex flex-col gap-1 max-lg:flex-row max-lg:items-center max-lg:gap-2">
      <span className="text-small tabular-nums">{t('work.modes', { done, total })}</span>
      <span
        aria-hidden
        className="h-1.5 w-full overflow-hidden rounded-full bg-border max-lg:w-14 max-lg:shrink-0"
      >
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
        <DataTableCell phone={{ span: 8 }} className="font-medium">
          <span className={ROW_TITLE_CLASS} title={item.setTitle}>
            {item.setTitle}
          </span>
        </DataTableCell>
        <DataTableCell phone={{ span: 5 }} className="truncate text-small text-text-muted">
          <span title={item.className}>{item.className}</span>
        </DataTableCell>
        <DataTableCell phone={{ span: 5, last: true }}>
          <span className="rounded-sm bg-primary-soft px-2 py-0.5 text-tiny font-medium whitespace-nowrap text-primary">
            {t(`common:modes.${item.mode}`)}
            {extra}
          </span>
        </DataTableCell>
        <DataTableCell phone={{ span: 7, end: true, last: true }}>
          <Progress done={item.doneModes} total={item.modes.length} />
        </DataTableCell>
        {/* Điện thoại chỉ giữ một cách nói hạn: "Hạn mai 23:59" thay cho cả ngày giờ. */}
        <DataTableCell phone={{ span: 7, end: true }} className="flex flex-col text-small">
          <span
            className={cn(!item.dueAt && 'text-text-muted', open && item.dueAt && 'max-lg:hidden')}
          >
            {item.dueAt ? formatDateTime(item.dueAt) : t('due.none')}
          </span>
          {open && item.dueAt ? (
            <span
              className={cn(
                'text-tiny max-lg:text-small',
                item.progressStatus === 'missed' ? 'font-medium text-danger' : 'text-text-muted',
              )}
            >
              {dueText(item.dueAt, undefined, t)}
            </span>
          ) : null}
        </DataTableCell>
        <DataTableCell
          phone={{ span: 4, end: true, top: true }}
          className={cn(
            'flex items-center gap-1 text-small font-medium whitespace-nowrap',
            status.className,
          )}
        >
          <StatusIcon aria-hidden className="size-4 shrink-0" />
          {t(status.label)}
        </DataTableCell>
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
