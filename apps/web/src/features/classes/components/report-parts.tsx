'use client';

import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';

const DAY_MS = 86_400_000;

/** Ngày thứ `index` tính từ `from` (YYYY-MM-DD), trả về YYYY-MM-DD. */
export function dayAt(from: string, index: number): string {
  return new Date(Date.parse(`${from}T00:00:00Z`) + index * DAY_MS).toISOString().slice(0, 10);
}

/** "2026-12-05" thành "05/12". */
export const shortDay = (day: string) => `${day.slice(8, 10)}/${day.slice(5, 7)}`;

/**
 * Khi in, bỏ giao diện tối để bản in luôn chữ đậm trên nền trắng, in xong trả lại như cũ.
 */
export function usePrintLight() {
  useEffect(() => {
    const root = document.documentElement;
    let wasDark = false;
    const before = () => {
      wasDark = root.classList.contains('dark');
      root.classList.remove('dark');
    };
    const after = () => {
      if (wasDark) root.classList.add('dark');
    };
    window.addEventListener('beforeprint', before);
    window.addEventListener('afterprint', after);
    return () => {
      window.removeEventListener('beforeprint', before);
      window.removeEventListener('afterprint', after);
    };
  }, []);
}

/**
 * Dải ô ngày học, cũ trước. Ô đặc là ngày có học, ô viền là ngày không học, ô mờ là ngày em chưa
 * vào lớp; in đen trắng vẫn phân biệt được. Người dùng trình đọc màn hình nghe câu tóm tắt.
 */
export function DayStrip({
  activity,
  from,
  summary,
  className,
}: {
  activity: (number | null)[];
  from: string;
  summary: string;
  className?: string;
}) {
  const { t } = useTranslation('classes');
  return (
    <div className={cn('flex min-w-0 flex-col gap-1', className)}>
      <span className="sr-only">{summary}</span>
      <span aria-hidden className="flex gap-px">
        {activity.map((answers, index) => {
          const day = shortDay(dayAt(from, index));
          return (
            <span
              key={index}
              title={
                answers === null
                  ? t('report.dayBeforeJoin', { day })
                  : t('report.dayAnswers', { day, count: answers })
              }
              className={cn(
                'h-4 min-w-1 flex-1 rounded-[2px]',
                answers === null && 'bg-border opacity-50',
                answers === 0 && 'border border-border-strong',
                answers !== null && answers > 0 && 'bg-primary print:bg-text',
              )}
            />
          );
        })}
      </span>
    </div>
  );
}

/** Chú thích cho dải ngày học. */
export function DayLegend() {
  const { t } = useTranslation('classes');
  const item = (swatch: string, label: string) => (
    <li className="flex items-center gap-1.5">
      <span aria-hidden className={cn('size-3 rounded-[2px]', swatch)} />
      {label}
    </li>
  );
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-tiny text-text-muted">
      {item('bg-primary print:bg-text', t('report.legend.studied'))}
      {item('border border-border-strong', t('report.legend.idle'))}
      {item('bg-border opacity-50', t('report.legend.beforeJoin'))}
    </ul>
  );
}

/** Thanh tỉ lệ `value/max`; in ra vẫn thấy nhờ viền và phần đặc. */
export function Meter({
  value,
  max,
  tone = 'bg-primary',
  className,
}: {
  value: number;
  max: number;
  tone?: string;
  className?: string;
}) {
  const percent = max > 0 ? Math.min(100, Math.round((value * 100) / max)) : 0;
  return (
    <span
      aria-hidden
      className={cn(
        'block h-2 w-full overflow-hidden rounded-full border border-border',
        className,
      )}
    >
      <span className={cn('block h-full print:bg-text', tone)} style={{ width: `${percent}%` }} />
    </span>
  );
}
